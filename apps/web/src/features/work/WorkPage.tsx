import type { AutonomyPreset } from "@nirmaan/shared";
import { ArrowRight, Check, Lock, Play, Plus, QrCode, Sparkles, Unlock } from "lucide-react";
import { useState } from "react";
import { DEFAULT_AGENTS, presetLabel, type StudioState, type UiDecisionCard, type UiProduct } from "../../api/client.js";
import { AgentAvatar } from "../../components/AgentAvatar.js";
import cooktopRenderUrl from "../../assets/cooktop-render.jpg";

interface WorkPageProps {
  state: StudioState;
  selectedProductId: string | null;
  onSelectProduct: (id: string | null) => void;
  onSetPreset: (preset: AutonomyPreset) => void;
  onIssueDirective: (text: string) => void;
  onToggleSchedule: (id: string) => void;
  onRunScheduleNow: (id: string) => void;
  onDecideCard: (card: UiDecisionCard, decision: "approved" | "rejected") => void;
  onJumpIn: (card: UiDecisionCard) => void;
  onCreateProduct: (input: { name: string; idea: string; targetCustomer: string; targetPrice: number; hasElectronics: boolean }) => void;
  onEditDossier: (productId: string, markdown: string) => void;
  onToggleConstraint: (constraintId: string) => void;
}

export function WorkPage(props: WorkPageProps) {
  const [directive, setDirective] = useState("");
  const [newOpen, setNewOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [showLibrary, setShowLibrary] = useState(false);
  const [stageTab, setStageTab] = useState<"overview" | "diff" | "dossier" | "constraints">("overview");
  const [form, setForm] = useState({ name: "", idea: "", targetCustomer: "", targetPrice: "999", hasElectronics: false });

  const selectedProduct: UiProduct | null =
    props.selectedProductId ? props.state.products.find((p) => p.id === props.selectedProductId) ?? null : null;
  const pendingCards = props.state.decisionCards.filter((c) => c.status === "pending");
  const computePct = Math.min(
    100,
    Math.round((props.state.dailyComputeSpendInr / Math.max(1, props.state.charter.dailyComputeCapInr)) * 100),
  );
  const activeAgentCount = DEFAULT_AGENTS.filter((a) => a.activationRule === "always").length;

  const submitDirective = () => {
    if (!directive.trim()) return;
    props.onIssueDirective(directive.trim());
    setDirective("");
  };

  const submitNewProduct = () => {
    if (!form.name.trim() || !form.idea.trim()) return;
    props.onCreateProduct({
      name: form.name.trim(),
      idea: form.idea.trim(),
      targetCustomer: form.targetCustomer.trim(),
      targetPrice: Number(form.targetPrice) || 0,
      hasElectronics: form.hasElectronics,
    });
    setForm({ name: "", idea: "", targetCustomer: "", targetPrice: "999", hasElectronics: false });
    setNewOpen(false);
  };

  return (
    <div className="nrm-split">
      <aside className="nrm-sidebar">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0 6px 12px" }}>
          <strong style={{ fontSize: 15, letterSpacing: "-0.02em" }}>Work</strong>
          <button className="nrm-btn nrm-btn-sm" onClick={() => setNewOpen(true)}>
            <Plus size={13} /> New
          </button>
        </div>

        <button className={`nrm-nav-row ${!selectedProduct ? "active" : ""}`} onClick={() => props.onSelectProduct(null)}>
          <span>Company Pulse</span>
          {pendingCards.length > 0 ? <span className="nrm-pill warning mono">{pendingCards.length}</span> : null}
        </button>

        <div className="nrm-kicker" style={{ margin: "18px 10px 6px" }}>
          Products ({props.state.products.length})
        </div>
        {props.state.products.map((p) => (
          <button
            key={p.id}
            className={`nrm-nav-row ${selectedProduct?.id === p.id ? "active" : ""}`}
            onClick={() => props.onSelectProduct(p.id)}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
              <span className={`nrm-dot ${p.status === "pitch" ? "warning" : "working"}`} />
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</span>
            </div>
            <span className="mono" style={{ fontSize: 12, color: "var(--muted)" }}>₹{p.targetPrice}</span>
          </button>
        ))}

        <div style={{ marginTop: 20, paddingTop: 14, borderTop: "1px solid var(--border)" }}>
          <button className="nrm-nav-row" onClick={() => setShowLibrary((v) => !v)}>
            <span style={{ color: "var(--text-secondary)", fontSize: 13 }}>Cloud Studio Library</span>
            <span className="nrm-pill mono">{props.state.vendors.length + props.state.materials.length}</span>
          </button>
        </div>
      </aside>

      <section className="nrm-main">
        {!selectedProduct ? (
          <div style={{ maxWidth: 980, display: "flex", flexDirection: "column", gap: 24 }}>
            {/* Top Header + Segmented 3-Preset Autonomy Control */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, flexWrap: "wrap" }}>
              <div>
                <h1 style={{ margin: 0, fontSize: 22 }}>Company Pulse</h1>
                <p style={{ margin: "4px 0 0", color: "var(--muted)", fontSize: 13.5 }}>
                  90% proactive studio execution · 10% founder judgment · step in anytime
                </p>
              </div>
              <div className="nrm-segmented" role="group" aria-label="Autonomy Preset">
                {(["cautious_70", "balanced_90", "high_auto_95"] as AutonomyPreset[]).map((preset) => (
                  <button
                    key={preset}
                    className={`nrm-seg-btn ${props.state.charter.autonomyPreset === preset ? "active" : ""}`}
                    onClick={() => props.onSetPreset(preset)}
                  >
                    {presetLabel(preset)}
                  </button>
                ))}
              </div>
            </div>

            {/* Clean Executive KPI Strip */}
            <div className="nrm-kpi-strip">
              <div className="nrm-kpi-cell">
                <span className="nrm-kicker">Products in Flight</span>
                <span className="nrm-kpi-val mono">{props.state.products.length}</span>
                <span style={{ fontSize: 12, color: "var(--muted)" }}>1 active · 1 pitched</span>
              </div>
              <div className="nrm-kpi-cell">
                <span className="nrm-kicker">Waiting on You</span>
                <span className="nrm-kpi-val mono">{pendingCards.length}</span>
                <span style={{ fontSize: 12, color: "var(--muted)" }}>1 stalled · 3 decisions</span>
              </div>
              <div className="nrm-kpi-cell">
                <span className="nrm-kicker">Compute Today</span>
                <span className="nrm-kpi-val mono">₹{props.state.dailyComputeSpendInr}</span>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ flex: 1, height: 4, borderRadius: 99, background: "var(--soft)", overflow: "hidden" }}>
                    <div style={{ width: `${computePct}%`, height: "100%", background: "var(--accent)" }} />
                  </div>
                  <span className="mono" style={{ fontSize: 11, color: "var(--muted)" }}>{computePct}%</span>
                </div>
              </div>
              <div className="nrm-kpi-cell">
                <span className="nrm-kicker">Specialist Team</span>
                <span className="nrm-kpi-val mono">{activeAgentCount} / {DEFAULT_AGENTS.length}</span>
                <span style={{ fontSize: 12, color: "var(--muted)" }}>3 dormant at ₹0</span>
              </div>
            </div>

            {/* Sleek Inline Director's Directive Bar */}
            <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 6px 6px 14px", borderRadius: 10, border: "1px solid var(--border-panel)", background: "var(--soft)" }}>
              <Sparkles size={15} color="var(--muted)" style={{ flexShrink: 0 }} />
              <input
                style={{ flex: 1, border: "none", background: "transparent", outline: "none", fontSize: 13.5 }}
                placeholder="Director's Directive — steer all 12 agents (e.g. Focus on sub-₹500 kitchen organizers with 45%+ margin)"
                value={directive}
                onChange={(e) => setDirective(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && submitDirective()}
              />
              <button className="nrm-btn nrm-btn-sm nrm-btn-primary" onClick={submitDirective}>
                Direct <ArrowRight size={13} />
              </button>
            </div>

            {/* Flat Editorial 10% Waiting Queue (No harsh colored borders or stacked boxes) */}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
                <h2 style={{ margin: 0, fontSize: 15 }}>Waiting for Your 10% Judgment</h2>
                <span className="nrm-kicker">{pendingCards.length} pending</span>
              </div>
              <div style={{ borderTop: "1px solid var(--border)" }}>
                {pendingCards.map((card) => {
                  const agent = DEFAULT_AGENTS.find((a) => a.id === card.agentId);
                  return (
                    <div key={card.id} style={{ padding: "16px 4px", borderBottom: "1px solid var(--border)", display: "flex", flexDirection: "column", gap: 8 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                          {agent ? <AgentAvatar agent={agent} size={26} /> : null}
                          <strong style={{ fontSize: 14 }}>{card.title}</strong>
                        </div>
                        <span className={`nrm-pill ${card.category === "stalled" ? "danger" : card.category === "greenlight" ? "success" : "warning"}`}>
                          <span className={`nrm-dot ${card.category === "stalled" ? "danger" : card.category === "greenlight" ? "success" : "warning"}`} />
                          {card.category === "physical" ? "Your Hands" : card.category.replace("_", " ")}
                        </span>
                      </div>

                      <div style={{ paddingLeft: 36, display: "flex", flexDirection: "column", gap: 8 }}>
                        <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: 13 }}>
                          {card.why} <span style={{ color: "var(--muted)" }}>· {card.impact}</span>
                        </p>
                        {card.attemptedFixes?.length ? (
                          <div style={{ fontSize: 12, color: "var(--muted)" }}>
                            Already tried: {card.attemptedFixes.join(" · ")}
                          </div>
                        ) : null}
                        <div style={{ display: "flex", alignItems: "center", gap: 8, paddingTop: 2 }}>
                          {card.jumpIn ? (
                            <button className="nrm-btn nrm-btn-sm nrm-btn-primary" onClick={() => props.onJumpIn(card)}>
                              Jump In Here
                            </button>
                          ) : null}
                          {card.category === "physical" ? (
                            <button className="nrm-btn nrm-btn-sm nrm-btn-primary" onClick={() => setQrOpen(true)}>
                              <QrCode size={13} /> Snap via Wi-Fi QR
                            </button>
                          ) : null}
                          <button className="nrm-btn nrm-btn-sm" onClick={() => props.onDecideCard(card, "approved")}>
                            <Check size={13} /> Approve
                          </button>
                          <button className="nrm-btn nrm-btn-sm nrm-btn-danger-ghost" onClick={() => props.onDecideCard(card, "rejected")}>
                            Dismiss
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {pendingCards.length === 0 ? (
                  <p style={{ color: "var(--muted)", padding: "18px 4px", margin: 0 }}>
                    All clear — zero items waiting on you.
                  </p>
                ) : null}
              </div>
            </div>

            {/* Portfolio Matrix */}
            <div className="nrm-section">
              <h2 style={{ margin: "0 0 12px", fontSize: 15 }}>Portfolio Matrix</h2>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ textAlign: "left", borderBottom: "1px solid var(--border)" }}>
                    {["Product", "Target", "Research", "Design", "Procure", "Finance", "Marketing", "Launch"].map((h) => (
                      <th key={h} className="nrm-kicker" style={{ padding: "8px 6px", fontWeight: 600 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {props.state.products.map((p) => (
                    <tr key={p.id} style={{ borderBottom: "1px solid var(--border)", cursor: "pointer" }} onClick={() => props.onSelectProduct(p.id)}>
                      <td style={{ padding: "11px 6px", fontWeight: 500 }}>{p.name}</td>
                      <td className="mono" style={{ padding: "11px 6px", color: "var(--muted)" }}>₹{p.targetPrice}</td>
                      {p.stages.map((s) => (
                        <td key={s.id} style={{ padding: "11px 6px" }}>
                          <span className={`nrm-pill ${s.status === "approved" ? "success" : s.status === "in_review" ? "warning" : ""}`}>
                            {s.status.replace("_", " ")}
                          </span>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Dual-Mode Schedules */}
            <div className="nrm-section">
              <h2 style={{ margin: "0 0 8px", fontSize: 15 }}>24/7 Proactive Schedules</h2>
              <div>
                {props.state.schedules.map((sch) => (
                  <div key={sch.id} className="nrm-row">
                    <div>
                      <div style={{ fontWeight: 500 }}>{sch.label}</div>
                      <div className="mono" style={{ fontSize: 12, color: "var(--muted)" }}>
                        {sch.agentId} · {sch.cronExpr}
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button className={`nrm-btn nrm-btn-sm ${sch.enabled ? "nrm-btn-primary" : ""}`} onClick={() => props.onToggleSchedule(sch.id)}>
                        {sch.enabled ? "ON" : "OFF"}
                      </button>
                      <button className="nrm-btn nrm-btn-sm" onClick={() => props.onRunScheduleNow(sch.id)}>
                        <Play size={12} /> Run Now
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {showLibrary ? (
              <div className="nrm-section">
                <h2 style={{ margin: "0 0 12px", fontSize: 15 }}>Cloud Studio Library (Shared Across All Products)</h2>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
                  <div>
                    <div className="nrm-kicker" style={{ marginBottom: 6 }}>Shared Vendors</div>
                    {props.state.vendors.map((v) => (
                      <div key={v.id} className="nrm-row">
                        <span>{v.name} · <span style={{ color: "var(--muted)" }}>{v.city}</span></span>
                        <span className="mono" style={{ fontSize: 12 }}>MOQ {v.moq} · ★{v.rating}</span>
                      </div>
                    ))}
                  </div>
                  <div>
                    <div className="nrm-kicker" style={{ marginBottom: 6 }}>Shared Material & GST Cost DB</div>
                    {props.state.materials.map((m) => (
                      <div key={m.id} className="nrm-row">
                        <span>{m.name}</span>
                        <span className="mono" style={{ fontSize: 12 }}>₹{m.unitCostInr}/{m.unit} · {m.gstPct}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          <div style={{ maxWidth: 980, display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16 }}>
              <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
                <img
                  src={cooktopRenderUrl}
                  alt={selectedProduct.name}
                  style={{ width: 52, height: 52, borderRadius: 10, objectFit: "cover", border: "1px solid var(--border)", background: "#ffffff" }}
                />
                <div>
                  <h1 style={{ margin: 0, fontSize: 21 }}>{selectedProduct.name}</h1>
                  <div style={{ color: "var(--muted)", fontSize: 13, marginTop: 2 }}>
                    {selectedProduct.idea} · <span className="mono">₹{selectedProduct.targetPrice}</span> ·{" "}
                    {selectedProduct.hasElectronics ? "Kiran active (PCB/KiCad)" : "Kiran standby ₹0"}
                  </div>
                </div>
              </div>
              <button className="nrm-btn nrm-btn-sm" onClick={() => setQrOpen(true)}>
                <QrCode size={14} /> Phone QR Upload
              </button>
            </div>

            <div className="nrm-stepper">
              {selectedProduct.stages.map((s) => (
                <div key={s.id} className={`nrm-step ${s.status === "in_review" ? "active" : ""}`}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span className="mono" style={{ fontSize: 11, color: "var(--muted)" }}>0{s.order}</span>
                    <span className={`nrm-dot ${s.status === "approved" ? "success" : s.status === "in_review" ? "warning" : "idle"}`} />
                  </div>
                  <div style={{ fontWeight: 500, fontSize: 13 }}>{s.label}</div>
                  <div style={{ fontSize: 11.5, color: "var(--muted)" }}>{s.status.replace("_", " ")}</div>
                </div>
              ))}
            </div>

            <div className="nrm-tabs">
              {([
                ["overview", "Overview & Gate"],
                ["diff", "Visual Round Diff"],
                ["dossier", "Inline Dossier"],
                ["constraints", "Founder Constraints"],
              ] as const).map(([id, label]) => (
                <button key={id} className={`nrm-tab ${stageTab === id ? "active" : ""}`} onClick={() => setStageTab(id)}>
                  {label}
                </button>
              ))}
            </div>

            {stageTab === "overview" ? (
              <div className="nrm-panel" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong>Stage Review Gate — Round 2</strong>
                  <span className="nrm-pill warning">Awaiting your review</span>
                </div>
                <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: 13.5 }}>{selectedProduct.latestRoundSummary}</p>
                <div style={{ display: "flex", gap: 8, paddingTop: 4 }}>
                  <button className="nrm-btn nrm-btn-primary">Approve → Next Stage</button>
                  <button className="nrm-btn">Request More</button>
                  <button className="nrm-btn nrm-btn-ghost">Send Back…</button>
                </div>
              </div>
            ) : null}

            {stageTab === "diff" ? (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                <div className="nrm-panel" style={{ background: "var(--danger-bg)", borderColor: "transparent" }}>
                  <div className="nrm-kicker" style={{ marginBottom: 6 }}>Previous Round</div>
                  <div style={{ fontSize: 13 }}>{selectedProduct.previousRoundSummary || "Initial round."}</div>
                </div>
                <div className="nrm-panel" style={{ background: "var(--success-bg)", borderColor: "transparent" }}>
                  <div className="nrm-kicker" style={{ marginBottom: 6 }}>Current Round</div>
                  <div style={{ fontSize: 13 }}>{selectedProduct.latestRoundSummary}</div>
                </div>
              </div>
            ) : null}

            {stageTab === "dossier" ? (
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                  <strong>Product Dossier (Single Source of Truth)</strong>
                  {selectedProduct.dossierEditedByOwner ? <span className="nrm-pill working">Edited by owner</span> : null}
                </div>
                <textarea
                  className="nrm-input mono"
                  rows={10}
                  value={selectedProduct.dossierMarkdown}
                  onChange={(e) => props.onEditDossier(selectedProduct.id, e.target.value)}
                />
              </div>
            ) : null}

            {stageTab === "constraints" ? (
              <div>
                {props.state.constraints
                  .filter((c) => c.productId === selectedProduct.id)
                  .map((c) => (
                    <div key={c.id} className="nrm-row">
                      <div>
                        <div className="mono" style={{ fontSize: 13 }}>{c.scope}:{c.targetKey} = {JSON.stringify(c.lockedValue)}</div>
                        <div style={{ fontSize: 12, color: "var(--muted)" }}>{c.note}</div>
                      </div>
                      <button className="nrm-btn nrm-btn-sm" onClick={() => props.onToggleConstraint(c.id)}>
                        {c.locked ? <><Lock size={12} /> Locked</> : <><Unlock size={12} /> Unlocked</>}
                      </button>
                    </div>
                  ))}
              </div>
            ) : null}
          </div>
        )}
      </section>

      {newOpen ? (
        <div className="nrm-modal-backdrop" onClick={() => setNewOpen(false)}>
          <div className="nrm-modal" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginTop: 0, fontSize: 17 }}>New Physical Product</h2>
            <div style={{ display: "grid", gap: 10 }}>
              <input className="nrm-input" placeholder="Product name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <textarea className="nrm-input" rows={3} placeholder="One-line product idea" value={form.idea} onChange={(e) => setForm({ ...form, idea: e.target.value })} />
              <input className="nrm-input" placeholder="Target customer" value={form.targetCustomer} onChange={(e) => setForm({ ...form, targetCustomer: e.target.value })} />
              <input className="nrm-input mono" type="number" placeholder="Target price (INR)" value={form.targetPrice} onChange={(e) => setForm({ ...form, targetPrice: e.target.value })} />
              <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13 }}>
                <input type="checkbox" checked={form.hasElectronics} onChange={(e) => setForm({ ...form, hasElectronics: e.target.checked })} />
                Contains electronics / PCB (activates Kiran)
              </label>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 6 }}>
                <button className="nrm-btn" onClick={() => setNewOpen(false)}>Cancel</button>
                <button className="nrm-btn nrm-btn-primary" onClick={submitNewProduct}>Create Product</button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {qrOpen ? (
        <div className="nrm-modal-backdrop" onClick={() => setQrOpen(false)}>
          <div className="nrm-modal" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginTop: 0, fontSize: 17 }}>Local Wi-Fi QR Photo Upload</h2>
            <p style={{ color: "var(--muted)", fontSize: 13 }}>
              Scan from your phone on the same Wi-Fi to snap prototype or supplier sample photos straight into the active round.
            </p>
            <div className="nrm-panel mono" style={{ textAlign: "center", padding: 20, marginBottom: 14, fontSize: 12.5 }}>
              http://192.168.1.x:47821/upload/one-time-token
            </div>
            <button className="nrm-btn nrm-btn-primary" onClick={() => setQrOpen(false)}>Done</button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
