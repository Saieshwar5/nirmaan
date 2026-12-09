import { DIVISION_LABELS, type AgentDefinition, type AgentId, type DivisionId } from "@nirmaan/shared";
import { ArrowLeft, ArrowRight, Hand, Lock, Play, RefreshCw, RotateCw, Terminal } from "lucide-react";
import { useState } from "react";
import { DEFAULT_AGENTS } from "../../api/client.js";
import { AgentAvatar } from "../../components/AgentAvatar.js";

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

const SAMPLE_COMPETITORS = [
  { brand: "Prestige PIC 20", price: "₹1,849", rating: "4.2 ★", reviews: "41,200", complaint: "Loud cooling fan" },
  { brand: "Philips HD4928/01", price: "₹2,899", rating: "4.4 ★", reviews: "28,900", complaint: "Short 1.1m cord" },
  { brand: "Pigeon Cruise 1800W", price: "₹1,499", rating: "4.0 ★", reviews: "52,400", complaint: "Glass cracks near edge" },
  { brand: "Havells Insta Cook", price: "₹2,590", rating: "4.3 ★", reviews: "9,140", complaint: "Touch buttons lag" },
];

export function AgentsPage(props: AgentsPageProps) {
  const [tab, setTab] = useState<"run" | "skills" | "tools" | "settings">("run");
  const [liveInspector, setLiveInspector] = useState(false);
  const [founderControlling, setFounderControlling] = useState(false);
  const [guidance, setGuidance] = useState("");
  const [asyncTasks, setAsyncTasks] = useState<Array<{ id: string; title: string; pct: number; harness: string }>>([
    { id: "tsk_1", title: "Scan 20 Amazon.in & Flipkart induction cooktops", pct: 65, harness: "claude_code" },
    { id: "tsk_2", title: "Verify BIS IS 302-2-6 lab testing timeline & fee", pct: 32, harness: "codex" },
  ]);

  const agent: AgentDefinition =
    DEFAULT_AGENTS.find((a) => a.id === props.selectedAgentId) ?? DEFAULT_AGENTS[0]!;

  const handleSendGuidance = () => {
    if (!guidance.trim()) return;
    setAsyncTasks((prev) => [
      { id: `tsk_${Date.now()}`, title: guidance.trim(), pct: 8, harness: agent.harnessChain[0]?.harness ?? "claude_code" },
      ...prev,
    ]);
    setGuidance("");
  };

  return (
    <div className="nrm-split">
      <aside className="nrm-sidebar" style={{ width: 232 }}>
        <div style={{ padding: "0 8px 10px", display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <strong style={{ fontSize: 15 }}>Agents</strong>
          <span className="nrm-kicker">12 · 5 Div</span>
        </div>
        {DIVISIONS.map((div) => (
          <div key={div} style={{ marginBottom: 10 }}>
            <div className="nrm-kicker" style={{ margin: "10px 8px 4px" }}>{DIVISION_LABELS[div]}</div>
            {DEFAULT_AGENTS.filter((a) => a.division === div).map((a) => (
              <button
                key={a.id}
                className={`nrm-nav-row ${a.id === agent.id ? "active" : ""}`}
                onClick={() => props.onSelectAgent(a.id)}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                  <AgentAvatar agent={a} size={24} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{a.name}</div>
                    <div style={{ fontSize: 11, color: "var(--muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{a.role}</div>
                  </div>
                </div>
                {a.activationRule !== "always" ? (
                  <span className="nrm-pill">₹0</span>
                ) : (
                  <span className="nrm-dot working" />
                )}
              </button>
            ))}
          </div>
        ))}
      </aside>

      <div style={{ flex: 1, minWidth: 0, display: "grid", gridTemplateColumns: "minmax(0, 44%) minmax(0, 56%)", minHeight: 0 }}>
        {/* Left Pane: Async Tasks, Timeline & Always-Open Guidance */}
        <section style={{ minWidth: 0, borderRight: "1px solid var(--border)", display: "flex", flexDirection: "column", minHeight: 0, padding: "18px 20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 11, minWidth: 0 }}>
              <AgentAvatar agent={agent} size={36} />
              <div style={{ minWidth: 0 }}>
                <h1 style={{ margin: 0, fontSize: 17, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {agent.name} · {agent.role}
                </h1>
                <div className="mono" style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 2 }}>
                  {agent.defaultComputer} · {agent.readOnly ? "read-only" : "read/write"}
                </div>
              </div>
            </div>
            <button className="nrm-btn nrm-btn-sm" onClick={() => setLiveInspector((v) => !v)}>
              <Terminal size={13} /> {liveInspector ? "Milestones" : "Inspector"}
            </button>
          </div>

          <div className="nrm-tabs">
            {([["run", "Run"], ["skills", "Skills"], ["tools", "Tools"], ["settings", "Settings"]] as const).map(([id, label]) => (
              <button key={id} className={`nrm-tab ${tab === id ? "active" : ""}`} onClick={() => setTab(id)}>
                {label}
              </button>
            ))}
          </div>

          <div style={{ flex: 1, overflowY: "auto", paddingRight: 2 }}>
            {tab === "run" ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div>
                  <div className="nrm-kicker" style={{ marginBottom: 8 }}>
                    Concurrent Background Tasks ({asyncTasks.length})
                  </div>
                  <div style={{ borderTop: "1px solid var(--border)" }}>
                    {asyncTasks.map((t) => (
                      <div key={t.id} style={{ padding: "10px 2px", borderBottom: "1px solid var(--border)", display: "flex", flexDirection: "column", gap: 6 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                          <span style={{ fontSize: 13, fontWeight: 500 }}>{t.title}</span>
                          <span className="nrm-pill working mono">{t.pct}% · {t.harness}</span>
                        </div>
                        <div style={{ height: 3, borderRadius: 99, background: "var(--soft)", overflow: "hidden" }}>
                          <div style={{ width: `${t.pct}%`, height: "100%", background: "var(--working)" }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {liveInspector ? (
                  <pre className="mono" style={{ margin: 0, padding: 12, borderRadius: 10, background: "#14171d", color: "#d5dae4", fontSize: 11.5, overflowX: "auto", lineHeight: 1.6 }}>
{`12:04:11  harness=claude_code  mcp=web-search  tool=exa.search       ok=true
12:04:19  harness=claude_code  mcp=browser     tool=navigate         amazon.in/s?k=cooktop
12:04:22  gateway=allowed      cap=web.read    wall=none             0.4s`}
                  </pre>
                ) : (
                  <div>
                    <div className="nrm-kicker" style={{ marginBottom: 8 }}>Run Timeline</div>
                    <div style={{ borderLeft: "1px solid var(--border-panel)", marginLeft: 6, paddingLeft: 14, display: "flex", flexDirection: "column", gap: 10, fontSize: 13 }}>
                      <div><strong>Loaded Dossier & Founder Constraints</strong> <span style={{ color: "var(--muted)" }}>· 10:02</span></div>
                      <div><strong>Queried Exa & Parallel across 22 listings</strong> <span style={{ color: "var(--muted)" }}>· 10:04</span></div>
                      <div style={{ color: "var(--working)" }}><strong>Extracting specs, price bands & complaint clusters…</strong></div>
                    </div>
                  </div>
                )}
              </div>
            ) : null}

            {tab === "skills" ? (
              <div>
                {agent.skills.map((s) => (
                  <div key={s} className="nrm-row">
                    <span className="mono" style={{ fontSize: 12.5 }}>{s}/SKILL.md</span>
                    <span className="nrm-pill success">enabled</span>
                  </div>
                ))}
              </div>
            ) : null}

            {tab === "tools" ? (
              <div>
                {Object.entries(agent.permissions).map(([cap, perm]) => (
                  <div key={cap} className="nrm-row">
                    <span className="mono" style={{ fontSize: 12.5 }}>{cap}</span>
                    <span className={`nrm-pill ${perm === "allowed" ? "success" : perm === "ask" ? "warning" : "danger"}`}>{perm}</span>
                  </div>
                ))}
              </div>
            ) : null}

            {tab === "settings" ? (
              <div>
                <div className="nrm-kicker" style={{ marginBottom: 8 }}>Harness Auto-Fallback Priority</div>
                {agent.harnessChain.map((h, i) => (
                  <div key={h.harness} className="nrm-row">
                    <span className="mono" style={{ fontSize: 12.5 }}>{i + 1}. {h.harness} · {h.model}</span>
                    <span className="nrm-pill">enabled</span>
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          <div style={{ display: "flex", gap: 8, paddingTop: 12, marginTop: 8, borderTop: "1px solid var(--border)" }}>
            <input
              className="nrm-input"
              placeholder={`Ask ${agent.name} or spawn another concurrent task…`}
              value={guidance}
              onChange={(e) => setGuidance(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSendGuidance()}
            />
            <button className="nrm-btn nrm-btn-primary" onClick={handleSendGuidance} aria-label="Send guidance">
              <Play size={14} />
            </button>
          </div>
        </section>

        {/* Right Pane: Realistic Embedded Browser Frame */}
        <section style={{ minWidth: 0, display: "flex", flexDirection: "column", minHeight: 0, padding: 14, background: "var(--soft)", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ display: "flex", gap: 2 }}>
              <button className="nrm-btn nrm-btn-sm nrm-btn-ghost" aria-label="Back"><ArrowLeft size={14} /></button>
              <button className="nrm-btn nrm-btn-sm nrm-btn-ghost" aria-label="Forward"><ArrowRight size={14} /></button>
              <button className="nrm-btn nrm-btn-sm nrm-btn-ghost" aria-label="Reload"><RotateCw size={13} /></button>
            </div>
            <div
              className="mono"
              style={{
                flex: 1, minWidth: 0, padding: "6px 10px", borderRadius: 8, background: "var(--surface)",
                border: "1px solid var(--border)", fontSize: 12, color: "var(--muted)",
                display: "flex", alignItems: "center", gap: 6, overflow: "hidden", whiteSpace: "nowrap",
              }}
            >
              <Lock size={11} />
              <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
                amazon.in/s?k=portable+induction+cooktop+1800w
              </span>
            </div>
            <span className={`nrm-pill ${founderControlling ? "warning" : "working"}`}>
              <span className={`nrm-dot ${founderControlling ? "warning" : "working"}`} />
              {founderControlling ? "You" : "Agent"}
            </span>
            <button className="nrm-btn nrm-btn-sm nrm-btn-primary" onClick={() => setFounderControlling((v) => !v)}>
              {founderControlling ? <><RefreshCw size={13} /> Hand Back</> : <><Hand size={13} /> Take Over</>}
            </button>
          </div>

          <div className="nrm-panel" style={{ flex: 1, display: "flex", flexDirection: "column", gap: 14, overflowY: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: 10, borderBottom: "1px solid var(--border)" }}>
              <div>
                <div className="nrm-kicker">Live Extracted Marketplace Capture ({agent.defaultComputer})</div>
                <strong style={{ fontSize: 14 }}>Portable Induction Cooktop — Top Indian Listings</strong>
              </div>
              <span className="nrm-pill success">Zero Evasion · Clean Session</span>
            </div>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
              <thead>
                <tr style={{ textAlign: "left", borderBottom: "1px solid var(--border)" }}>
                  {["Competitor", "Price", "Rating", "Reviews", "Top Complaint"].map((h) => (
                    <th key={h} className="nrm-kicker" style={{ padding: "6px 4px" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {SAMPLE_COMPETITORS.map((c) => (
                  <tr key={c.brand} style={{ borderBottom: "1px solid var(--border)" }}>
                    <td style={{ padding: "9px 4px", fontWeight: 500 }}>{c.brand}</td>
                    <td className="mono" style={{ padding: "9px 4px" }}>{c.price}</td>
                    <td className="mono" style={{ padding: "9px 4px" }}>{c.rating}</td>
                    <td className="mono" style={{ padding: "9px 4px", color: "var(--muted)" }}>{c.reviews}</td>
                    <td style={{ padding: "9px 4px", color: "var(--text-secondary)" }}>{c.complaint}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ marginTop: "auto", padding: "10px 12px", borderRadius: 8, background: "var(--soft)", fontSize: 12, color: "var(--muted)" }}>
              When {agent.name} encounters a CAPTCHA or login wall, the origin locks after 1 hit and pauses here — click <strong>Take Over</strong> above to solve it directly inside the live view.
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
