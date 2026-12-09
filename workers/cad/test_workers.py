import base64
import unittest
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "print-pack"))

from main import _box_ascii_stl, _ortho_svg  # noqa: E402
from generator import generate_box_dieline_svg, generate_india_mrp_block_svg  # noqa: E402


class TestNirmaanPythonWorkers(unittest.TestCase):
    def test_parametric_stl_and_ortho_svg(self) -> None:
        stl = _box_ascii_stl(210.0, 195.0, 58.0)
        self.assertIn("solid nirmaan_part", stl)
        self.assertIn("endsolid nirmaan_part", stl)
        encoded = base64.b64encode(stl.encode("utf-8")).decode("ascii")
        self.assertGreater(len(encoded), 200)

        svg = _ortho_svg("FRONT", 210.0, 58.0)
        self.assertIn("210.0 x 58.0 mm", svg)

    def test_india_dieline_and_mrp_block(self) -> None:
        dieline = generate_box_dieline_svg(210.0, 195.0, 58.0)
        self.assertIn("Volumetric wt:", dieline)
        mrp = generate_india_mrp_block_svg(
            product_name="Compact Induction Cooktop",
            mrp_inr=2499.0,
            net_qty="1 Unit",
            manufacturer="Nirmaan Studio India",
            customer_care="support@nirmaan.in",
            month_year="Dec 2026",
            bis_mark="BIS IS 302-2-6",
        )
        self.assertIn("MRP: Rs. 2499.00", mrp)
        self.assertIn("BIS IS 302-2-6", mrp)


if __name__ == "__main__":
    unittest.main()
