import { useState } from "react";
import type { StudioState } from "../../api/client.js";
import { WmApiClient } from "../../api/wm-transport.js";

interface SettingsPageProps {
  state: StudioState;
  theme: "system" | "light" | "dark";
  density: "comfortable" | "compact";
  onChangeTheme: (t: "system" | "light" | "dark") => void;
  onChangeDensity: (d: "comfortable" | "compact") => void;
  onPaired?: (baseUrl: string) => void;
}

export function SettingsPage(props: SettingsPageProps) {
  const [wmUrl, setWmUrl] = useState(props.state.connectedWmUrl);
  const [setupCode, setSetupCode] = useState("");
  const [pairedMsg, setPairedMsg] = useState<string | null>(null);
  const [pairing, setPairing] = useState(false);

  const handlePair = async () => {
    if (!setupCode.trim()) return;
    setPairing(true);
    try {
      await WmApiClient.pairDevice(wmUrl.trim(), setupCode.trim(), "Nirmaan Desktop");
      setPairedMsg(`Paired with ${wmUrl} — device token saved.`);
      setSetupCode("");
      props.onPaired?.(wmUrl.trim());
    } catch (err) {
      setPairedMsg(err instanceof Error ? err.message : "Pairing failed");
    } finally {
      setPairing(false);
    }
  };

  return (
    <div className="nrm-page" style={{ display: "grid", gap: 16, maxWidth: 880 }}>
      <h1 style={{ margin: 0, fontSize: 20 }}>Settings & Studio Infrastructure</h1>

      <div className="nrm-panel">
        <strong style={{ display: "block", marginBottom: 8 }}>Appearance & Density</strong>
        <div className="nrm-row">
          <span>Theme (default: System light/dark)</span>
          <div style={{ display: "flex", gap: 6 }}>
            {(["system", "light", "dark"] as const).map((t) => (
              <button key={t} className={`nrm-btn ${props.theme === t ? "nrm-btn-primary" : ""}`} onClick={() => props.onChangeTheme(t)}>
                {t}
              </button>
            ))}
          </div>
        </div>
        <div className="nrm-row">
          <span>Information Density</span>
          <div style={{ display: "flex", gap: 6 }}>
            {(["comfortable", "compact"] as const).map((d) => (
              <button key={d} className={`nrm-btn ${props.density === d ? "nrm-btn-primary" : ""}`} onClick={() => props.onChangeDensity(d)}>
                {d}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="nrm-panel" style={{ display: "grid", gap: 8 }}>
        <strong>Cloudflare WM Pairing (One-Time Setup Code)</strong>
        <input
          className="nrm-input mono"
          placeholder="WM URL (e.g. https://nirmaan-wm.your-subdomain.workers.dev or http://127.0.0.1:8787)"
          value={wmUrl}
          onChange={(e) => setWmUrl(e.target.value)}
        />
        <div style={{ display: "flex", gap: 8 }}>
          <input
            className="nrm-input mono"
            placeholder="Paste NRM-XXXXXXXXXX setup code from WM"
            value={setupCode}
            onChange={(e) => setSetupCode(e.target.value)}
          />
          <button className="nrm-btn nrm-btn-primary" disabled={pairing} onClick={() => void handlePair()}>
            {pairing ? "Pairing..." : "Pair Device"}
          </button>
        </div>
        {pairedMsg ? <p style={{ fontSize: 12, color: "var(--muted)", margin: 0 }}>{pairedMsg}</p> : null}
      </div>

      <div className="nrm-panel">
        <strong style={{ display: "block", marginBottom: 8 }}>Company Charter Guardrails & Compute Ceilings</strong>
        <div className="nrm-row">
          <span>Minimum Net Margin Floor</span>
          <span className="mono">{props.state.charter.minNetMarginPct}%</span>
        </div>
        <div className="nrm-row">
          <span>Daily / Monthly Compute Cap (E2B + Search + APIs)</span>
          <span className="mono">₹{props.state.charter.dailyComputeCapInr} / ₹{props.state.charter.monthlyComputeCapInr}</span>
        </div>
        <div className="nrm-row">
          <span>ROAS Circuit Breaker Floor / Price Drift Bound</span>
          <span className="mono">{props.state.charter.minRoasFloor}x · ±{props.state.charter.maxPriceDriftPct}%</span>
        </div>
        <div className="nrm-row">
          <span>Stall Watchdog Timeout / Max Internal Engineering Cycles</span>
          <span className="mono">{props.state.charter.stallTimeoutMinutes} min · {props.state.charter.maxEngineeringFixCycles} cycles</span>
        </div>
      </div>

      <div className="nrm-panel">
        <strong style={{ display: "block", marginBottom: 8 }}>Backups, 24/7 CEO Bot & Integrations</strong>
        <div className="nrm-row">
          <span>3-Layer Backup Status (D1 PITR · Nightly R2 · Laptop Pull)</span>
          <span className="nrm-pill success">Restore drill ready (`pnpm restore-drill`)</span>
        </div>
        <div className="nrm-row">
          <span>24/7 CEO Bot (Telegram / WhatsApp)</span>
          <span className="nrm-pill">Webhook: /webhooks/telegram</span>
        </div>
        <div className="nrm-row">
          <span>Pluggable MicroVM Provider</span>
          <span className="nrm-pill">E2B Desktop (immediate post-run destroy)</span>
        </div>
        <div className="nrm-row">
          <span>Web Search Providers</span>
          <span className="nrm-pill">Exa + Parallel.ai</span>
        </div>
      </div>
    </div>
  );
}
