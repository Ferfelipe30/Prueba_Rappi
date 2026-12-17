import re
import unicodedata
from collections import Counter
from typing import Any, Callable, Mapping, Sequence

from app.etl import parse_numeric


def _normalize(value: str) -> str:
    normalized = unicodedata.normalize("NFKD", value)
    without_accents = "".join(
        character
        for character in normalized
        if not unicodedata.combining(character)
    )
    return re.sub(r"\s+", " ", without_accents.lower()).strip()


def _format_number(value: float) -> str:
    formatted = f"{value:,.2f}"
    return formatted.replace(",", "\0").replace(".", ",").replace("\0", ".").rstrip("0").rstrip(",")


def _format_row_count(count: int) -> str:
    return f"{count} registro{'s' if count != 1 else ''}"


def _parse_number(value: Any) -> tuple[float | None, bool]:
    return parse_numeric(value), isinstance(value, str) and "%" in value


def _select_import(
    question: str,
    imports: Sequence[Mapping[str, Any]],
) -> Mapping[str, Any]:
    normalized_question = _normalize(question)
    matching = [
        imported
        for imported in imports
        if _normalize(str(imported.get("filename", ""))) in normalized_question
    ]
    return max(
        matching,
        key=lambda imported: len(str(imported.get("filename", ""))),
        default=imports[0],
    )


def _mentions_import(question: str, imports: Sequence[Mapping[str, Any]]) -> bool:
    normalized_question = _normalize(question)
    return any(
        _normalize(str(imported.get("filename", ""))) in normalized_question
        for imported in imports
    )


def _is_count_question(question: str) -> bool:
    normalized = _normalize(question)
    asks_count = any(
        phrase in normalized
        for phrase in ("cuantos", "cuantas", "cantidad", "total", "numero de")
    )
    asks_overview = any(
        phrase in normalized
        for phrase in ("archivo", "importacion", "registro", "fila")
    )
    return asks_count and asks_overview


def _numeric_columns(
    columns: Sequence[str],
    records: Sequence[Mapping[str, Any]],
) -> dict[str, list[tuple[float, bool, Mapping[str, Any]]]]:
    result: dict[str, list[tuple[float, bool, Mapping[str, Any]]]] = {}
    for column in columns:
        values = []
        for record in records:
            value, has_percent = _parse_number(record.get(column))
            if value is not None:
                values.append((value, has_percent, record))
        if values:
            result[column] = values
    return result


def _format_metric(value: float, has_percent: bool) -> str:
    return f"{_format_number(value)}{'%' if has_percent else ''}"


def _row_label(record: Mapping[str, Any], index: int) -> str:
    preferred = ("tienda", "store", "nombre", "name", "id")
    keys = {
        _normalize(str(key)): key
        for key in record
    }

    for field in preferred:
        for normalized_key, original_key in keys.items():
            if field in normalized_key:
                value = record.get(original_key)
                if value not in (None, ""):
                    return str(value)

    return f"registro {index}"


def answer_question(
    question: str,
    imports: Sequence[Mapping[str, Any]],
    load_records: Callable[[int], Sequence[Mapping[str, Any]]],
) -> str:
    normalized_question = _normalize(question)

    if normalized_question in ("hola", "buenas", "buenos dias", "buenas tardes", "buenas noches"):
        return (
            "¡Hola! Puedo consultar cuántos archivos y registros hay, listar las "
            "columnas y calcular promedios o valores extremos de los datos. "
            "Si no indicas un archivo, analizaré el más reciente."
        )

    if not imports:
        return "Todavía no hay archivos CSV importados. Carga un archivo para que pueda analizar sus datos."

    selected_import = _select_import(question, imports)
    filename = str(selected_import.get("filename", "archivo seleccionado"))
    total_rows = int(selected_import.get("total_rows") or 0)
    all_rows = sum(int(imported.get("total_rows") or 0) for imported in imports)

    if _is_count_question(question):
        asks_rows = "registro" in normalized_question or "fila" in normalized_question
        asks_files = any(
            phrase in normalized_question
            for phrase in (
                "cuantos archivos",
                "cantidad de archivos",
                "numero de archivos",
                "total de archivos",
                "cuantas importaciones",
                "cantidad de importaciones",
                "numero de importaciones",
            )
        )
        if asks_files and asks_rows:
            return f"Hay {len(imports)} archivos CSV importados, con {_format_row_count(all_rows)} en total."
        if asks_files:
            return f"Hay {len(imports)} archivos CSV importados."
        file_scope = (
            _mentions_import(question, imports)
            or "ultimo archivo" in normalized_question
            or "este archivo" in normalized_question
            or "en el archivo" in normalized_question
            or "del archivo" in normalized_question
            or "el archivo" in normalized_question
        )
        if asks_rows and file_scope:
            return f"El archivo {filename} contiene {_format_row_count(total_rows)}."
        return f"Hay {_format_row_count(all_rows)} importados en total, distribuidos en {len(imports)} archivos."

    if "archivo" in normalized_question and any(
        phrase in normalized_question
        for phrase in ("que archivos", "cuales archivos", "lista de archivos", "listar archivos", "archivos disponibles")
    ):
        listed_imports = imports[:10]
        listing = ", ".join(str(imported.get("filename", "archivo sin nombre")) for imported in listed_imports)
        remaining = len(imports) - len(listed_imports)
        suffix = f" y {remaining} más" if remaining else ""
        return f"Archivos importados: {listing}{suffix}."

    if any(phrase in normalized_question for phrase in ("ultimo archivo", "archivo mas reciente", "ultima importacion")):
        created_at = selected_import.get("created_at")
        date_text = f", cargado el {created_at}" if created_at else ""
        return f"El archivo más reciente es {filename}, con {total_rows} registros{date_text}."

    records = load_records(int(selected_import["id"]))
    if not records:
        return f"No hay filas disponibles para analizar en el archivo {filename}."

    row_data = [
        record.get("data", {})
        for record in records
        if isinstance(record.get("data"), Mapping)
    ]
    if not row_data:
        return f"No encontré filas con datos para analizar en el archivo {filename}."
    columns = list(row_data[0].keys())

    scope = f"En {filename}"
    if len(row_data) < total_rows:
        scope += f" (analizando {len(row_data)} de {total_rows} registros)"

    if any(word in normalized_question for word in ("columna", "columnas", "campo", "campos", "encabezado", "encabezados")):
        return f"{scope}, las columnas son: {', '.join(columns)}."

    numbers_by_column = _numeric_columns(columns, row_data)
    if any(word in normalized_question for word in ("resumen", "describe", "contenido")):
        numeric_summary = [
            f"{column}: promedio {_format_metric(sum(value for value, _, _ in values) / len(values), all(percent for _, percent, _ in values))}"
            for column, values in list(numbers_by_column.items())[:4]
        ]
        details = f" Columnas numéricas: {'; '.join(numeric_summary)}." if numeric_summary else " No se detectaron columnas numéricas."
        return f"{scope} hay {len(row_data)} registros y {len(columns)} columnas ({', '.join(columns)}).{details}"

    matched_columns = [
        column
        for column in columns
        if _normalize(column)
        and re.search(
            rf"(?<!\w){re.escape(_normalize(column))}(?!\w)",
            normalized_question,
        )
    ]
    column = max(matched_columns, key=len, default=None)
    if column is None and len(numbers_by_column) == 1:
        column = next(iter(numbers_by_column))

    wants_min = any(word in normalized_question for word in ("menor", "minimo", "minima", "mas bajo", "mas baja"))
    wants_max = any(word in normalized_question for word in ("mayor", "maximo", "maxima", "mas alto", "mas alta"))

    if (
        not wants_min
        and not wants_max
        and any(word in normalized_question for word in ("promedio", "media", "average", "disponibilidad", "promedi"))
    ):
        if column is None:
            if numbers_by_column:
                return f"Indica la columna para calcular el promedio. Columnas numéricas disponibles: {', '.join(numbers_by_column)}."
            return f"{scope}, no se encontraron columnas numéricas para calcular un promedio."
        values = numbers_by_column.get(column, [])
        if not values:
            return f"La columna {column} del archivo {filename} no contiene valores numéricos."
        average = sum(value for value, _, _ in values) / len(values)
        has_percent = all(is_percent for _, is_percent, _ in values)
        return f"{scope}, el promedio de {column} es {_format_metric(average, has_percent)} ({len(values)} valores numéricos)."

    if wants_min or wants_max:
        if column is None:
            if numbers_by_column:
                return f"Indica la columna que quieres comparar. Columnas numéricas disponibles: {', '.join(numbers_by_column)}."
            return f"{scope}, no se encontraron columnas numéricas para comparar."
        values = numbers_by_column.get(column, [])
        if not values:
            return f"La columna {column} del archivo {filename} no contiene valores numéricos."
        ordered = sorted(values, key=lambda item: item[0], reverse=wants_max)
        direction = "mayores" if wants_max else "menores"
        results = [
            f"{_row_label(record, index + 1)} ({_format_metric(value, has_percent)})"
            for index, (value, has_percent, record) in enumerate(ordered[:5])
        ]
        return f"{scope}, los valores {direction} de {column} son: {', '.join(results)}."

    if any(word in normalized_question for word in ("frecuente", "comun", "distribucion", "categoria")):
        if column is None:
            categorical_columns = [key for key in columns if key not in numbers_by_column]
            if len(categorical_columns) != 1:
                return f"Indica la columna categórica que quieres consultar. Columnas disponibles: {', '.join(categorical_columns or columns)}."
            column = categorical_columns[0]
        counts = Counter(
            str(record[column]).strip()
            for record in row_data
            if record.get(column) not in (None, "")
        )
        if not counts:
            return f"No hay valores en la columna {column} del archivo {filename}."
        values = ", ".join(f"{value}: {count}" for value, count in counts.most_common(5))
        return f"{scope}, los valores más frecuentes de {column} son: {values}."

    return (
        f"Puedo analizar el archivo {filename}. Prueba preguntarme cuántos registros tiene, "
        "qué columnas contiene, cuál es el promedio de una columna numérica o cuáles son "
        f"sus valores mayores o menores. Columnas disponibles: {', '.join(columns)}."
    )
