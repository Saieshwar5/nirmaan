import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";

export interface WifiUploadSession {
  token: string;
  url: string;
  productId: string;
  roundId: string;
  targetDir: string;
  expiresAt: string;
}

function getLocalLanIp(): string {
  const nets = os.networkInterfaces();
  for (const entries of Object.values(nets)) {
    for (const net of entries ?? []) {
      if (net.family === "IPv4" && !net.internal) return net.address;
    }
  }
  return "127.0.0.1";
}

/**
 * Ephemeral token-authenticated local LAN server so you can scan a QR code on
 * your phone and snap prototype / vendor sample photos straight into the active round.
 */
export class WifiPhotoUploadServer {
  private server: http.Server | null = null;
  private port = 0;
  private readonly sessions = new Map<string, WifiUploadSession>();
  private readonly onUploaded?: (info: { session: WifiUploadSession; filePath: string; filename: string }) => void;

  constructor(onUploaded?: (info: { session: WifiUploadSession; filePath: string; filename: string }) => void) {
    this.onUploaded = onUploaded;
  }

  async ensureStarted(): Promise<number> {
    if (this.server && this.port > 0) return this.port;

    this.server = http.createServer((req, res) => {
      const urlObj = new URL(req.url ?? "/", "http://localhost");
      const match = urlObj.pathname.match(/^\/upload\/([a-zA-Z0-9_-]+)$/);
      if (!match?.[1]) {
        res.writeHead(404).end("Not found");
        return;
      }

      const session = this.sessions.get(match[1]);
      if (!session || new Date(session.expiresAt).getTime() < Date.now()) {
        res.writeHead(401).end("Upload session expired");
        return;
      }

      if (req.method === "GET") {
        res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
        res.end(`<!doctype html><html><body style="font-family:system-ui;padding:24px;max-width:460px;margin:auto">
          <h2>Nirmaan Prototype / Sample Capture</h2>
          <p>Product: <strong>${session.productId}</strong></p>
          <input id="f" type="file" accept="image/*,video/*" capture="environment" style="margin:16px 0;display:block"/>
          <button onclick="send()" style="padding:12px 18px;background:#22252a;color:#fff;border:none;border-radius:8px">Upload to Round</button>
          <p id="s"></p>
          <script>async function send(){const f=document.getElementById('f').files[0];if(!f)return;document.getElementById('s').textContent='Uploading...';const r=await fetch(location.pathname+'?name='+encodeURIComponent(f.name),{method:'POST',body:f});document.getElementById('s').textContent=r.ok?'Saved to Nirmaan!':'Failed';}</script>
        </body></html>`);
        return;
      }

      if (req.method === "POST") {
        const rawName = urlObj.searchParams.get("name") ?? `capture-${Date.now()}.jpg`;
        const safeName = rawName.replace(/[^a-zA-Z0-9._-]/g, "_");
        fs.mkdirSync(session.targetDir, { recursive: true });
        const dest = path.join(session.targetDir, `${Date.now()}-${safeName}`);
        const chunks: Buffer[] = [];
        req.on("data", (c: Buffer) => chunks.push(c));
        req.on("end", () => {
          fs.writeFileSync(dest, Buffer.concat(chunks));
          this.onUploaded?.({ session, filePath: dest, filename: safeName });
          res.writeHead(201, { "content-type": "application/json" });
          res.end(JSON.stringify({ ok: true, filename: safeName }));
        });
        return;
      }

      res.writeHead(405).end("Method not allowed");
    });

    await new Promise<void>((resolve) => {
      this.server!.listen(0, "0.0.0.0", () => {
        const addr = this.server!.address();
        this.port = typeof addr === "object" && addr ? addr.port : 0;
        resolve();
      });
    });
    return this.port;
  }

  async createSession(productId: string, roundId: string, targetDir: string, ttlMinutes = 30): Promise<WifiUploadSession> {
    const port = await this.ensureStarted();
    const token = crypto.randomBytes(16).toString("base64url");
    const session: WifiUploadSession = {
      token,
      url: `http://${getLocalLanIp()}:${port}/upload/${token}`,
      productId,
      roundId,
      targetDir,
      expiresAt: new Date(Date.now() + ttlMinutes * 60_000).toISOString(),
    };
    this.sessions.set(token, session);
    return session;
  }

  async close(): Promise<void> {
    if (!this.server) return;
    await new Promise<void>((resolve) => this.server!.close(() => resolve()));
    this.server = null;
    this.port = 0;
  }
}
