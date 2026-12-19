from pathlib import Path

from fastapi import APIRouter, BackgroundTasks, File, Form, UploadFile
from fastapi.responses import FileResponse

from app.services.signature_service import sign_pdf
from app.utils.cleanup import cleanup_files
from app.utils.file_handler import sanitize_stem, save_upload_file

router = APIRouter(prefix="/pdf", tags=["Signature"])


@router.post("/sign")
async def sign_pdf_endpoint(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    signature: UploadFile = File(...),
    page_number: int = Form(1),
    x_pct: float = Form(0.60),
    y_pct: float = Form(0.78),
    width_pct: float = Form(0.25),
    height_pct: float = Form(0.08),
):
    input_path: Path | None = None
    sig_path: Path | None = None
    output_path: Path | None = None

    try:
        input_path, original_name = await save_upload_file(file, allowed_extensions=(".pdf",))
        sig_path, sig_name = await save_upload_file(
            signature,
            allowed_extensions=(".png", ".jpg", ".jpeg"),
            max_size_mb=10,
        )
        output_path = sign_pdf(
            input_path=input_path,
            original_name=original_name,
            signature_image_path=sig_path,
            signature_image_name=sig_name,
            page_number=page_number,
            x_pct=x_pct,
            y_pct=y_pct,
            width_pct=width_pct,
            height_pct=height_pct,
        )
        stem = sanitize_stem(original_name, fallback="document")

        background_tasks.add_task(cleanup_files, [input_path, sig_path, output_path])
        return FileResponse(
            path=str(output_path),
            media_type="application/pdf",
            filename=f"{stem}_signed.pdf",
        )
    except Exception:
        cleanup_files([input_path, sig_path, output_path])
        raise
