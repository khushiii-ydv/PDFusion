from pathlib import Path

from fastapi import APIRouter, BackgroundTasks, File, Form, UploadFile
from fastapi.responses import FileResponse

from app.services.compression_service import compress_pdf
from app.utils.cleanup import cleanup_files
from app.utils.file_handler import sanitize_stem, save_upload_file

router = APIRouter(prefix="/pdf", tags=["Optimize PDF"])


@router.post("/compress")
async def compress_pdf_endpoint(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    level: str = Form("medium"),
):
    input_path: Path | None = None
    output_path: Path | None = None

    try:
        input_path, original_name = await save_upload_file(file, allowed_extensions=(".pdf",))
        stats = compress_pdf(input_path, original_name, level=level)
        output_path = stats["output_path"]
        stem = sanitize_stem(original_name, fallback="document")

        background_tasks.add_task(cleanup_files, [input_path, output_path])
        return FileResponse(
            path=str(output_path),
            media_type="application/pdf",
            filename=f"{stem}_compressed.pdf",
            headers={
                "X-PDFusion-Original-Size": str(stats["original_size"]),
                "X-PDFusion-Compressed-Size": str(stats["compressed_size"]),
                "X-PDFusion-Reduction-Pct": str(stats["reduction_pct"]),
                "X-PDFusion-Was-Reduced": "true" if stats["was_reduced"] else "false",
                "X-PDFusion-Engine": stats["engine"],
            },
        )
    except Exception:
        cleanup_files([input_path, output_path])
        raise
