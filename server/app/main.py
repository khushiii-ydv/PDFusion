from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import (
    auth,
    convert,
    jobs,
    merge,
    metadata,
    optimize,
    organize,
    security,
    signature,
    split,
)
from app.config import settings


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Ensure local storage directories exist on startup."""
    settings.upload_path.mkdir(parents=True, exist_ok=True)
    settings.output_path.mkdir(parents=True, exist_ok=True)
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="All-in-One PDF Toolkit REST API",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=[
        "Content-Disposition",
        "X-PDFusion-Engine",
        "X-PDFusion-Pages",
        "X-PDFusion-Original-Size",
        "X-PDFusion-Compressed-Size",
        "X-PDFusion-Reduction-Pct",
        "X-PDFusion-Was-Reduced",
    ],
)

app.include_router(auth.router, prefix=settings.api_prefix)
app.include_router(jobs.router, prefix=settings.api_prefix)
app.include_router(merge.router, prefix=settings.api_prefix)
app.include_router(split.router, prefix=settings.api_prefix)
app.include_router(organize.router, prefix=settings.api_prefix)
app.include_router(convert.router, prefix=settings.api_prefix)
app.include_router(convert.text_router, prefix=settings.api_prefix)
app.include_router(optimize.router, prefix=settings.api_prefix)
app.include_router(security.router, prefix=settings.api_prefix)
app.include_router(signature.router, prefix=settings.api_prefix)
app.include_router(metadata.router, prefix=settings.api_prefix)


@app.get("/", tags=["Root"])
async def read_root():
    return {
        "name": settings.app_name,
        "version": settings.app_version,
        "status": "running",
    }


@app.get(f"{settings.api_prefix}/health", tags=["Health"])
async def health_check():
    return {
        "status": "ok",
        "service": settings.app_name,
        "version": settings.app_version,
        "environment": settings.app_env,
    }
