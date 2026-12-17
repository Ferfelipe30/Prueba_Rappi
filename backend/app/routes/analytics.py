from typing import Any

from fastapi import APIRouter, HTTPException, Query

from app.database import supabase
from app.etl import transform_csv_rows

router = APIRouter()

RECORDS_PAGE_SIZE = 500


def _load_batch_data(batch_id: int, expected_rows: int) -> list[dict[str, Any]]:
    records: list[dict[str, Any]] = []
    offset = 0

    while offset < expected_rows:
        page_end = min(offset + RECORDS_PAGE_SIZE, expected_rows) - 1
        result = (
            supabase.table("csv_import_rows")
            .select("id, data")
            .eq("batch_id", batch_id)
            .order("id")
            .range(offset, page_end)
            .execute()
        )
        if not result.data:
            break
        records.extend(result.data)
        offset += len(result.data)

    return records


@router.get("/analytics")
def get_analytics(batch_id: int | None = Query(None, ge=1)):
    try:
        query = (
            supabase.table("csv_imports")
            .select("id, filename, total_rows, created_at, analytics")
            .order("created_at", desc=True)
        )
        if batch_id is not None:
            query = query.eq("id", batch_id)

        result = query.limit(1).execute()
        if not result.data:
            raise HTTPException(status_code=404, detail="No se encontró la importación solicitada.")

        imported = result.data[0]
        analytics = imported.get("analytics")
        if not isinstance(analytics, dict) or analytics.get("etl_version") != 1:
            records = _load_batch_data(
                imported["id"],
                int(imported.get("total_rows") or 0),
            )
            if len(records) != int(imported.get("total_rows") or 0):
                raise HTTPException(
                    status_code=500,
                    detail="No fue posible leer todas las filas para generar el análisis ETL.",
                )
            analytics = transform_csv_rows([record["data"] for record in records])
            (
                supabase.table("csv_imports")
                .update({"analytics": analytics})
                .eq("id", imported["id"])
                .execute()
            )

        return {
            "batch_id": imported["id"],
            "filename": imported["filename"],
            "total_rows": imported["total_rows"],
            "created_at": imported["created_at"],
            "analytics": analytics,
        }

    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail="No fue posible generar el análisis del archivo CSV.",
        ) from error
