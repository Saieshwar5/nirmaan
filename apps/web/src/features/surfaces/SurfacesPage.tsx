import { ExternalLink, Eye, Lock, Unlock } from "lucide-react";
import { useState } from "react";
import cooktopRenderUrl from "../../assets/cooktop-render.jpg";

export type SurfaceTab = "cad_studio" | "drawing" | "board" | "imaging_studio";

interface SurfacesPageProps {
  activeSurface: SurfaceTab;
  onSelectSurface: (s: SurfaceTab) => void;
}

export function SurfacesPage(props: SurfacesPageProps) {
  const [params, setParams] = useState([
    { name: "lengthMm", label: "Length", min: 140, max: 300, value: 220, unit: "mm", locked: false },
    { name: "widthMm", label: "Width", min: 140, max: 300, value: 200, unit: "mm", locked: false },
    { name: "heightMm", label: "Height", min: 28, max: 96, value: 48, unit: "mm", locked: false },
    { name: "wallMm", label: "Wall Thickness", min: 0.8, max: 4.4, value: 2.4, unit: "mm", locked: true },
  ]);
  const [ghostDiff, setGhostDiff] = useState(true);
  const [steppedIn, setSteppedIn] = useState(false);

  const [marketPreview, setMarketPreview] = useState<"amazon_in" | "flipkart" | "instagram_4x5" | "aplus">("amazon_in");
  const [imgHeadline, setImgHeadline] = useState("1800W Quiet Studio Induction");
  const [imgBadge, setImgBadge] = useState("BIS IS 302 Certified · 1 Yr Warranty");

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
  const massG = Math.round(((L * W * H - (L - wall * 2) * (W - wall * 2) * (H - wall)) / 1000) * 1.24);
  const neelPass = wall >= 1.2;

  // Isometric projection coordinates for clean 3D extruded preview
  const sx = L * 0.48;
  const sy = W * 0.27;
  const sh = H * 0.85;
  const cx = 240;
  const cy = 148;
  const topPts = `${cx},${cy - sy} ${cx + sx},${cy} ${cx},${cy + sy} ${cx - sx},${cy}`;
  const leftPts = `${cx - sx},${cy} ${cx},${cy + sy} ${cx},${cy + sy + sh} ${cx - sx},${cy + sh}`;
  const rightPts = `${cx + sx},${cy} ${cx},${cy + sy} ${cx},${cy + sy + sh} ${cx + sx},${cy + sh}`;

  return (
    <div className="nrm-page" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div className="nrm-tabs" style={{ marginBottom: 0 }}>
          {([
            ["cad_studio", "CAD Studio"],
            ["imaging_studio", "Imaging Studio"],
            ["drawing", "Drawing & Print Pack"],
            ["board", "Board"],
          ] as const).map(([id, label]) => (
            <button key={id} className={`nrm-tab ${props.activeSurface === id ? "active" : ""}`} onClick={() => props.onSelectSurface(id)}>
              {label}
            </button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {steppedIn ? (
            <button className="nrm-btn nrm-btn-sm nrm-btn-primary" onClick={() => setSteppedIn(false)}>
              Hand Back (Preserve Locks)
            </button>
          ) : (
            <button className="nrm-btn nrm-btn-sm" onClick={() => setSteppedIn(true)}>
              Step In to Co-Edit
            </button>
          )}
        </div>
      </div>

      {props.activeSurface === "cad_studio" ? (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 310px", gap: 18, flex: 1 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {/* Precision Dark Engineering Viewport */}
            <div style={{ borderRadius: 14, overflow: "hidden", background: "radial-gradient(circle at 50% 35%, #242934 0%, #14171d 100%)", border: "1px solid var(--border-panel)", position: "relative" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", borderBottom: "1px solid rgb(255 255 255 / 8%)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ color: "#f1f3f7", fontWeight: 500, fontSize: 13 }}>body_enclosure.py · Rev 4</span>
                  <span className={`nrm-pill ${neelPass ? "success" : "danger"}`}>
                    Neel: {neelPass ? "PASS" : "FAIL (wall < 1.2 mm)"}
                  </span>
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <button
                    className="nrm-btn nrm-btn-sm"
                    style={{ background: "rgb(255 255 255 / 8%)", color: "#e5e7eb", borderColor: "rgb(255 255 255 / 14%)" }}
                    onClick={() => setGhostDiff((v) => !v)}
                  >
                    {ghostDiff ? "Hide Rev-3 Ghost" : "Show Rev-3 Ghost"}
                  </button>
                  <button
                    className="nrm-btn nrm-btn-sm"
                    style={{ background: "rgb(255 255 255 / 8%)", color: "#e5e7eb", borderColor: "rgb(255 255 255 / 14%)" }}
                  >
                    <ExternalLink size={12} /> FreeCAD / KiCad
                  </button>
                </div>
              </div>

              <svg viewBox="0 0 480 280" style={{ width: "100%", height: 290, display: "block" }}>
                {/* Subtle contact shadow */}
                <ellipse cx={cx} cy={cy + sy + sh + 10} rx={sx * 1.05} ry={sy * 0.55} fill="rgb(0 0 0 / 35%)" />
                {/* Optional Rev-3 Ghost Diff Wireframe */}
                {ghostDiff ? (
                  <polygon
                    points={`${cx},${cy - 62} ${cx + 116},${cy} ${cx},${cy + 62} ${cx - 116},${cy}`}
                    fill="none"
                    stroke="#60a5fa"
                    strokeDasharray="4 4"
                    strokeWidth="1.2"
                    opacity="0.7"
                  />
                ) : null}
                {/* Extruded 3D Isometric Enclosure */}
                <polygon points={leftPts} fill="#252b36" stroke="#525c6e" strokeWidth="1.2" />
                <polygon points={rightPts} fill="#1b2029" stroke="#525c6e" strokeWidth="1.2" />
                <polygon points={topPts} fill="#313948" stroke="#7d899e" strokeWidth="1.4" />
                {/* Induction ceramic cooking ring */}
                <ellipse cx={cx} cy={cy} rx={sx * 0.45} ry={sy * 0.45} fill="none" stroke="#9aa6bc" strokeWidth="1.2" opacity="0.75" />
                <ellipse cx={cx} cy={cy} rx={sx * 0.25} ry={sy * 0.25} fill="none" stroke="#9aa6bc" strokeWidth="1" opacity="0.45" />
                {/* Neel DFM Inspection Pin */}
                <circle cx={cx + sx * 0.65} cy={cy + sh * 0.4} r={6} fill={neelPass ? "#10b981" : "#ef4444"} stroke="#ffffff" strokeWidth="1.5" />
                {/* Axis Triad */}
                <g transform="translate(34, 240)" fontFamily="monospace" fontSize="9">
                  <line x1="0" y1="0" x2="24" y2="8" stroke="#ef4444" strokeWidth="1.5" />
                  <text x="27" y="11" fill="#fca5a5">X</text>
                  <line x1="0" y1="0" x2="-18" y2="10" stroke="#22c55e" strokeWidth="1.5" />
                  <text x="-27" y="13" fill="#86efac">Y</text>
                  <line x1="0" y1="0" x2="0" y2="-24" stroke="#3b82f6" strokeWidth="1.5" />
                  <text x="-3" y="-28" fill="#93c5fd">Z</text>
                </g>
              </svg>

              <div className="mono" style={{ display: "flex", justifyContent: "space-between", padding: "10px 16px", background: "rgb(0 0 0 / 28%)", color: "#b6bfce", fontSize: 11.5 }}>
                <span>BBox {L} × {W} × {H} mm</span>
                <span>Wall {wall.toFixed(1)} mm</span>
                <span>Est. Mass {massG} g (ABS)</span>
                <span>STEP · STL · 3MF</span>
              </div>
            </div>

            <pre className="mono" style={{ margin: 0, padding: 14, borderRadius: 10, background: "var(--soft)", border: "1px solid var(--border)", fontSize: 12, overflowX: "auto", lineHeight: 1.55 }}>
{`# build123d parametric script (Vishwa · edits lock as Founder Constraints)
PARAMS = {"lengthMm": ${L}, "widthMm": ${W}, "heightMm": ${H}, "wallMm": ${wall.toFixed(1)}}
with BuildPart() as body:
    Box(PARAMS["lengthMm"], PARAMS["widthMm"], PARAMS["heightMm"])
    fillet(body.edges(), radius=6.0)
    offset(amount=-PARAMS["wallMm"], openings=body.faces().sort_by(Axis.Z)[-1])
RESULT = body.part`}
            </pre>
          </div>

          {/* Right Parameter Sliders Panel */}
          <div className="nrm-panel" style={{ display: "flex", flexDirection: "column", gap: 16, alignSelf: "start" }}>
            <div>
              <div className="nrm-kicker">Dynamic Parameters</div>
              <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>Adjusting a slider locks it as a Founder Constraint.</div>
            </div>
            {params.map((p) => (
              <div key={p.name}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12.5, marginBottom: 6 }}>
                  <span style={{ fontWeight: 500 }}>{p.label}</span>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span className="mono">{p.value} {p.unit}</span>
                    <button
                      style={{ border: "none", background: "transparent", cursor: "pointer", padding: 2, color: p.locked ? "var(--text)" : "var(--muted)" }}
                      title={p.locked ? "Locked Founder Constraint" : "Unlocked"}
                      onClick={() => toggleLock(p.name)}
                    >
                      {p.locked ? <Lock size={12} /> : <Unlock size={12} />}
                    </button>
                  </div>
                </div>
                <input
                  type="range"
                  min={p.min}
                  max={p.max}
                  step={p.name === "wallMm" ? 0.2 : 2}
                  value={p.value}
                  onChange={(e) => updateParam(p.name, Number(e.target.value))}
                  style={{ width: "100%", accentColor: "var(--accent)" }}
                />
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {props.activeSurface === "imaging_studio" ? (
        <div style={{ display: "grid", gridTemplateColumns: "220px 1fr 290px", gap: 16 }}>
          {/* Layers */}
          <div className="nrm-panel" style={{ alignSelf: "start" }}>
            <div className="nrm-kicker" style={{ marginBottom: 8 }}>Scene Layers</div>
            {[
              { name: "Studio Seamless BG", locked: true },
              { name: "Blender Product Render", locked: true },
              { name: "Feature Headline", locked: false },
              { name: "BIS Certification Pill", locked: false },
            ].map((l) => (
              <div key={l.name} className="nrm-row" style={{ fontSize: 12.5 }}>
                <span style={{ display: "flex", alignItems: "center", gap: 6 }}><Eye size={13} color="var(--muted)" /> {l.name}</span>
                {l.locked ? <Lock size={12} color="var(--muted)" /> : null}
              </div>
            ))}
          </div>

          {/* Real Studio Product Render Inside Live Marketplace Preview */}
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div className="nrm-segmented" style={{ alignSelf: "flex-start" }}>
              {([
                ["amazon_in", "Amazon.in Main"],
                ["flipkart", "Flipkart Card"],
                ["instagram_4x5", "Instagram 4:5"],
                ["aplus", "A+ Banner"],
              ] as const).map(([id, label]) => (
                <button key={id} className={`nrm-seg-btn ${marketPreview === id ? "active" : ""}`} onClick={() => setMarketPreview(id)}>
                  {label}
                </button>
              ))}
            </div>

            <div
              style={{
                borderRadius: 14, padding: 28, background: "var(--soft)", border: "1px solid var(--border)",
                display: "grid", placeItems: "center",
              }}
            >
              <div
                style={{
                  width: marketPreview === "aplus" ? "100%" : 340,
                  background: "#ffffff",
                  color: "#181a1f",
                  borderRadius: 12,
                  padding: 22,
                  boxShadow: "0 4px 20px rgb(16 24 40 / 8%)",
                  display: "flex",
                  flexDirection: marketPreview === "aplus" ? "row" : "column",
                  alignItems: "center",
                  gap: 14,
                }}
              >
                <img
                  src={cooktopRenderUrl}
                  alt="Compact Induction Cooktop studio render"
                  style={{ width: marketPreview === "aplus" ? 210 : 230, height: marketPreview === "aplus" ? 210 : 230, objectFit: "contain" }}
                />
                <div style={{ textAlign: marketPreview === "aplus" ? "left" : "center", display: "flex", flexDirection: "column", gap: 6 }}>
                  <span style={{ alignSelf: marketPreview === "aplus" ? "flex-start" : "center", fontSize: 11, fontWeight: 600, padding: "3px 9px", borderRadius: 99, background: "#f2f3f5", color: "#424752" }}>
                    {imgBadge}
                  </span>
                  <strong style={{ fontSize: 17, letterSpacing: "-0.02em" }}>{imgHeadline}</strong>
                  <div className="mono" style={{ fontSize: 14, color: "#18794e", fontWeight: 600 }}>₹2,499 · 4.6 ★</div>
                </div>
              </div>
            </div>
          </div>

          {/* Code & Scene Graph Drawer */}
          <div className="nrm-panel" style={{ display: "flex", flexDirection: "column", gap: 12, alignSelf: "start" }}>
            <div className="nrm-kicker">Co-Edit Scene Graph</div>
            <div>
              <label className="nrm-kicker" style={{ display: "block", marginBottom: 4 }}>Headline</label>
              <input className="nrm-input" value={imgHeadline} onChange={(e) => setImgHeadline(e.target.value)} />
            </div>
            <div>
              <label className="nrm-kicker" style={{ display: "block", marginBottom: 4 }}>Compliance Pill</label>
              <input className="nrm-input" value={imgBadge} onChange={(e) => setImgBadge(e.target.value)} />
            </div>
            <pre className="mono" style={{ margin: 0, fontSize: 11, background: "var(--soft)", padding: 10, borderRadius: 8, overflowX: "auto", border: "1px solid var(--border)" }}>
{JSON.stringify({ preset: marketPreview, render: "cooktop-render.jpg", headline: imgHeadline, badge: imgBadge, compositor: "sharp+svg" }, null, 2)}
            </pre>
          </div>
        </div>
      ) : null}

      {props.activeSurface === "drawing" ? (
        <div className="nrm-panel">
          <strong>Drawing, CAD Orthographic Overlay & Maya India Compliance Print Pack</strong>
          <p style={{ color: "var(--muted)", fontSize: 13 }}>
            Sketch dimensions over orthographic projections or preview Maya's parametric retail box SVG dieline and Legal Metrology MRP block (₹2,499, Country of Origin: India).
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
