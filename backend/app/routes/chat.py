from typing import Any

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.assistant import answer_question
from app.database import supabase

router = APIRouter()

RECORDS_PAGE_SIZE = 500


class ChatRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=1000)


def _load_batch_records(batch_id: int, expected_rows: int) -> list[dict[str, Any]]:
    records: list[dict[str, Any]] = []
    offset = 0

    while offset < expected_rows:
        page_end = min(offset + RECORDS_PAGE_SIZE, expected_rows) - 1
        result = (
            supabase.table("csv_import_rows")
            .select("id, batch_id, data")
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


@router.post("/chat")
def chat(request: ChatRequest):
    question = request.question.strip()
    if not question:
        raise HTTPException(status_code=400, detail="Escribe una pregunta.")

    try:
        result = (
            supabase.table("csv_imports")
            .select("id, filename, total_rows, created_at")
            .order("created_at", desc=True)
            .execute()
        )
        imports = result.data

        def load_records(batch_id: int) -> list[dict[str, Any]]:
            selected = next(item for item in imports if item["id"] == batch_id)
            return _load_batch_records(batch_id, int(selected.get("total_rows") or 0))

        return {"answer": answer_question(question, imports, load_records)}

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail="No fue posible consultar los datos para responder."
        ) from error
