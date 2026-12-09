import { ExternalLink, Lock, Unlock } from "lucide-react";
import { useState } from "react";

export type SurfaceTab = "cad_studio" | "drawing" | "board" | "imaging_studio";

interface SurfacesPageProps {
  activeSurface: SurfaceTab;
  onSelectSurface: (s: SurfaceTab) => void;
}

export function SurfacesPage(props: SurfacesPageProps) {
  const [params, setParams] = useState([
    { name: "lengthMm", label: "Length", min: 80, max: 320, value: 210, unit: "mm", locked: false },
    { name: "widthMm", label: "Width", min: 80, max: 320, value: 195, unit: "mm", locked: false },
    { name: "heightMm", label: "Height", min: 25, max: 140, value: 58, unit: "mm", locked: false },
    { name: "wallMm", label: "Wall Thickness", min: 0.8, max: 5.0, value: 2.4, unit: "mm", locked: true },
  ]);
  const [ghostDiff, setGhostDiff] = useState(false);
  const [steppedIn, setSteppedIn] = useState(false);

  const [marketPreview, setMarketPreview] = useState<"amazon_in" | "flipkart" | "instagram_4x5" | "aplus">("amazon_in");
  const [imgHeadline, setImgHeadline] = useState("1800W Quiet Studio Induction");
  const [imgBadge, setImgBadge] = useState("BIS Certified · 1 Yr Warranty");

  const updateParam = (name: string, value: number) => {
    setParams((prev) => prev.map((p) => (p.name === name ? { ...p, value, locked: true } : p)));
    setSteppedIn(true);
  };
  const toggleLock = (name: string) => {
    setParams((prev) => prev.map((p) => (p.name === name ? { ...p, locked: !p.locked } : p)));
  };

  const L = params[0]!.value;
  const W = params[1]!.value;
  const H = params[2]!.value;
  const wall = params[3]!.value;

  return (
    <div className="nrm-page" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
        <div className="nrm-tabs" style={{ marginBottom: 0 }}>
          {([
            ["cad_studio", "CAD Studio"],
            ["drawing", "Drawing & Print Pack"],
            ["board", "Board"],
            ["imaging_studio", "Imaging Studio"],
          ] as const).map(([id, label]) => (
            <button key={id} className={`nrm-tab ${props.activeSurface === id ? "active" : ""}`} onClick={() => props.onSelectSurface(id)}>
              {label}
            </button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {steppedIn ? (
            <button className="nrm-btn nrm-btn-primary" onClick={() => setSteppedIn(false)}>
              Hand Back (Preserve Locked Constraints)
            </button>
          ) : (
            <button className="nrm-btn" onClick={() => setSteppedIn(true)}>
              Step In to Co-Edit
            </button>
          )}
        </div>
      </div>

      {props.activeSurface === "cad_studio" ? (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 330px", gap: 16, flex: 1 }}>
          <div className="nrm-panel" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <strong>Parametric 3D Viewport (build123d + KiCad STEP)</strong>
              <div style={{ display: "flex", gap: 6 }}>
                <button className="nrm-btn" onClick={() => setGhostDiff((v) => !v)}>
                  {ghostDiff ? "Hide Rev-3 Ghost Diff" : "Show Rev-3 Ghost Diff"}
                </button>
                <button className="nrm-btn">
                  <ExternalLink size={13} style={{ verticalAlign: "middle", marginRight: 4 }} /> Open in FreeCAD / KiCad
                </button>
              </div>
            </div>
            <svg viewBox="0 0 440 280" style={{ width: "100%", height: 280, background: "var(--soft)", borderRadius: 10 }}>
              {ghostDiff ? (
                <rect x={110} y={62} width={220} height={150} rx={12} fill="none" stroke="#9333ea" strokeDasharray="5 4" strokeWidth={2} />
              ) : null}
              <rect
                x={220 - L * 0.55}
                y={140 - H * 1.1}
                width={L * 1.1}
                height={H * 2.2}
                rx={10}
                fill="var(--surface)"
                stroke="var(--accent)"
                strokeWidth={Math.max(1.5, wall)}
              />
              <circle cx={220 + L * 0.35} cy={140 - H * 0.6} r={7} fill={wall < 1.2 ? "#dc2626" : "#26745c"} />
              <text x={16} y={24} fontSize={11} fill="var(--muted)" fontFamily="monospace">
                BBox: {L} × {W} × {H} mm · Wall: {wall.toFixed(1)} mm · Neel: {wall < 1.2 ? "FAIL (thin wall)" : "PASS"}
              </text>
            </svg>
            <pre className="mono" style={{ margin: 0, padding: 10, borderRadius: 8, background: "var(--soft)", fontSize: 12, overflowX: "auto" }}>
{`# build123d parametric script (Vishwa · edits auto-lock as Founder Constraints)
PARAMS = {"lengthMm": ${L}, "widthMm": ${W}, "heightMm": ${H}, "wallMm": ${wall}}
with BuildPart() as body:
    Box(PARAMS["lengthMm"], PARAMS["widthMm"], PARAMS["heightMm"])
    offset(amount=-PARAMS["wallMm"], openings=body.faces().sort_by(Axis.Z)[-1])
RESULT = body.part`}
            </pre>
          </div>

          <div className="nrm-panel" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <strong>Dynamic Parameters & Constraints</strong>
            {params.map((p) => (
              <div key={p.name}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
                  <span>{p.label}</span>
                  <span className="mono">
                    {p.value} {p.unit}{" "}
                    <button
                      style={{ border: "none", background: "transparent", cursor: "pointer" }}
                      title={p.locked ? "Locked Founder Constraint" : "Unlocked"}
                      onClick={() => toggleLock(p.name)}
                    >
                      {p.locked ? <Lock size={12} /> : <Unlock size={12} color="var(--muted)" />}
                    </button>
                  </span>
                </div>
                <input
                  type="range"
                  min={p.min}
                  max={p.max}
                  step={p.name === "wallMm" ? 0.2 : 1}
                  value={p.value}
                  onChange={(e) => updateParam(p.name, Number(e.target.value))}
                  style={{ width: "100%" }}
                />
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {props.activeSurface === "imaging_studio" ? (
        <div style={{ display: "grid", gridTemplateColumns: "220px 1fr 280px", gap: 14 }}>
          <div className="nrm-panel">
            <strong style={{ display: "block", marginBottom: 8 }}>Layers (Shared Scene Graph)</strong>
            {["1. Pure White BG (#FFF)", "2. Blender Studio Render", "3. Feature Headline", "4. BIS Compliance Badge"].map((l) => (
              <div key={l} className="nrm-row" style={{ fontSize: 12 }}>{l}</div>
            ))}
          </div>
          <div className="nrm-panel" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {(["amazon_in", "flipkart", "instagram_4x5", "aplus"] as const).map((preset) => (
                <button key={preset} className={`nrm-btn ${marketPreview === preset ? "nrm-btn-primary" : ""}`} onClick={() => setMarketPreview(preset)}>
                  {preset}
                </button>
              ))}
            </div>
            <div
              style={{
                flex: 1,
                minHeight: 280,
                background: "#ffffff",
                color: "#22252a",
                border: "1px solid var(--border-panel)",
                borderRadius: 10,
                padding: 20,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span style={{ fontSize: 12, padding: "4px 10px", borderRadius: 99, background: "#eef0f2" }}>{imgBadge}</span>
              <div style={{ width: 140, height: 100, borderRadius: 12, border: "2px solid #22252a", display: "grid", placeItems: "center" }} className="mono">
                CAD / Blender Render
              </div>
              <strong style={{ fontSize: 18 }}>{imgHeadline}</strong>
            </div>
          </div>
          <div className="nrm-panel" style={{ display: "grid", gap: 10, alignContent: "start" }}>
            <strong>Code & AI Transform Drawer</strong>
            <input className="nrm-input" value={imgHeadline} onChange={(e) => setImgHeadline(e.target.value)} />
            <input className="nrm-input" value={imgBadge} onChange={(e) => setImgBadge(e.target.value)} />
            <pre className="mono" style={{ margin: 0, fontSize: 11, background: "var(--soft)", padding: 8, borderRadius: 8, overflowX: "auto" }}>
{JSON.stringify({ preset: marketPreview, headline: imgHeadline, badge: imgBadge, engine: "sharp+svg" }, null, 2)}
            </pre>
          </div>
        </div>
      ) : null}

      {props.activeSurface === "drawing" ? (
        <div className="nrm-panel">
          <strong>Drawing, CAD Orthographic Overlay & Maya India Compliance Print Pack</strong>
          <p style={{ color: "var(--muted)", fontSize: 13 }}>
            Sketch dimensions over orthographic projections or preview Maya's parametric retail box SVG dieline and Legal Metrology MRP block (₹{2499}, Country of Origin: India).
          </p>
        </div>
      ) : null}

      {props.activeSurface === "board" ? (
        <div className="nrm-panel">
          <strong>Visual Reference & Blender Render Pinboard</strong>
          <p style={{ color: "var(--muted)", fontSize: 13 }}>
            Shared across Research (Mira), Engineering (Vishwa/Maya), and Marketing (Kavya). Every pinned reference requires a source URL and licence note.
          </p>
        </div>
      ) : null}
    </div>
  );
}
