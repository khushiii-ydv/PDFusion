from pathlib import Path

from fastapi import APIRouter, BackgroundTasks, File, Form, UploadFile
from fastapi.responses import FileResponse

from app.services.split_service import split_pdf
from app.utils.cleanup import cleanup_files
from app.utils.file_handler import save_upload_file

router = APIRouter(prefix="/pdf", tags=["Split PDF"])


@router.post("/split")
async def split_pdf_endpoint(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    mode: str = Form("ranges"),
    ranges: str = Form(""),
):
    input_path: Path | None = None
    output_path: Path | None = None

    try:
        input_path, original_name = await save_upload_file(file, allowed_extensions=(".pdf",))
        output_path, download_name, media_type = split_pdf(
            input_path=input_path,
            original_name=original_name,
            mode=mode,
            ranges_str=ranges,
        )
        background_tasks.add_task(cleanup_files, [input_path, output_path])

        return FileResponse(
            path=str(output_path),
            media_type=media_type,
            filename=download_name,
        )
    except Exception:
        cleanup_files([input_path, output_path])
        raise
