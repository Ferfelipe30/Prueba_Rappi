import math
import re
from collections import Counter, defaultdict
from datetime import date, datetime
from typing import Any, Mapping, Sequence


def parse_numeric(value: Any) -> float | None:
    if isinstance(value, bool) or value is None:
        return None

    if isinstance(value, (int, float)):
        number = float(value)
        return number if math.isfinite(number) else None

    text = str(value).strip().replace(" ", "")
    if not text or re.fullmatch(r"[+-]?0\d+", text):
        return None

    text = text.replace("%", "")
    if "," in text and "." in text:
        if text.rfind(",") > text.rfind("."):
            text = text.replace(".", "").replace(",", ".")
        else:
            text = text.replace(",", "")
    else:
        text = text.replace(",", ".")

    try:
        number = float(text)
        return number if math.isfinite(number) else None
    except ValueError:
        return None


def _parse_date(value: Any) -> date | None:
    if value is None:
        return None

    text = str(value).strip()
    if not text:
        return None

    try:
        return datetime.fromisoformat(text.replace("Z", "+00:00")).date()
    except ValueError:
        pass

    for date_format in ("%d/%m/%Y", "%m/%d/%Y", "%d-%m-%Y", "%Y%m%d"):
        try:
            return datetime.strptime(text, date_format).date()
        except ValueError:
            continue
    return None


def _is_missing(value: Any) -> bool:
    return value is None or str(value).strip().casefold() in ("", "na", "n/a", "null", "none")


def _display_number(value: float) -> str:
    return f"{value:,.2f}".rstrip("0").rstrip(".")


def _chart(title: str, chart_type: str, points: list[dict[str, Any]]) -> dict[str, Any]:
    return {"title": title, "type": chart_type, "points": points}


def transform_csv_rows(rows: Sequence[Mapping[str, Any]]) -> dict[str, Any]:
    columns = list(rows[0].keys()) if rows else []
    column_summaries: list[dict[str, Any]] = []
    charts: list[dict[str, Any]] = []
    numeric_columns: dict[str, list[float | None]] = {}
    date_columns: dict[str, list[date | None]] = {}
    categorical_columns: dict[str, Counter[str]] = {}
    labels_by_category: dict[str, dict[str, str]] = {}
    missing_cells = 0

    for column in columns:
        raw_values = [row.get(column) for row in rows]
        values = [value for value in raw_values if not _is_missing(value)]
        missing = len(rows) - len(values)
        missing_cells += missing

        parsed_numbers = [parse_numeric(value) for value in values]
        parsed_dates = [_parse_date(value) for value in values]
        boolean_values = [
            str(value).strip().casefold() in ("true", "false", "yes", "no", "si", "sí", "1", "0")
            for value in values
        ]

        if values and all(value is not None for value in parsed_dates):
            column_type = "date"
            dates = [_parse_date(value) for value in raw_values]
            date_columns[column] = dates
            unique_values = {value for value in dates if value is not None}
            summary: dict[str, Any] = {
                "name": column,
                "type": column_type,
                "non_empty": len(values),
                "missing": missing,
                "unique": len(unique_values),
            }
            if unique_values:
                summary["earliest"] = min(unique_values).isoformat()
                summary["latest"] = max(unique_values).isoformat()
        elif values and all(value is not None for value in parsed_numbers):
            column_type = "number"
            numbers = [value for value in parsed_numbers if value is not None]
            numeric_columns[column] = [
                parse_numeric(value) for value in raw_values
            ]
            numeric_values = [value for value in numeric_columns[column] if value is not None]
            summary = {
                "name": column,
                "type": column_type,
                "non_empty": len(values),
                "missing": missing,
                "unique": len(set(numbers)),
                "average": sum(numbers) / len(numbers),
                "minimum": min(numbers),
                "maximum": max(numbers),
            }
        elif values and all(boolean_values):
            column_type = "boolean"
            unique_values = {str(value).strip().casefold() for value in values}
            summary = {
                "name": column,
                "type": column_type,
                "non_empty": len(values),
                "missing": missing,
                "unique": len(unique_values),
            }
        else:
            column_type = "category" if values else "empty"
            counts: Counter[str] = Counter()
            display_labels: dict[str, str] = {}
            for value in values:
                label = str(value).strip()
                key = label.casefold()
                counts[key] += 1
                display_labels.setdefault(key, label)
            categorical_columns[column] = counts
            labels_by_category[column] = display_labels
            summary = {
                "name": column,
                "type": column_type,
                "non_empty": len(values),
                "missing": missing,
                "unique": len(counts),
            }

        column_summaries.append(summary)

    for column, numbers in list(numeric_columns.items())[:4]:
        values = [value for value in numbers if value is not None]
        if not values:
            continue
        minimum, maximum = min(values), max(values)
        if minimum == maximum:
            points = [{"label": _display_number(minimum), "value": len(values)}]
        else:
            bucket_count = min(8, max(2, math.ceil(math.sqrt(len(values)))))
            width = (maximum - minimum) / bucket_count
            buckets = [0] * bucket_count
            for value in values:
                index = min(int((value - minimum) / width), bucket_count - 1)
                buckets[index] += 1
            points = [
                {
                    "label": f"{_display_number(minimum + index * width)}–{_display_number(minimum + (index + 1) * width)}",
                    "value": count,
                }
                for index, count in enumerate(buckets)
            ]
        charts.append(_chart(f"Distribución de {column}", "bar", points))

    for column, counts in list(categorical_columns.items())[:4]:
        if not counts:
            continue
        top_values = counts.most_common(10)
        points = [
            {"label": labels_by_category[column][key], "value": count}
            for key, count in top_values
        ]
        remaining = sum(counts.values()) - sum(count for _, count in top_values)
        if remaining:
            points.append({"label": "Otros", "value": remaining})
        charts.append(_chart(f"Registros por {column}", "pie", points))

    date_column = next(iter(date_columns), None)
    if date_column:
        date_values = date_columns[date_column]
        valid_dates = [value for value in date_values if value is not None]
        use_months = len(set(valid_dates)) > 30

        for column, numbers in list(numeric_columns.items())[:3]:
            grouped: dict[str, list[float]] = defaultdict(list)
            for row_date, value in zip(date_values, numbers):
                if row_date is None or value is None:
                    continue
                label = row_date.strftime("%Y-%m" if use_months else "%Y-%m-%d")
                grouped[label].append(value)
            points = [
                {"label": label, "value": sum(values) / len(values)}
                for label, values in sorted(grouped.items())
            ]
            if points:
                charts.append(_chart(f"Promedio de {column} por fecha", "line", points))

    categorical_dimensions = [
        column
        for column, counts in categorical_columns.items()
        if counts
        and len(counts) <= 500
        and not set(re.findall(r"[a-z0-9]+", column.casefold())).intersection(
            {"id", "codigo", "code", "sku", "uuid", "serial"}
        )
    ]
    for dimension in categorical_dimensions[:2]:
        for metric, numbers in list(numeric_columns.items())[:3]:
            grouped_values: dict[str, list[float]] = defaultdict(list)
            for row, value in zip(rows, numbers):
                category = row.get(dimension)
                if _is_missing(category) or value is None:
                    continue
                grouped_values[str(category).strip().casefold()].append(value)
            points = [
                {
                    "label": labels_by_category[dimension][key],
                    "value": sum(values) / len(values),
                }
                for key, values in grouped_values.items()
            ]
            points.sort(key=lambda point: point["value"], reverse=True)
            if points:
                charts.append(
                    _chart(f"Promedio de {metric} por {dimension}", "bar", points[:10])
                )

    unique_rows = {
        tuple(
            "" if _is_missing(row.get(column)) else str(row.get(column)).strip().casefold()
            for column in columns
        )
        for row in rows
    }

    return {
        "etl_version": 1,
        "row_count": len(rows),
        "column_count": len(columns),
        "missing_cells": missing_cells,
        "duplicate_rows": len(rows) - len(unique_rows),
        "columns": column_summaries,
        "charts": charts,
    }
