
import csv
import io
import logging

from fastapi import APIRouter, UploadFile, File, HTTPException

from app.database import supabase
from app.etl import transform_csv_rows

router = APIRouter()

MAX_FILE_SIZE = 10 * 1024 * 1024
logger = logging.getLogger(__name__)


@router.post("/upload-csv")
async def upload_csv(file: UploadFile = File(...)):

    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(
            status_code=400,
            detail="Solo se permiten archivos CSV."
        )

    content = await file.read()

    if not content:
        raise HTTPException(
            status_code=400,
            detail="El archivo está vacío."
        )

    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="El archivo supera los 10 MB."
        )

    try:
        decoded = content.decode("utf-8-sig")
    except UnicodeDecodeError:
        try:
            decoded = content.decode("latin-1")
        except UnicodeDecodeError:
            raise HTTPException(
                status_code=400,
                detail="No se pudo leer el archivo."
            )

    try:
        dialect = csv.Sniffer().sniff(
            decoded[:8192],
            delimiters=",;\t|"
        )
    except csv.Error:
        dialect = csv.excel

    reader = csv.DictReader(
        io.StringIO(decoded),
        dialect=dialect
    )

    headers = reader.fieldnames

    if not headers:
        raise HTTPException(
            status_code=400,
            detail="El CSV no contiene encabezados."
        )

    headers = [
        header.strip() if header else ""
        for header in headers
    ]

    if any(not header for header in headers):
        raise HTTPException(
            status_code=400,
            detail="Existen columnas sin nombre."
        )

    if len(set(headers)) != len(headers):
        raise HTTPException(
            status_code=400,
            detail="Hay encabezados duplicados."
        )

    rows = []

    for line_number, row in enumerate(reader, start=2):

        if None in row:
            raise HTTPException(
                status_code=400,
                detail=f"Columnas adicionales en la fila {line_number}."
            )

        clean_row = {
            key.strip(): value.strip() if value else None
            for key, value in row.items()
        }

        if any(value is not None for value in clean_row.values()):
            rows.append(clean_row)

    if not rows:
        raise HTTPException(
            status_code=400,
            detail="El CSV no contiene registros."
        )

    batch_id = None

    try:
        analytics = transform_csv_rows(rows)

        # Crear registro de importación
        result = supabase.table("csv_imports").insert({
            "filename": file.filename,
            "total_rows": len(rows),
            "status": "completed",
            "analytics": analytics,
        }).execute()

        batch_id = result.data[0]["id"]

        # Preparar registros
        records = [
            {
                "batch_id": batch_id,
                "data": row
            }
            for row in rows
        ]

        # Insertar en bloques
        for i in range(0, len(records), 500):
            supabase.table("csv_import_rows").insert(
                records[i:i + 500]
            ).execute()

        return {
            "message": "Archivo importado correctamente.",
            "batch_id": batch_id,
            "filename": file.filename,
            "total_rows": len(rows),
            "columns": headers,
            "etl": {
                "column_count": analytics["column_count"],
                "missing_cells": analytics["missing_cells"],
                "duplicate_rows": analytics["duplicate_rows"],
            }
        }

    except Exception as error:
        # Evitar dejar una importación parcial
        if batch_id is not None:
            try:
                supabase.table("csv_imports").delete().eq(
                    "id", batch_id
                ).execute()
            except Exception:
                logger.exception(
                    "Failed to clean up partial CSV import %s",
                    batch_id,
                )

        logger.exception("CSV import failed for %s", file.filename)
        error_text = str(error).lower()
        if "analytics" in error_text and (
            "column" in error_text or "schema cache" in error_text
        ):
            detail = (
                "Falta la columna csv_imports.analytics en Supabase. "
                "Ejecuta: ALTER TABLE public.csv_imports ADD COLUMN IF NOT EXISTS "
                "analytics jsonb NOT NULL DEFAULT '{}'::jsonb;"
            )
        else:
            detail = "No fue posible guardar el archivo en Supabase. Revisa el log del backend."

        raise HTTPException(
            status_code=500,
            detail=detail
        ) from error
