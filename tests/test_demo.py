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
        self.assertIn("Upload data", html)

    def test_monthly_files(self):
        folder = Path(__file__).resolve().parents[1] / "data"
        with (folder / "Products.csv").open() as f:
            codes = {row["sku"] for row in csv.DictReader(f)}
        self.assertEqual(len(codes), 252)
        sold = requested = 0
        with (folder / "Sales.csv").open() as f:
            for row in csv.DictReader(f):
                self.assertIn(row["sku"], codes)
                sold += int(row["sold"])
                requested += int(row["requested"])
        self.assertEqual((sold, requested), (447372, 460750))
        with (folder / "Assumed_arrivals.csv").open() as f:
            self.assertEqual(sum(int(row[k]) for row in csv.DictReader(f)
                                 for k in codes), 150179)
        for marker in ("__MONTHLY__", "__PACK__"):
            self.assertNotIn(marker, dashboard_html())
