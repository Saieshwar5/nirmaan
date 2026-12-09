import { useState } from "react";
import type { StudioState, UiDecisionCard } from "../../api/client.js";

interface ActivityPageProps {
  state: StudioState;
  onDecideCard: (card: UiDecisionCard, decision: "approved" | "rejected") => void;
  onJumpIn: (card: UiDecisionCard) => void;
}

export function ActivityPage(props: ActivityPageProps) {
  const [tab, setTab] = useState<"needs_me" | "timeline" | "costs">("needs_me");
  const [tierFilter, setTierFilter] = useState<"all" | "p0_urgent" | "p1_digest" | "p2_silent">("all");

  const pending = props.state.decisionCards.filter((c) => c.status === "pending");
  const filteredActivity = props.state.activity.filter(
    (a) => tierFilter === "all" || a.tier === tierFilter,
  );
  const capPct = Math.min(
    100,
    Math.round((props.state.dailyComputeSpendInr / Math.max(1, props.state.charter.dailyComputeCapInr)) * 100),
  );

  return (
    <div className="nrm-page">
      <h1 style={{ margin: "0 0 12px", fontSize: 20 }}>Activity & Approvals</h1>
      <div className="nrm-tabs">
        <button className={`nrm-tab ${tab === "needs_me" ? "active" : ""}`} onClick={() => setTab("needs_me")}>
          Needs me ({pending.length})
        </button>
        <button className={`nrm-tab ${tab === "timeline" ? "active" : ""}`} onClick={() => setTab("timeline")}>
          Timeline (P0/P1/P2)
        </button>
        <button className={`nrm-tab ${tab === "costs" ? "active" : ""}`} onClick={() => setTab("costs")}>
          Costs & Compute Cap
        </button>
      </div>

      {tab === "needs_me" ? (
        <div style={{ display: "grid", gap: 12 }}>
          {pending.map((card) => (
            <div key={card.id} className="nrm-panel">
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <strong>{card.title}</strong>
                <span className={`nrm-pill ${card.category === "stalled" ? "danger" : "warning"}`}>
                  {card.category === "physical" ? "Your Hands (Physical)" : card.category}
                </span>
              </div>
              <p style={{ margin: "0 0 10px", fontSize: 13, color: "var(--muted)" }}>
                {card.why} · {card.impact}
              </p>
              <div style={{ display: "flex", gap: 8 }}>
                {card.jumpIn ? (
                  <button className="nrm-btn nrm-btn-primary" onClick={() => props.onJumpIn(card)}>
                    Jump In
                  </button>
                ) : null}
                <button className="nrm-btn" onClick={() => props.onDecideCard(card, "approved")}>Approve</button>
                <button className="nrm-btn nrm-btn-danger" onClick={() => props.onDecideCard(card, "rejected")}>Reject</button>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {tab === "timeline" ? (
        <div>
          <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
            {(["all", "p0_urgent", "p1_digest", "p2_silent"] as const).map((t) => (
              <button key={t} className={`nrm-btn ${tierFilter === t ? "nrm-btn-primary" : ""}`} onClick={() => setTierFilter(t)}>
                {t}
              </button>
            ))}
          </div>
          <div className="nrm-panel">
            {filteredActivity.map((a) => (
              <div key={a.id} className="nrm-row">
                <div>
                  <span className={`nrm-pill ${a.tier === "p0_urgent" ? "danger" : a.tier === "p1_digest" ? "warning" : ""}`} style={{ marginRight: 8 }}>
                    {a.tier}
                  </span>
                  <span>{a.summary}</span>
                </div>
                <span className="mono" style={{ fontSize: 12, color: "var(--muted)" }}>{a.agentId}</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {tab === "costs" ? (
        <div className="nrm-panel">
          <strong style={{ display: "block", marginBottom: 8 }}>Daily Compute Cap Guardrail (E2B + Search + APIs)</strong>
          <div className="mono" style={{ marginBottom: 8 }}>
            ₹{props.state.dailyComputeSpendInr} / ₹{props.state.charter.dailyComputeCapInr} ({capPct}%)
          </div>
          <div style={{ height: 10, borderRadius: 99, background: "var(--soft)", overflow: "hidden", marginBottom: 14 }}>
            <div style={{ width: `${capPct}%`, height: "100%", background: capPct > 85 ? "var(--danger)" : "var(--working)" }} />
          </div>
          <div style={{ fontSize: 13, color: "var(--muted)" }}>
            Monthly ceiling: <span className="mono">₹{props.state.charter.monthlyComputeCapInr}</span> · Auto-pauses background E2B dispatch & asks for top-up if exceeded.
          </div>
        </div>
      ) : null}
    </div>
  );
}
