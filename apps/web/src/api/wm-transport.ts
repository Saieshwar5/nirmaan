import type { AutonomyPreset } from "@nirmaan/shared";

export interface WmConnectionConfig {
  baseUrl: string;
  token: string;
}

const STORAGE_KEY = "nirmaan_wm_conn_v1";

export function loadWmConnection(): WmConnectionConfig | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WmConnectionConfig;
    return parsed.baseUrl && parsed.token ? parsed : null;
  } catch {
    return null;
  }
}

export function saveWmConnection(conn: WmConnectionConfig): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...conn, baseUrl: conn.baseUrl.replace(/\/$/, "") }));
}

export class WmApiClient {
  private readonly baseUrl: string;
  private readonly token: string;

  constructor(conn: WmConnectionConfig) {
    this.baseUrl = conn.baseUrl.replace(/\/$/, "");
    this.token = conn.token;
  }

  private async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const idem = method !== "GET" ? `web_${Date.now()}_${Math.random().toString(36).slice(2, 8)}` : undefined;
    const res = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers: {
        ...(body !== undefined ? { "content-type": "application/json" } : {}),
        ...(this.token ? { authorization: `Bearer ${this.token}` } : {}),
        ...(idem ? { "idempotency-key": idem } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      throw new Error(`WM API ${method} ${path} failed (${res.status})`);
    }
    return (await res.json()) as T;
  }

  static async pairDevice(baseUrl: string, code: string, deviceName: string): Promise<WmConnectionConfig> {
    const clean = baseUrl.replace(/\/$/, "");
    const res = await fetch(`${clean}/auth/pair`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code, deviceName }),
    });
    if (!res.ok) throw new Error(`Pairing failed (HTTP ${res.status})`);
    const data = (await res.json()) as { token: string };
    const conn = { baseUrl: clean, token: data.token };
    saveWmConnection(conn);
    return conn;
  }

  health() {
    return this.request<{ ok: boolean }>("GET", "/health");
  }

  getCharter() {
    return this.request<{ charter: Record<string, unknown> }>("GET", "/charter");
  }

  updateCharter(patch: { autonomyPreset?: AutonomyPreset; globalPaused?: boolean }) {
    return this.request<{ charter: Record<string, unknown> }>("PUT", "/charter", patch);
  }

  issueDirective(text: string) {
    return this.request<{ id: string }>("POST", "/directives", { text });
  }

  listProducts() {
    return this.request<{ products: Array<Record<string, unknown>> }>("GET", "/products");
  }

  createProduct(input: { name: string; idea: string; targetCustomer: string; targetPrice: number; hasElectronics: boolean }) {
    return this.request<{ id: string }>("POST", "/products", input);
  }

  greenlightProduct(productId: string) {
    return this.request<{ productId: string; roundId: string }>("POST", `/products/${productId}/greenlight`);
  }

  updateDossier(productId: string, markdown: string) {
    return this.request<{ ok: boolean }>("PUT", `/products/${productId}/dossier`, { markdown, editedByOwner: true });
  }

  toggleSchedule(scheduleId: string, enabled: boolean) {
    return this.request<{ id: string }>("PATCH", `/schedules/${scheduleId}`, { enabled });
  }

  runScheduleNow(scheduleId: string) {
    return this.request<{ taskId: string }>("POST", `/schedules/${scheduleId}/run-now`);
  }

  toggleConstraint(constraintId: string) {
    return this.request<{ id: string; locked: boolean }>("POST", `/constraints/${constraintId}/toggle`);
  }
}
