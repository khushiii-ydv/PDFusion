from pathlib import Path

from fastapi import APIRouter, BackgroundTasks, File, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel

from app.services.metadata_service import (
    get_metadata_by_id,
    store_pdf_for_metadata,
    update_metadata_by_id,
)
from app.utils.cleanup import cleanup_files
from app.utils.file_handler import save_upload_file

router = APIRouter(prefix="/pdf", tags=["Metadata"])


class MetadataUpdatePayload(BaseModel):
    title: str = ""
    author: str = ""
    subject: str = ""
    keywords: str = ""


@router.post("/metadata/upload")
async def upload_for_metadata_endpoint(file: UploadFile = File(...)):
    temp_path: Path | None = None
    try:
        temp_path, original_name = await save_upload_file(file, allowed_extensions=(".pdf",))
        return store_pdf_for_metadata(temp_path, original_name)
    except Exception:
        cleanup_files([temp_path])
        raise


@router.get("/metadata/{doc_id}")
async def get_metadata_endpoint(doc_id: str):
    return get_metadata_by_id(doc_id)


@router.put("/metadata/{doc_id}")
async def update_metadata_endpoint(
    doc_id: str,
    payload: MetadataUpdatePayload,
    background_tasks: BackgroundTasks,
):
    output_path: Path | None = None
    try:
        output_path, download_name = update_metadata_by_id(
            doc_id=doc_id,
            title=payload.title,
            author=payload.author,
            subject=payload.subject,
            keywords=payload.keywords,
        )
        background_tasks.add_task(cleanup_files, [output_path])
        return FileResponse(
            path=str(output_path),
            media_type="application/pdf",
            filename=download_name,
        )
    except Exception:
        cleanup_files([output_path])
        raise
