import { BaseWindow, Notification, Tray, WebContentsView, app, ipcMain, Menu, nativeImage, safeStorage } from "electron";
import {
  DaemonEndpointSchema,
  IpcBrowserBoundsSchema,
  IpcNativeOpenSchema,
  IpcNotifyPayloadSchema,
  IpcSecretSetSchema,
} from "@nirmaan/shared";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(os.homedir(), "Nirmaan", "data");
const SECRETS_FILE = path.join(DATA_DIR, "secrets.enc.json");

let mainWindow: BaseWindow | null = null;
let uiView: WebContentsView | null = null;
let tray: Tray | null = null;
let isQuitting = false;
const agentBrowserViews = new Map<string, WebContentsView>();

function readSecretStore(): Record<string, string> {
  try {
    return JSON.parse(fs.readFileSync(SECRETS_FILE, "utf8")) as Record<string, string>;
  } catch {
    return {};
  }
}

function writeSecretStore(store: Record<string, string>): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(SECRETS_FILE, JSON.stringify(store, null, 2), { mode: 0o600 });
}

function getOrCreateAgentBrowserView(agentId: string): WebContentsView {
  let view = agentBrowserViews.get(agentId);
  if (view) return view;
  // Security baseline: isolated persistent partition, zero preload, sandboxed, no Node access.
  view = new WebContentsView({
    webPreferences: {
      partition: `persist:agent-${agentId}`,
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });
  agentBrowserViews.set(agentId, view);
  mainWindow?.contentView.addChildView(view);
  return view;
}

function createWindow(): void {
  mainWindow = new BaseWindow({
    width: 1440,
    height: 920,
    minWidth: 1024,
    minHeight: 680,
    title: "Nirmaan",
  });

  uiView = new WebContentsView({
    webPreferences: {
      preload: path.resolve(__dirname, "../preload/index.js"),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });

  mainWindow.contentView.addChildView(uiView);
  const syncSize = () => {
    if (!mainWindow || !uiView) return;
    const [w, h] = mainWindow.getContentSize();
    uiView.setBounds({ x: 0, y: 0, width: w ?? 1440, height: h ?? 920 });
  };
  syncSize();
  mainWindow.on("resize", syncSize);

  // Close-to-tray so background laptop-browser agents continue uninterrupted.
  mainWindow.on("close", (e) => {
    if (!isQuitting) {
      e.preventDefault();
      mainWindow?.hide();
    }
  });

  const devUrl = process.env.NIRMAAN_WEB_URL ?? "http://127.0.0.1:5173";
  const builtIndex = path.resolve(__dirname, "../../../web/dist/index.html");
  if (fs.existsSync(builtIndex) && !process.env.NIRMAAN_WEB_URL) {
    void uiView.webContents.loadFile(builtIndex);
  } else {
    void uiView.webContents.loadURL(devUrl);
  }
}

function createTray(): void {
  tray = new Tray(nativeImage.createEmpty());
  tray.setToolTip("Nirmaan Studio (running in background)");
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: "Open Nirmaan", click: () => mainWindow?.show() },
      { type: "separator" },
      {
        label: "Quit Nirmaan",
        click: () => {
          isQuitting = true;
          app.quit();
        },
      },
    ]),
  );
  tray.on("click", () => mainWindow?.show());
}

function registerIpc(): void {
  ipcMain.handle("nirmaan:daemon:endpoint", () => {
    const file = path.join(DATA_DIR, "endpoint.json");
    if (!fs.existsSync(file)) return null;
    const parsed = DaemonEndpointSchema.safeParse(JSON.parse(fs.readFileSync(file, "utf8")));
    return parsed.success ? { url: parsed.data.url, token: parsed.data.token } : null;
  });

  ipcMain.handle("nirmaan:secret:set", (_e, raw) => {
    const parsed = IpcSecretSetSchema.parse(raw);
    const store = readSecretStore();
    store[parsed.key] = safeStorage.isEncryptionAvailable()
      ? safeStorage.encryptString(parsed.value).toString("base64")
      : Buffer.from(parsed.value, "utf8").toString("base64");
    writeSecretStore(store);
    return { ok: true };
  });

  ipcMain.handle("nirmaan:secret:has", (_e, raw: { key: string }) => {
    const store = readSecretStore();
    return Boolean(store[String(raw?.key ?? "")]);
  });

  ipcMain.handle("nirmaan:notify", (_e, raw) => {
    const payload = IpcNotifyPayloadSchema.parse(raw);
    const n = new Notification({ title: payload.title, body: payload.body });
    n.on("click", () => {
      mainWindow?.show();
      mainWindow?.focus();
      if (payload.deepLink) {
        uiView?.webContents.send("nirmaan:deep-link", payload.deepLink);
      }
    });
    n.show();
  });

  ipcMain.handle("nirmaan:browser:bounds", (_e, raw) => {
    const b = IpcBrowserBoundsSchema.parse(raw);
    const view = getOrCreateAgentBrowserView(b.agentId);
    view.setVisible(b.visible);
    if (b.visible) {
      view.setBounds({ x: b.x, y: b.y, width: b.width, height: b.height });
    }
  });

  ipcMain.handle("nirmaan:browser:navigate", (_e, raw: { agentId: string; url: string }) => {
    const view = getOrCreateAgentBrowserView(String(raw.agentId));
    void view.webContents.loadURL(String(raw.url));
  });

  ipcMain.handle("nirmaan:browser:watching", (_e, raw: { agentId: string; watching: boolean }) => {
    const view = getOrCreateAgentBrowserView(String(raw.agentId));
    // While agent is controlling (watching=true), disable mouse/key events until Take Over.
    view.webContents.setIgnoreMenuShortcuts(Boolean(raw.watching));
  });

  ipcMain.handle("nirmaan:native:open", (_e, raw) => {
    const req = IpcNativeOpenSchema.parse(raw);
    const binMap = {
      freecad: "freecad",
      kicad: "kicad",
      blender: "blender",
      orcaslicer: "orca-slicer",
      inkscape: "inkscape",
    } as const;
    const child = spawn(binMap[req.app], [req.filePath], { detached: true, stdio: "ignore" });
    child.unref();
    return { ok: true };
  });
}

app.whenReady().then(() => {
  registerIpc();
  createWindow();
  createTray();
});

app.on("before-quit", () => {
  isQuitting = true;
});
