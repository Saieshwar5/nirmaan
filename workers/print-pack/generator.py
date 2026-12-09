"""
Nirmaan India Compliance & Packaging Print-Pack Generator.
Generates parametric retail box SVG dielines directly from CAD bounding boxes
plus India Legal Metrology (Packaged Commodities) MRP block SVGs.
"""
from __future__ import annotations


def generate_box_dieline_svg(length_mm: float, width_mm: float, height_mm: float, margin_mm: float = 8.0) -> str:
    l = length_mm + margin_mm * 2
    w = width_mm + margin_mm * 2
    h = height_mm + margin_mm * 2
    total_w = 2 * (l + w) + 25
    total_h = h + 2 * w + 25
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {total_w:.1f} {total_h:.1f}">'
        f'<rect x="10" y="{w + 10:.1f}" width="{l:.1f}" height="{h:.1f}" fill="none" stroke="#111" stroke-width="1"/>'
        f'<rect x="{10 + l:.1f}" y="{w + 10:.1f}" width="{w:.1f}" height="{h:.1f}" fill="none" stroke="#111" stroke-width="1"/>'
        f'<rect x="{10 + l + w:.1f}" y="{w + 10:.1f}" width="{l:.1f}" height="{h:.1f}" fill="none" stroke="#111" stroke-width="1"/>'
        f'<rect x="{10 + 2 * l + w:.1f}" y="{w + 10:.1f}" width="{w:.1f}" height="{h:.1f}" fill="none" stroke="#111" stroke-width="1"/>'
        f'<rect x="10" y="10" width="{l:.1f}" height="{w:.1f}" fill="none" stroke="#2563eb" stroke-dasharray="4 3" stroke-width="1"/>'
        f'<rect x="10" y="{w + h + 10:.1f}" width="{l:.1f}" height="{w:.1f}" fill="none" stroke="#2563eb" stroke-dasharray="4 3" stroke-width="1"/>'
        f'<text x="14" y="{w + h / 2 + 10:.1f}" font-family="monospace" font-size="10">Box {l:.0f}x{w:.0f}x{h:.0f} mm (Volumetric wt: {(l*w*h)/5000:.2f} kg)</text>'
        f"</svg>"
    )


def generate_india_mrp_block_svg(
    product_name: str,
    mrp_inr: float,
    net_qty: str,
    manufacturer: str,
    customer_care: str,
    month_year: str,
    bis_mark: str = "",
) -> str:
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" width="380" height="210" viewBox="0 0 380 210">'
        '<rect x="2" y="2" width="376" height="206" rx="6" fill="#fff" stroke="#22252a" stroke-width="1.5"/>'
        f'<text x="16" y="28" font-family="sans-serif" font-size="14" font-weight="700">{product_name}</text>'
        f'<text x="16" y="54" font-family="monospace" font-size="13" font-weight="700">MRP: Rs. {mrp_inr:.2f} (Incl. of all taxes)</text>'
        f'<text x="16" y="78" font-family="sans-serif" font-size="11">Net Quantity: {net_qty} | Pkg Month/Year: {month_year}</text>'
        f'<text x="16" y="102" font-family="sans-serif" font-size="10">Marketed by: {manufacturer}</text>'
        f'<text x="16" y="124" font-family="sans-serif" font-size="10">Customer Care: {customer_care}</text>'
        f'<text x="16" y="148" font-family="sans-serif" font-size="10">Country of Origin: India {("| " + bis_mark) if bis_mark else ""}</text>'
        "</svg>"
    )
