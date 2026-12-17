import unittest

from app.assistant import answer_question


class AssistantTests(unittest.TestCase):
    def setUp(self):
        self.imports = [
            {
                "id": 2,
                "filename": "tiendas_marzo.csv",
                "total_rows": 2,
                "created_at": "2026-03-01T10:00:00Z",
            },
            {
                "id": 1,
                "filename": "tiendas_febrero.csv",
                "total_rows": 1,
                "created_at": "2026-02-01T10:00:00Z",
            },
        ]
        self.records = {
            2: [
                {"data": {"tienda": "Centro", "disponibilidad": "98%"}},
                {"data": {"tienda": "Norte", "disponibilidad": "82%"}},
            ],
            1: [
                {"data": {"tienda": "Sur", "disponibilidad": "91%"}},
            ],
        }

    def answer(self, question):
        return answer_question(
            question,
            self.imports,
            lambda batch_id: self.records[batch_id],
        )

    def test_answers_database_totals_without_loading_records(self):
        answer = answer_question(
            "¿Cuántos registros hay en total?",
            self.imports,
            lambda _batch_id: self.fail("A total should not load CSV rows"),
        )

        self.assertIn("3 registros", answer)
        self.assertIn("2 archivos", answer)

    def test_answers_counts_for_a_named_file(self):
        answer = self.answer("¿Cuántos registros tiene el archivo tiendas_febrero.csv?")

        self.assertIn("tiendas_febrero.csv contiene 1 registro", answer)

    def test_lists_imported_files(self):
        answer = self.answer("¿Qué archivos están disponibles?")

        self.assertIn("tiendas_marzo.csv", answer)
        self.assertIn("tiendas_febrero.csv", answer)

    def test_selects_an_import_by_filename(self):
        answer = self.answer("¿Qué columnas tiene tiendas_febrero.csv?")

        self.assertIn("En tiendas_febrero.csv", answer)
        self.assertIn("tienda, disponibilidad", answer)

    def test_calculates_average_and_orders_extreme_values(self):
        average = self.answer("¿Cuál es el promedio de disponibilidad?")
        lowest = self.answer("¿Qué tiendas tienen menor disponibilidad?")

        self.assertIn("90%", average)
        self.assertIn("Norte (82%)", lowest)

    def test_explains_when_there_are_no_imports(self):
        answer = answer_question("¿Qué columnas hay?", [], lambda _batch_id: [])

        self.assertIn("Todavía no hay archivos CSV", answer)


if __name__ == "__main__":
    unittest.main()
