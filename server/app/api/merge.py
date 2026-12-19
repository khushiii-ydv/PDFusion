from pathlib import Path
from typing import List

from fastapi import APIRouter, BackgroundTasks, File, HTTPException, UploadFile, status
from fastapi.responses import FileResponse

from app.services.merge_service import merge_pdfs
from app.utils.cleanup import cleanup_files
from app.utils.file_handler import save_upload_file

router = APIRouter(prefix="/pdf", tags=["Merge PDF"])


@router.post("/merge")
async def merge_pdf_endpoint(
    background_tasks: BackgroundTasks,
    files: List[UploadFile] = File(...),
):
    if len(files) < 2:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please upload at least 2 PDF files to merge.",
        )

    saved_entries: list[tuple[Path, str]] = []
    temp_paths: list[Path] = []
    output_path: Path | None = None

    try:
        for upload in files:
            path, original_name = await save_upload_file(upload, allowed_extensions=(".pdf",))
            temp_paths.append(path)
            saved_entries.append((path, original_name))

        output_path = merge_pdfs(saved_entries)
        background_tasks.add_task(cleanup_files, [*temp_paths, output_path])

        return FileResponse(
            path=str(output_path),
            media_type="application/pdf",
            filename="PDFusion_merged.pdf",
        )
    except Exception:
        cleanup_files([*temp_paths, output_path])
        raise
