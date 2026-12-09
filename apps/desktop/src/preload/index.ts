import { contextBridge, ipcRenderer } from "electron";

/**
 * Strict Preload Allowlist (contextIsolation: true, sandbox: true, nodeIntegration: false).
 * No raw ipcRenderer is ever exposed to the React renderer.
 */
const nirmaanBridge = {
  getDaemonEndpoint: (): Promise<{ url: string; token: string } | null> =>
    ipcRenderer.invoke("nirmaan:daemon:endpoint"),
  setSecret: (key: string, value: string): Promise<{ ok: boolean }> =>
    ipcRenderer.invoke("nirmaan:secret:set", { key, value }),
  hasSecret: (key: string): Promise<boolean> =>
    ipcRenderer.invoke("nirmaan:secret:has", { key }),
  notify: (payload: { title: string; body: string; tier: "p0_urgent" | "p1_digest"; deepLink?: string }): Promise<void> =>
    ipcRenderer.invoke("nirmaan:notify", payload),
  setAgentBrowserBounds: (payload: { agentId: string; x: number; y: number; width: number; height: number; visible: boolean }): Promise<void> =>
    ipcRenderer.invoke("nirmaan:browser:bounds", payload),
  navigateAgentBrowser: (agentId: string, url: string): Promise<void> =>
    ipcRenderer.invoke("nirmaan:browser:navigate", { agentId, url }),
  setAgentBrowserWatching: (agentId: string, watching: boolean): Promise<void> =>
    ipcRenderer.invoke("nirmaan:browser:watching", { agentId, watching }),
  openInNativeApp: (payload: { app: "freecad" | "kicad" | "blender" | "orcaslicer" | "inkscape"; filePath: string; productId: string; stageId: string; roundId: string }): Promise<{ ok: boolean }> =>
    ipcRenderer.invoke("nirmaan:native:open", payload),
  onDeepLink: (cb: (deepLink: string) => void): (() => void) => {
    const listener = (_e: Electron.IpcRendererEvent, link: string) => cb(link);
    ipcRenderer.on("nirmaan:deep-link", listener);
    return () => ipcRenderer.removeListener("nirmaan:deep-link", listener);
  },
};

contextBridge.exposeInMainWorld("nirmaan", nirmaanBridge);
