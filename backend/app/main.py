
from fastapi import FastAPI
from starlette.middleware.cors import CORSMiddleware

from app.routes import uploads

app = FastAPI(
    title="API Disponibilidad de Tiendas",
    description="API conectada a Supabase",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

app.include_router(
    uploads.router,
    prefix="/api",
    tags=["Archivos CSV"]
)


@app.get("/")
def root():
    return {
        "message": "Backend conectado a Supabase"
    }


@app.get("/health")
def health():
    return {"status": "ok"}
