from pathlib import Path
from typing import List

from fastapi import APIRouter, BackgroundTasks, File, Form, HTTPException, UploadFile, status
from fastapi.responses import FileResponse

from app.services.conversion_service import (
    document_to_pdf,
    html_or_markdown_to_pdf,
    images_to_pdf,
    pdf_to_images_zip,
)
from app.services.text_service import extract_text_from_pdf
from app.utils.cleanup import cleanup_files
from app.utils.file_handler import sanitize_stem, save_upload_file

router = APIRouter(prefix="/convert", tags=["Conversions"])
text_router = APIRouter(prefix="/pdf", tags=["Extract Text"])


@router.post("/images-to-pdf")
async def images_to_pdf_endpoint(
    background_tasks: BackgroundTasks,
    files: List[UploadFile] = File(...),
    orientation: str = Form("portrait"),
    margin: str = Form("small"),
    page_size: str = Form("A4"),
):
    if not files:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please upload at least one JPG or PNG image.",
        )

    saved_entries: list[tuple[Path, str]] = []
    temp_paths: list[Path] = []
    output_path: Path | None = None

    try:
        for upload in files:
            path, original_name = await save_upload_file(
                upload,
                allowed_extensions=(".jpg", ".jpeg", ".png"),
            )
            temp_paths.append(path)
            saved_entries.append((path, original_name))

        output_path = images_to_pdf(
            image_entries=saved_entries,
            orientation=orientation,
            margin=margin,
            page_size=page_size,
        )
        background_tasks.add_task(cleanup_files, [*temp_paths, output_path])

        return FileResponse(
            path=str(output_path),
            media_type="application/pdf",
            filename="PDFusion_images.pdf",
        )
    except Exception:
        cleanup_files([*temp_paths, output_path])
        raise


@router.post("/html-to-pdf")
async def html_to_pdf_endpoint(
    background_tasks: BackgroundTasks,
    content: str = Form(...),
    mode: str = Form("markdown"),
    page_size: str = Form("A4"),
    orientation: str = Form("portrait"),
):
    output_path: Path | None = None
    try:
        output_path = html_or_markdown_to_pdf(
            content=content,
            mode=mode,
            page_size=page_size,
            orientation=orientation,
        )
        background_tasks.add_task(cleanup_files, [output_path])

        return FileResponse(
            path=str(output_path),
            media_type="application/pdf",
            filename=f"PDFusion_{mode.lower()}.pdf",
        )
    except Exception:
        cleanup_files([output_path])
        raise


@router.post("/document-to-pdf")
async def document_to_pdf_endpoint(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
):
    input_path: Path | None = None
    output_path: Path | None = None

    try:
        input_path, original_name = await save_upload_file(
            file,
            allowed_extensions=(".docx", ".txt"),
        )
        output_path, engine_used = document_to_pdf(input_path, original_name)
        stem = sanitize_stem(original_name, fallback="document")

        background_tasks.add_task(cleanup_files, [input_path, output_path])
        return FileResponse(
            path=str(output_path),
            media_type="application/pdf",
            filename=f"{stem}.pdf",
            headers={"X-PDFusion-Engine": engine_used},
        )
    except Exception:
        cleanup_files([input_path, output_path])
        raise


@router.post("/pdf-to-images")
async def pdf_to_images_endpoint(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    format: str = Form("png"),
    dpi: int = Form(200),
):
    input_path: Path | None = None
    output_path: Path | None = None

    try:
        input_path, original_name = await save_upload_file(
            file,
            allowed_extensions=(".pdf",),
        )
        output_path, download_name, page_count = pdf_to_images_zip(
            input_path=input_path,
            original_name=original_name,
            image_format=format,
            dpi=dpi,
        )

        background_tasks.add_task(cleanup_files, [input_path, output_path])
        return FileResponse(
            path=str(output_path),
            media_type="application/zip",
            filename=download_name,
            headers={"X-PDFusion-Pages": str(page_count)},
        )
    except Exception:
        cleanup_files([input_path, output_path])
        raise


@text_router.post("/extract-text")
async def extract_text_endpoint(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
):
    input_path: Path | None = None

    try:
        input_path, original_name = await save_upload_file(
            file,
            allowed_extensions=(".pdf",),
        )
        result = extract_text_from_pdf(input_path, original_name)
        background_tasks.add_task(cleanup_files, [input_path])
        return result
    except Exception:
        cleanup_files([input_path])
        raise
