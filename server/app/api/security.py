from pathlib import Path

from fastapi import APIRouter, BackgroundTasks, File, Form, UploadFile
from fastapi.responses import FileResponse

from app.services.security_service import protect_pdf, unlock_pdf
from app.utils.cleanup import cleanup_files
from app.utils.file_handler import sanitize_stem, save_upload_file

router = APIRouter(prefix="/pdf", tags=["Security"])


def _to_bool(value: str | bool) -> bool:
    if isinstance(value, bool):
        return value
    return str(value).strip().lower() in ("true", "1", "yes", "on")


@router.post("/protect")
async def protect_pdf_endpoint(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    password: str = Form(...),
    confirm_password: str = Form(...),
    allow_print: str = Form("true"),
    allow_copy: str = Form("false"),
    allow_modify: str = Form("false"),
):
    input_path: Path | None = None
    output_path: Path | None = None

    try:
        input_path, original_name = await save_upload_file(file, allowed_extensions=(".pdf",))
        output_path = protect_pdf(
            input_path=input_path,
            original_name=original_name,
            password=password,
            confirm_password=confirm_password,
            allow_print=_to_bool(allow_print),
            allow_copy=_to_bool(allow_copy),
            allow_modify=_to_bool(allow_modify),
        )
        stem = sanitize_stem(original_name, fallback="document")

        background_tasks.add_task(cleanup_files, [input_path, output_path])
        return FileResponse(
            path=str(output_path),
            media_type="application/pdf",
            filename=f"{stem}_protected.pdf",
        )
    except Exception:
        cleanup_files([input_path, output_path])
        raise


@router.post("/unlock")
async def unlock_pdf_endpoint(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    password: str = Form(...),
):
    input_path: Path | None = None
    output_path: Path | None = None

    try:
        input_path, original_name = await save_upload_file(file, allowed_extensions=(".pdf",))
        output_path = unlock_pdf(
            input_path=input_path,
            original_name=original_name,
            password=password,
        )
        stem = sanitize_stem(original_name, fallback="document")

        background_tasks.add_task(cleanup_files, [input_path, output_path])
        return FileResponse(
            path=str(output_path),
            media_type="application/pdf",
            filename=f"{stem}_unlocked.pdf",
        )
    except Exception:
        cleanup_files([input_path, output_path])
        raise
