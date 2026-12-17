from fastapi import APIRouter, HTTPException, Query
from app.database import supabase

router = APIRouter()

@router.get("/summary")
def get_summary():

    try:
        imports = (
            supabase.table("csv_imports")
            .select("*")
            .order("created_at", desc=True)
            .execute()
        )

        total_imports = len(imports.data)

        total_rows = sum(
            item["total_rows"]
            for item in imports.data
        )

        return {
            "total_imports": total_imports,
            "total_rows": total_rows,
            "last_import": (
                imports.data[0]["created_at"]
                if imports.data else None
            )
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )

@router.get("/imports")
def get_imports():

    try:
        imports = (
            supabase.table("csv_imports")
            .select("id, filename, total_rows, status, created_at")
            .order("created_at", desc=True)
            .execute()
        )

        return {"imports": imports.data}

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        ) from error

@router.get("/records")
def get_records(
    batch_id: int | None = None,
    limit: int = Query(50, ge=1, le=500),
    offset: int = Query(0, ge=0)
):

    try:
        query = (
            supabase.table("csv_import_rows")
            .select("*", count="exact")
            .order("id")
        )

        if batch_id is not None:
            query = query.eq("batch_id", batch_id)

        result = query.range(offset, offset + limit - 1).execute()

        return {
            "total": result.count if result.count is not None else len(result.data),
            "records": result.data
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )