from fastapi import APIRouter, HTTPException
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

@router.get("/records")
def get_records(batch_id: int | None = None):

    try:
        query = (
            supabase.table("csv_import_rows")
            .select("*")
            .order("id", desc=True)
            .limit(100)
        )

        if batch_id is not None:
            query = query.eq("batch_id", batch_id)

        result = query.execute()

        return {
            "total": len(result.data),
            "records": result.data
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )