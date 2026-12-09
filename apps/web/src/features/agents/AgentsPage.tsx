import { DIVISION_LABELS, type AgentDefinition, type AgentId, type DivisionId } from "@nirmaan/shared";
import { Hand, Play, RefreshCw, Terminal } from "lucide-react";
import { useState } from "react";
import { DEFAULT_AGENTS } from "../../api/client.js";

interface AgentsPageProps {
  selectedAgentId: AgentId;
  onSelectAgent: (id: AgentId) => void;
}

const DIVISIONS: DivisionId[] = [
  "executive",
  "discovery_compliance",
  "product_engineering",
  "supply_chain_finance",
  "growth_customers",
];

export function AgentsPage(props: AgentsPageProps) {
  const [tab, setTab] = useState<"run" | "skills" | "tools" | "settings">("run");
  const [liveInspector, setLiveInspector] = useState(false);
  const [founderControlling, setFounderControlling] = useState(false);
  const [guidance, setGuidance] = useState("");
  const [asyncTasks, setAsyncTasks] = useState<Array<{ id: string; title: string; status: string; harness: string }>>([
    { id: "tsk_1", title: "Scan 20 Amazon.in & Flipkart competitors", status: "running · 65%", harness: "claude_code" },
    { id: "tsk_2", title: "Verify BIS IS 302-2-6 certification cost", status: "running · 30%", harness: "codex" },
  ]);

  const agent: AgentDefinition =
    DEFAULT_AGENTS.find((a) => a.id === props.selectedAgentId) ?? DEFAULT_AGENTS[0]!;

  const handleSendGuidance = () => {
    if (!guidance.trim()) return;
    setAsyncTasks((prev) => [
      { id: `tsk_${Date.now()}`, title: guidance.trim(), status: "running · 5%", harness: agent.harnessChain[0]?.harness ?? "claude_code" },
      ...prev,
    ]);
    setGuidance("");
  };

  return (
    <div className="nrm-split">
      <aside className="nrm-sidebar" style={{ width: 270 }}>
        <strong style={{ display: "block", marginBottom: 10, fontSize: 15 }}>12 Agents · 5 Divisions</strong>
        {DIVISIONS.map((div) => (
          <div key={div} style={{ marginBottom: 12 }}>
            <div style={{ fontSize: 11, color: "var(--muted)", textTransform: "uppercase", margin: "6px 6px 4px" }}>
              {DIVISION_LABELS[div]}
            </div>
            {DEFAULT_AGENTS.filter((a) => a.division === div).map((a) => (
              <button
                key={a.id}
                className="nrm-row"
                style={{
                  width: "100%",
                  border: "none",
                  borderRadius: 8,
                  background: a.id === agent.id ? "var(--selection)" : "transparent",
                  cursor: "pointer",
                  textAlign: "left",
                }}
                onClick={() => props.onSelectAgent(a.id)}
              >
                <div>
                  <div style={{ fontWeight: 500 }}>{a.name} <span style={{ color: "var(--muted)", fontSize: 12 }}>({a.avatarAnimal})</span></div>
                  <div style={{ fontSize: 11, color: "var(--muted)" }}>{a.role}</div>
                </div>
                {a.activationRule !== "always" ? (
                  <span className="nrm-pill">Standby ₹0</span>
                ) : (
                  <span className="nrm-dot working" />
                )}
              </button>
            ))}
          </div>
        ))}
      </aside>

      {/* Split Async Agent Workspace: Left Timeline/Tasks/Guidance | Right Live Browser / Tool Surface */}
      <div style={{ flex: 1, display: "grid", gridTemplateColumns: "46% 54%", minHeight: 0 }}>
        <section style={{ borderRight: "1px solid var(--border)", display: "flex", flexDirection: "column", minHeight: 0, padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <div>
              <h1 style={{ margin: 0, fontSize: 18 }}>
                {agent.name} — {agent.role}
              </h1>
              <div style={{ fontSize: 12, color: "var(--muted)" }}>
                Computer: <span className="mono">{agent.defaultComputer}</span> · Read-only: {agent.readOnly ? "yes" : "no"}
              </div>
            </div>
            <button className="nrm-btn" onClick={() => setLiveInspector((v) => !v)}>
              <Terminal size={13} style={{ verticalAlign: "middle", marginRight: 4 }} />
              {liveInspector ? "Milestones" : "Live Inspector"}
            </button>
          </div>

          <div className="nrm-tabs">
            {(["run", "skills", "tools", "settings"] as const).map((t) => (
              <button key={t} className={`nrm-tab ${tab === t ? "active" : ""}`} onClick={() => setTab(t)}>
                {t.toUpperCase()}
              </button>
            ))}
          </div>

          <div style={{ flex: 1, overflowY: "auto" }}>
            {tab === "run" ? (
              <div style={{ display: "grid", gap: 10 }}>
                <div className="nrm-panel">
                  <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 6 }}>
                    Human-Like Async Active Tasks ({asyncTasks.length} running concurrently — agent stays open for new requests)
                  </div>
                  {asyncTasks.map((t) => (
                    <div key={t.id} className="nrm-row">
                      <span>{t.title}</span>
                      <span className="nrm-pill working mono">{t.status} · {t.harness}</span>
                    </div>
                  ))}
                </div>
                {liveInspector ? (
                  <pre className="nrm-panel mono" style={{ fontSize: 12, overflowX: "auto", margin: 0 }}>
{`[12:04:11] harness=claude_code mcp=web-search tool=exa.search ok=true
[12:04:19] harness=claude_code mcp=browser tool=navigate url=amazon.in/s?k=cooktop
[12:04:22] gateway=allowed capability=web.read wall=none`}
                  </pre>
                ) : (
                  <div className="nrm-panel" style={{ fontSize: 13, color: "var(--muted)" }}>
                    ✓ Loaded Dossier + Locked Founder Constraints<br />
                    ✓ Searched Amazon.in & Flipkart via Exa + Parallel<br />
                    ◉ Extracting competitor specs & complaint clusters
                  </div>
                )}
              </div>
            ) : null}

            {tab === "skills" ? (
              <div className="nrm-panel">
                {agent.skills.map((s) => (
                  <div key={s} className="nrm-row">
                    <span className="mono">{s}/SKILL.md</span>
                    <span className="nrm-pill success">enabled</span>
                  </div>
                ))}
              </div>
            ) : null}

            {tab === "tools" ? (
              <div className="nrm-panel">
                {Object.entries(agent.permissions).map(([cap, perm]) => (
                  <div key={cap} className="nrm-row">
                    <span className="mono">{cap}</span>
                    <span className={`nrm-pill ${perm === "allowed" ? "success" : perm === "ask" ? "warning" : "danger"}`}>
                      {perm}
                    </span>
                  </div>
                ))}
              </div>
            ) : null}

            {tab === "settings" ? (
              <div className="nrm-panel" style={{ display: "grid", gap: 10 }}>
                <div>
                  <strong style={{ fontSize: 13 }}>Harness Fallback Priority Chain</strong>
                  {agent.harnessChain.map((h, i) => (
                    <div key={h.harness} className="nrm-row">
                      <span className="mono">{i + 1}. {h.harness} ({h.model})</span>
                      <span className="nrm-pill">{h.enabled ? "active" : "off"}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          <div style={{ display: "flex", gap: 8, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
            <input
              className="nrm-input"
              placeholder={`Ask ${agent.name} or spawn another concurrent background task...`}
              value={guidance}
              onChange={(e) => setGuidance(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSendGuidance()}
            />
            <button className="nrm-btn nrm-btn-primary" onClick={handleSendGuidance}>
              <Play size={14} />
            </button>
          </div>
        </section>

        {/* Right Panel: Dual-Mode Live Browser (Electron WebContentsView OR E2B Desktop noVNC) */}
        <section style={{ display: "flex", flexDirection: "column", minHeight: 0, padding: 14, background: "var(--soft)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <div className="nrm-input mono" style={{ flex: 1, fontSize: 12 }}>
              {agent.defaultComputer === "local_laptop"
                ? `Electron WebContentsView (persist:agent-${agent.id})`
                : `E2B Desktop Live Stream (${agent.rightPanel})`}
            </div>
            <span className={`nrm-pill ${founderControlling ? "warning" : "working"}`}>
              {founderControlling ? "You're controlling" : "Agent controlling"}
            </span>
            <button className="nrm-btn nrm-btn-primary" onClick={() => setFounderControlling((v) => !v)}>
              {founderControlling ? (
                <><RefreshCw size={13} style={{ verticalAlign: "middle", marginRight: 4 }} /> Hand Back</>
              ) : (
                <><Hand size={13} style={{ verticalAlign: "middle", marginRight: 4 }} /> Take Over</>
              )}
            </button>
          </div>
          <div
            className="nrm-panel"
            style={{
              flex: 1,
              display: "grid",
              placeItems: "center",
              textAlign: "center",
              color: "var(--muted)",
            }}
          >
            <div>
              <strong style={{ color: "var(--text)", display: "block", marginBottom: 6 }}>
                Live {agent.rightPanel.replace("_", " ")} viewport for {agent.name}
              </strong>
              <div style={{ fontSize: 13 }}>
                Zero bot-detection evasion · Auto-pauses on CAPTCHA / login walls for your 1-click Take Over → Hand Back.
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
