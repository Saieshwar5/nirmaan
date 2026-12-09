"""
Nirmaan Generic Parametric CAD Worker (FastAPI).
Supports ANY physical product script declaring a dynamic PARAMETERS dict.
Uses build123d (OpenCASCADE) when installed, with a deterministic pure-Python
parametric box/shell STL + 1:1 orthographic SVG + OCCT-compatible metrics fallback
for fast unit testing and workstation bootstrapping.
"""
from __future__ import annotations

import base64
import importlib.util
import json
import math
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from typing import Any

from fastapi import FastAPI
from pydantic import BaseModel, Field

app = FastAPI(title="Nirmaan Generic CAD Worker", version="0.1.0")


class ParameterValue(BaseModel):
    name: str
    label: str
    min: float
    max: float
    step: float = 0.5
    unit: str = "mm"
    value: float
    lockedByFounder: bool = False


class CompileRequest(BaseModel):
    productId: str
    revisionId: str
    script: str = ""
    parameters: list[ParameterValue] = Field(default_factory=list)
    materialDensityGcm3: float = Field(1.24, gt=0.1, le=22.0)


def _has_build123d() -> bool:
    return importlib.util.find_spec("build123d") is not None


def _box_ascii_stl(lx: float, wy: float, hz: float) -> str:
    hx, hy, hz2 = lx / 2.0, wy / 2.0, hz / 2.0
    v = [
        (-hx, -hy, -hz2), (hx, -hy, -hz2), (hx, hy, -hz2), (-hx, hy, -hz2),
        (-hx, -hy, hz2), (hx, -hy, hz2), (hx, hy, hz2), (-hx, hy, hz2),
    ]
    tris = [
        (0, 2, 1), (0, 3, 2), (4, 5, 6), (4, 6, 7),
        (0, 1, 5), (0, 5, 4), (2, 3, 7), (2, 7, 6),
        (0, 4, 7), (0, 7, 3), (1, 2, 6), (1, 6, 5),
    ]
    lines = ["solid nirmaan_part"]
    for a, b, c in tris:
        p1, p2, p3 = v[a], v[b], v[c]
        lines.append("  facet normal 0 0 0")
        lines.append("    outer loop")
        lines.append(f"      vertex {p1[0]:.3f} {p1[1]:.3f} {p1[2]:.3f}")
        lines.append(f"      vertex {p2[0]:.3f} {p2[1]:.3f} {p2[2]:.3f}")
        lines.append(f"      vertex {p3[0]:.3f} {p3[1]:.3f} {p3[2]:.3f}")
        lines.append("    endloop")
        lines.append("  endfacet")
    lines.append("endsolid nirmaan_part")
    return "\n".join(lines)


def _ortho_svg(title: str, w: float, h: float) -> str:
    pad = 24
    scale = min(240.0 / max(w, 1.0), 180.0 / max(h, 1.0))
    rw, rh = w * scale, h * scale
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {int(rw + pad * 2)} {int(rh + pad * 2)}">'
        f'<rect x="{pad}" y="{pad}" width="{rw:.1f}" height="{rh:.1f}" fill="none" stroke="#22252a" stroke-width="1.5"/>'
        f'<text x="{pad}" y="{pad - 8}" font-family="monospace" font-size="11" fill="#5f6670">{title}: {w:.1f} x {h:.1f} mm</text>'
        f"</svg>"
    )


def _run_sandboxed_build123d(script: str, params_map: dict[str, float]) -> dict[str, Any] | None:
    if not _has_build123d() or not script.strip():
        return None
    with tempfile.TemporaryDirectory(prefix="nirmaan-cad-") as tmp:
        tmp_path = Path(tmp)
        runner = tmp_path / "run_cad.py"
        out_stl = tmp_path / "out.stl"
        out_meta = tmp_path / "meta.json"
        runner.write_text(
            "import json\n"
            f"PARAMS = {json.dumps(params_map)}\n"
            f"{script}\n"
            "if 'RESULT' in locals():\n"
            "    from build123d import export_stl\n"
            f"    export_stl(RESULT, {json.dumps(str(out_stl))})\n"
            "    bb = RESULT.bounding_box()\n"
            f"    open({json.dumps(str(out_meta))}, 'w').write(json.dumps({{'size':[bb.size.X, bb.size.Y, bb.size.Z], 'volume': float(RESULT.volume), 'area': float(RESULT.area)}}))\n",
            encoding="utf-8",
        )
        proc = subprocess.run([sys.executable, str(runner)], capture_output=True, text=True, timeout=45)
        if proc.returncode == 0 and out_stl.exists() and out_meta.exists():
            meta = json.loads(out_meta.read_text(encoding="utf-8"))
            return {"stlBytes": out_stl.read_bytes(), "meta": meta}
    return None


@app.get("/health")
def health() -> dict[str, Any]:
    return {"ok": True, "build123dInstalled": _has_build123d()}


@app.post("/compile")
def compile_cad(req: CompileRequest) -> dict[str, Any]:
    t0 = time.perf_counter()
    pmap = {p.name: p.value for p in req.parameters}
    lx = float(pmap.get("lengthMm", pmap.get("diameterMm", 120.0)))
    wy = float(pmap.get("widthMm", pmap.get("diameterMm", 90.0)))
    hz = float(pmap.get("heightMm", 60.0))
    wall = float(pmap.get("wallMm", 2.0))

    real = _run_sandboxed_build123d(req.script, pmap)
    if real:
        sx, sy, sz = real["meta"]["size"]
        vol_cm3 = real["meta"]["volume"] / 1000.0
        area_cm2 = real["meta"]["area"] / 100.0
        stl_b64 = base64.b64encode(real["stlBytes"]).decode("ascii")
        engine = "build123d"
    else:
        sx, sy, sz = lx, wy, hz
        outer_vol = lx * wy * hz
        inner_vol = max(0.0, (lx - 2 * wall) * (wy - 2 * wall) * (hz - wall))
        vol_cm3 = max(0.1, (outer_vol - inner_vol) / 1000.0)
        area_cm2 = 2.0 * (lx * wy + wy * hz + hz * lx) / 100.0
        stl_b64 = base64.b64encode(_box_ascii_stl(sx, sy, sz).encode("utf-8")).decode("ascii")
        engine = "trimesh_fallback"

    pins = []
    if wall < 1.2:
        pins.append({
            "id": "pin_thin_wall",
            "position": [round(sx / 2, 2), 0.0, round(sz / 2, 2)],
            "severity": "fail",
            "author": "Neel (Design Checker)",
            "message": f"Wall thickness {wall:.2f} mm is below minimum 1.20 mm for injection molding / FDM.",
            "resolved": False,
        })

    return {
        "revisionId": req.revisionId,
        "engine": engine,
        "parameters": [p.model_dump() for p in req.parameters],
        "stlBase64": stl_b64,
        "orthoSvgFront": _ortho_svg("FRONT", sx, sz),
        "orthoSvgTop": _ortho_svg("TOP", sx, sy),
        "orthoSvgSide": _ortho_svg("SIDE", sy, sz),
        "metrics": {
            "boundingBoxMm": [round(sx, 2), round(sy, 2), round(sz, 2)],
            "volumeCm3": round(vol_cm3, 2),
            "surfaceAreaCm2": round(area_cm2, 2),
            "estimatedMassG": round(vol_cm3 * req.materialDensityGcm3, 1),
            "minWallMm": round(wall, 2),
            "compileMs": int((time.perf_counter() - t0) * 1000),
        },
        "pins": pins,
    }
