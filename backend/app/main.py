
import os

from fastapi import FastAPI
from starlette.middleware.cors import CORSMiddleware

from app.routes import uploads, dashboard, chat, analytics

frontend_origin = os.getenv("FRONTEND_ORIGIN", "").strip().rstrip("/")
allowed_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]
if frontend_origin:
    allowed_origins.append(frontend_origin)

app = FastAPI(
    title="API Disponibilidad de Tiendas",
    description="API conectada a Supabase",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

app.include_router(
    uploads.router,
    prefix="/api",
    tags=["Archivos CSV"]
)

app.include_router(
    dashboard.router,
    prefix="/api",
    tags=["Dashboard"]
)

app.include_router(
    chat.router,
    prefix="/api",
    tags=["Asistente"]
)

app.include_router(
    analytics.router,
    prefix="/api",
    tags=["ETL y analítica"]
)

@app.get("/")
def root():
    return {
        "message": "Backend conectado a Supabase"
    }


@app.get("/health")
def health():
    return {"status": "ok"}
