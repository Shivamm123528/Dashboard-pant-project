import csv
from pathlib import Path
import unittest

from app import dashboard_html


class DemoTest(unittest.TestCase):
    def test_sample(self):
        path = Path(__file__).resolve().parents[1] / "data/synthetic_sales.csv"
        with path.open(encoding="utf-8") as stream:
            rows = list(csv.DictReader(stream))
        self.assertEqual(len(rows), 2920)
        self.assertEqual(len({(r["date"], r["product"]) for r in rows}), len(rows))
        revenue = sum(int(r["units"]) * int(r["price"]) for r in rows
                      if r["date"].startswith("2026"))
        self.assertEqual(revenue, 19998000)

    def test_template(self):
        html = dashboard_html()
        for token in ("__FONT__", "__SAMPLE__"):
            self.assertNotIn(token, html)
        self.assertIn("Upload CSV", html)
