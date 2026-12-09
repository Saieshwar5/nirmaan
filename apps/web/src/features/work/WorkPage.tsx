import type { AutonomyPreset } from "@nirmaan/shared";
import { AlertTriangle, Check, Lock, Play, Plus, QrCode, Send, Sparkles, Unlock } from "lucide-react";
import { useState } from "react";
import { presetLabel, type StudioState, type UiDecisionCard, type UiProduct } from "../../api/client.js";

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

  const handleDirectiveSubmit = () => {
    if (!directive.trim()) return;
    props.onIssueDirective(directive.trim());
    setDirective("");
  };

  const handleCreateSubmit = () => {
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
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <strong style={{ fontSize: 15 }}>Work</strong>
          <button className="nrm-btn" style={{ padding: "4px 8px" }} onClick={() => setNewOpen(true)}>
            <Plus size={14} style={{ verticalAlign: "middle" }} /> New
          </button>
        </div>

        <button
          className="nrm-row"
          style={{
            width: "100%",
            border: "none",
            borderRadius: 8,
            background: !selectedProduct ? "var(--selection)" : "transparent",
            cursor: "pointer",
            marginBottom: 8,
            fontWeight: !selectedProduct ? 600 : 400,
          }}
          onClick={() => props.onSelectProduct(null)}
        >
          <span>Company Pulse (CEO)</span>
          <span className="nrm-pill warning">{pendingCards.length}</span>
        </button>

        <div style={{ fontSize: 11, color: "var(--muted)", textTransform: "uppercase", margin: "12px 6px 6px" }}>
          Products ({props.state.products.length})
        </div>
        {props.state.products.map((p) => (
          <button
            key={p.id}
            className="nrm-row"
            style={{
              width: "100%",
              border: "none",
              borderRadius: 8,
              background: selectedProduct?.id === p.id ? "var(--selection)" : "transparent",
              cursor: "pointer",
              textAlign: "left",
            }}
            onClick={() => props.onSelectProduct(p.id)}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
              <span className={`nrm-dot ${p.status === "pitch" ? "warning" : "working"}`} />
              <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</div>
            </div>
            <span className="mono" style={{ fontSize: 12, color: "var(--muted)" }}>
              ₹{p.targetPrice}
            </span>
          </button>
        ))}

        <div style={{ marginTop: 18, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
          <button className="nrm-btn" style={{ width: "100%" }} onClick={() => setShowLibrary((v) => !v)}>
            {showLibrary ? "Hide Studio Library" : "Cloud Studio Library"}
          </button>
        </div>
      </aside>

      <section className="nrm-main">
        {!selectedProduct ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
              <div>
                <h1 style={{ margin: 0, fontSize: 20 }}>Company Pulse — CEO Cockpit</h1>
                <span style={{ color: "var(--muted)", fontSize: 13 }}>
                  90% proactive execution across 12 agents · 10% founder judgment · Step in anytime
                </span>
              </div>
              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                {(["cautious_70", "balanced_90", "high_auto_95"] as AutonomyPreset[]).map((preset) => (
                  <button
                    key={preset}
                    className={`nrm-btn ${props.state.charter.autonomyPreset === preset ? "nrm-btn-primary" : ""}`}
                    onClick={() => props.onSetPreset(preset)}
                  >
                    {presetLabel(preset)}
                  </button>
                ))}
              </div>
            </div>

            {/* Director's Directive bar */}
            <div className="nrm-panel" style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <Sparkles size={16} color="var(--muted)" />
              <input
                className="nrm-input"
                placeholder="Director's Directive: e.g. Focus on sub-₹500 kitchen organizers with 45%+ margin this month..."
                value={directive}
                onChange={(e) => setDirective(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleDirectiveSubmit()}
              />
              <button className="nrm-btn nrm-btn-primary" onClick={handleDirectiveSubmit}>
                <Send size={14} style={{ verticalAlign: "middle", marginRight: 5 }} /> Direct
              </button>
            </div>

            {/* 10% Waiting Queue: 10-Second Decision Cards & Stalled Jump-In Cards */}
            <div>
              <h2 style={{ fontSize: 15, margin: "0 0 10px" }}>
                Waiting for Your 10% Judgment ({pendingCards.length})
              </h2>
              <div style={{ display: "grid", gap: 10 }}>
                {pendingCards.map((card) => (
                  <div
                    key={card.id}
                    className="nrm-panel"
                    style={{
                      borderColor: card.category === "stalled" ? "var(--danger)" : "var(--border-panel)",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        {card.category === "stalled" ? <AlertTriangle size={16} color="var(--danger)" /> : null}
                        <strong>{card.title}</strong>
                      </div>
                      <span className={`nrm-pill ${card.category === "stalled" ? "danger" : "warning"}`}>
                        {card.category.replace("_", " ")}
                      </span>
                    </div>
                    <p style={{ margin: "6px 0", color: "var(--muted)", fontSize: 13 }}>
                      <strong>Why:</strong> {card.why} · <strong>Impact:</strong> {card.impact}
                    </p>
                    {card.attemptedFixes?.length ? (
                      <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 8 }}>
                        Already tried: {card.attemptedFixes.join(" · ")}
                      </div>
                    ) : null}
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      {card.jumpIn ? (
                        <button className="nrm-btn nrm-btn-primary" onClick={() => props.onJumpIn(card)}>
                          Jump In Here
                        </button>
                      ) : null}
                      {card.category === "physical" ? (
                        <button className="nrm-btn" onClick={() => setQrOpen(true)}>
                          <QrCode size={14} style={{ verticalAlign: "middle", marginRight: 5 }} /> Snap via Wi-Fi QR
                        </button>
                      ) : null}
                      <button className="nrm-btn" onClick={() => props.onDecideCard(card, "approved")}>
                        <Check size={14} style={{ verticalAlign: "middle", marginRight: 4 }} /> Approve
                      </button>
                      <button className="nrm-btn nrm-btn-danger" onClick={() => props.onDecideCard(card, "rejected")}>
                        Dismiss / Reject
                      </button>
                    </div>
                  </div>
                ))}
                {pendingCards.length === 0 ? (
                  <div className="nrm-panel" style={{ color: "var(--muted)" }}>
                    All caught up — zero items waiting on you.
                  </div>
                ) : null}
              </div>
            </div>

            {/* All-Products Studio Portfolio Matrix */}
            <div className="nrm-panel">
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
                <strong>All-Products Studio Portfolio Matrix</strong>
                <span className="mono" style={{ fontSize: 12, color: "var(--muted)" }}>
                  Daily compute: ₹{props.state.dailyComputeSpendInr} / ₹{props.state.charter.dailyComputeCapInr}
                </span>
              </div>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ textAlign: "left", borderBottom: "1px solid var(--border)", color: "var(--muted)" }}>
                    <th style={{ padding: "6px 8px" }}>Product</th>
                    <th style={{ padding: "6px 8px" }}>Price</th>
                    <th style={{ padding: "6px 8px" }}>Research</th>
                    <th style={{ padding: "6px 8px" }}>Design</th>
                    <th style={{ padding: "6px 8px" }}>Procure</th>
                    <th style={{ padding: "6px 8px" }}>Finance</th>
                    <th style={{ padding: "6px 8px" }}>Mktg</th>
                    <th style={{ padding: "6px 8px" }}>Launch</th>
                  </tr>
                </thead>
                <tbody>
                  {props.state.products.map((p) => (
                    <tr
                      key={p.id}
                      style={{ borderBottom: "1px solid var(--border)", cursor: "pointer" }}
                      onClick={() => props.onSelectProduct(p.id)}
                    >
                      <td style={{ padding: "9px 8px", fontWeight: 500 }}>
                        {p.name} {p.status === "pitch" ? <span className="nrm-pill warning">Pitch</span> : null}
                      </td>
                      <td className="mono" style={{ padding: "9px 8px" }}>₹{p.targetPrice}</td>
                      {p.stages.map((s) => (
                        <td key={s.id} style={{ padding: "9px 8px" }}>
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

            {/* Dual-Mode Schedule Controls (ON/OFF + Manual Run Now) */}
            <div className="nrm-panel">
              <strong style={{ display: "block", marginBottom: 8 }}>24/7 Proactive Schedules (Dual-Mode Control)</strong>
              {props.state.schedules.map((sch) => (
                <div key={sch.id} className="nrm-row">
                  <div>
                    <div style={{ fontWeight: 500 }}>{sch.label}</div>
                    <div className="mono" style={{ fontSize: 12, color: "var(--muted)" }}>
                      agent: {sch.agentId} · cron: {sch.cronExpr}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button className="nrm-btn" onClick={() => props.onToggleSchedule(sch.id)}>
                      {sch.enabled ? "ON" : "OFF"}
                    </button>
                    <button className="nrm-btn" onClick={() => props.onRunScheduleNow(sch.id)}>
                      <Play size={13} style={{ verticalAlign: "middle", marginRight: 4 }} /> Run Now
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {showLibrary ? (
              <div className="nrm-panel">
                <strong style={{ display: "block", marginBottom: 8 }}>Cloud WM Studio Library (Shared Across All Products)</strong>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <div>
                    <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 6 }}>Shared Vendors</div>
                    {props.state.vendors.map((v) => (
                      <div key={v.id} className="nrm-row">
                        <span>{v.name} ({v.city})</span>
                        <span className="mono">MOQ {v.moq} · ★{v.rating}</span>
                      </div>
                    ))}
                  </div>
                  <div>
                    <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 6 }}>Shared India Material & Cost DB</div>
                    {props.state.materials.map((m) => (
                      <div key={m.id} className="nrm-row">
                        <span>{m.name} (HSN {m.hsnCode})</span>
                        <span className="mono">₹{m.unitCostInr}/{m.unit} · {m.gstPct}% GST</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <h1 style={{ margin: 0, fontSize: 20 }}>{selectedProduct.name}</h1>
                <div style={{ color: "var(--muted)", fontSize: 13 }}>
                  {selectedProduct.idea} · Target <span className="mono">₹{selectedProduct.targetPrice}</span> ·{" "}
                  {selectedProduct.hasElectronics ? "Electronics enabled (Kiran active)" : "Non-electronic (Kiran standby ₹0)"}
                </div>
              </div>
              <button className="nrm-btn" onClick={() => setQrOpen(true)}>
                <QrCode size={14} style={{ verticalAlign: "middle", marginRight: 5 }} /> Phone QR Upload
              </button>
            </div>

            {/* Stage pipeline */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 8 }}>
              {selectedProduct.stages.map((s) => (
                <div key={s.id} className="nrm-panel" style={{ padding: 10 }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{s.label}</div>
                  <div style={{ marginTop: 4 }}>
                    <span className={`nrm-pill ${s.status === "approved" ? "success" : s.status === "in_review" ? "warning" : ""}`}>
                      {s.status.replace("_", " ")}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="nrm-tabs">
              {(["overview", "diff", "dossier", "constraints"] as const).map((t) => (
                <button key={t} className={`nrm-tab ${stageTab === t ? "active" : ""}`} onClick={() => setStageTab(t)}>
                  {t === "overview" ? "Overview & Gate" : t === "diff" ? "Visual Round Diff" : t === "dossier" ? "Inline Dossier" : "Founder Constraints"}
                </button>
              ))}
            </div>

            {stageTab === "overview" ? (
              <div className="nrm-panel">
                <strong>Latest Round Summary</strong>
                <p style={{ color: "var(--muted)" }}>{selectedProduct.latestRoundSummary}</p>
                <div style={{ display: "flex", gap: 8 }}>
                  <button className="nrm-btn nrm-btn-primary">Approve → Next Stage</button>
                  <button className="nrm-btn">Request More</button>
                  <button className="nrm-btn">Send Back…</button>
                </div>
              </div>
            ) : null}

            {stageTab === "diff" ? (
              <div className="nrm-panel" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div style={{ padding: 12, borderRadius: 8, background: "var(--danger-bg)" }}>
                  <div style={{ fontWeight: 600, marginBottom: 6 }}>Previous Round</div>
                  <div style={{ fontSize: 13 }}>{selectedProduct.previousRoundSummary || "Initial round — no prior diff."}</div>
                </div>
                <div style={{ padding: 12, borderRadius: 8, background: "var(--success-bg)" }}>
                  <div style={{ fontWeight: 600, marginBottom: 6 }}>Current Round (Added / Improved)</div>
                  <div style={{ fontSize: 13 }}>{selectedProduct.latestRoundSummary}</div>
                </div>
              </div>
            ) : null}

            {stageTab === "dossier" ? (
              <div className="nrm-panel">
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
              <div className="nrm-panel">
                <strong style={{ display: "block", marginBottom: 8 }}>Locked Founder Constraints (Agents Must Preserve)</strong>
                {props.state.constraints
                  .filter((c) => c.productId === selectedProduct.id)
                  .map((c) => (
                    <div key={c.id} className="nrm-row">
                      <div>
                        <span className="mono">{c.scope}:{c.targetKey} = {JSON.stringify(c.lockedValue)}</span>
                        <div style={{ fontSize: 12, color: "var(--muted)" }}>{c.note}</div>
                      </div>
                      <button className="nrm-btn" onClick={() => props.onToggleConstraint(c.id)}>
                        {c.locked ? <><Lock size={13} /> Locked</> : <><Unlock size={13} /> Unlocked</>}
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
              <input className="nrm-input" placeholder="Product name (e.g. Steel Spice Rack)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <textarea className="nrm-input" rows={3} placeholder="One-line product idea" value={form.idea} onChange={(e) => setForm({ ...form, idea: e.target.value })} />
              <input className="nrm-input" placeholder="Target customer" value={form.targetCustomer} onChange={(e) => setForm({ ...form, targetCustomer: e.target.value })} />
              <input className="nrm-input mono" type="number" placeholder="Target price (INR)" value={form.targetPrice} onChange={(e) => setForm({ ...form, targetPrice: e.target.value })} />
              <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13 }}>
                <input type="checkbox" checked={form.hasElectronics} onChange={(e) => setForm({ ...form, hasElectronics: e.target.checked })} />
                Contains electronics / PCB (activates Kiran — Electronics & KiCad)
              </label>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 6 }}>
                <button className="nrm-btn" onClick={() => setNewOpen(false)}>Cancel</button>
                <button className="nrm-btn nrm-btn-primary" onClick={handleCreateSubmit}>Create Product</button>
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
              Scan from your phone on the same Wi-Fi to snap prototype or supplier sample photos directly into the active round (no mobile app needed).
            </p>
            <div className="nrm-panel mono" style={{ textAlign: "center", padding: 24, marginBottom: 12 }}>
              http://192.168.1.x:47821/upload/one-time-token
            </div>
            <button className="nrm-btn nrm-btn-primary" onClick={() => setQrOpen(false)}>Done</button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
