import unittest

from app.etl import parse_numeric, transform_csv_rows


class EtlTests(unittest.TestCase):
    def test_infers_types_metrics_missing_duplicates_and_chart_shapes(self):
        rows = [
            {"fecha": "2026-01-01", "region": "Norte", "ventas": "10", "stock": None},
            {"fecha": "2026-01-02", "region": "Sur", "ventas": "20", "stock": "2"},
            {"fecha": "2026-01-03", "region": "Norte", "ventas": "20", "stock": "2"},
            {"fecha": "2026-01-03", "region": "Norte", "ventas": "20", "stock": "2"},
        ]

        result = transform_csv_rows(rows)

        self.assertEqual(result["row_count"], 4)
        self.assertEqual(result["column_count"], 4)
        self.assertEqual(result["missing_cells"], 1)
        self.assertEqual(result["duplicate_rows"], 1)
        self.assertEqual(
            [column["type"] for column in result["columns"]],
            ["date", "category", "number", "number"],
        )
        self.assertEqual(result["columns"][2]["average"], 17.5)
        self.assertTrue(any(chart["type"] == "pie" for chart in result["charts"]))
        self.assertTrue(any(chart["type"] == "line" for chart in result["charts"]))
        self.assertTrue(any("por region" in chart["title"] for chart in result["charts"]))

    def test_parses_common_decimal_formats_and_percent_values(self):
        self.assertEqual(parse_numeric("1.234,50"), 1234.5)
        self.assertEqual(parse_numeric("98%"), 98.0)
        self.assertIsNone(parse_numeric("00123"))
        self.assertIsNone(parse_numeric("NaN"))

    def test_empty_rows_produce_empty_analytics(self):
        result = transform_csv_rows([])

        self.assertEqual(result["row_count"], 0)
        self.assertEqual(result["columns"], [])
        self.assertEqual(result["charts"], [])


if __name__ == "__main__":
    unittest.main()
