import json
from pathlib import Path

from fastapi import APIRouter, BackgroundTasks, File, Form, HTTPException, UploadFile, status
from fastapi.responses import FileResponse

from app.services.organize_service import add_page_numbers, remove_pages, rotate_pages
from app.services.watermark_service import apply_watermark
from app.utils.cleanup import cleanup_files
from app.utils.file_handler import sanitize_stem, save_upload_file

router = APIRouter(prefix="/pdf", tags=["Organize & Edit PDF"])


@router.post("/remove-pages")
async def remove_pages_endpoint(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    pages: str = Form(...),
):
    input_path: Path | None = None
    output_path: Path | None = None

    try:
        input_path, original_name = await save_upload_file(file, allowed_extensions=(".pdf",))
        output_path = remove_pages(input_path, original_name, pages)
        stem = sanitize_stem(original_name, fallback="document")

        background_tasks.add_task(cleanup_files, [input_path, output_path])
        return FileResponse(
            path=str(output_path),
            media_type="application/pdf",
            filename=f"{stem}_pages_removed.pdf",
        )
    except Exception:
        cleanup_files([input_path, output_path])
        raise


@router.post("/rotate")
async def rotate_pages_endpoint(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    rotations: str = Form(""),
    angle: int = Form(90),
    scope: str = Form("all"),
    pages: str = Form(""),
):
    input_path: Path | None = None
    output_path: Path | None = None

    try:
        input_path, original_name = await save_upload_file(file, allowed_extensions=(".pdf",))

        rotation_map: dict[int, int] | None = None
        if rotations.strip():
            try:
                raw_map = json.loads(rotations)
                if not isinstance(raw_map, dict):
                    raise ValueError("Expected an object mapping page numbers to degrees.")
                rotation_map = {int(k): int(v) for k, v in raw_map.items()}
            except (ValueError, TypeError) as exc:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Invalid rotations payload. Expected JSON object like {\"1\": 90}.",
                ) from exc

        output_path = rotate_pages(
            input_path=input_path,
            original_name=original_name,
            rotations=rotation_map,
            angle=angle,
            scope=scope,
            pages_str=pages,
        )
        stem = sanitize_stem(original_name, fallback="document")

        background_tasks.add_task(cleanup_files, [input_path, output_path])
        return FileResponse(
            path=str(output_path),
            media_type="application/pdf",
            filename=f"{stem}_rotated.pdf",
        )
    except Exception:
        cleanup_files([input_path, output_path])
        raise


@router.post("/page-numbers")
async def add_page_numbers_endpoint(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    start_page: int = Form(1),
    start_number: int = Form(1),
    position: str = Form("bottom-center"),
    font_size: int = Form(11),
    number_format: str = Form("number"),
):
    input_path: Path | None = None
    output_path: Path | None = None

    try:
        input_path, original_name = await save_upload_file(file, allowed_extensions=(".pdf",))
        output_path = add_page_numbers(
            input_path=input_path,
            original_name=original_name,
            start_page=start_page,
            start_number=start_number,
            position=position,
            font_size=font_size,
            number_format=number_format,
        )
        stem = sanitize_stem(original_name, fallback="document")

        background_tasks.add_task(cleanup_files, [input_path, output_path])
        return FileResponse(
            path=str(output_path),
            media_type="application/pdf",
            filename=f"{stem}_numbered.pdf",
        )
    except Exception:
        cleanup_files([input_path, output_path])
        raise


@router.post("/watermark")
async def watermark_endpoint(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    watermark_type: str = Form("text"),
    text: str = Form(""),
    opacity: int = Form(30),
    position: str = Form("center"),
    rotation: float = Form(45),
    page_scope: str = Form("all"),
    pages: str = Form(""),
    image: UploadFile | None = File(None),
):
    input_path: Path | None = None
    image_path: Path | None = None
    image_name = "watermark"
    output_path: Path | None = None

    try:
        input_path, original_name = await save_upload_file(file, allowed_extensions=(".pdf",))

        if watermark_type.strip().lower() == "image" and image is not None and image.filename:
            image_path, image_name = await save_upload_file(
                image,
                allowed_extensions=(".png", ".jpg", ".jpeg"),
                max_size_mb=10,
            )

        output_path = apply_watermark(
            input_path=input_path,
            original_name=original_name,
            watermark_type=watermark_type,
            text=text,
            image_path=image_path,
            image_name=image_name,
            opacity_percent=opacity,
            position=position,
            rotation=rotation,
            page_scope=page_scope,
            pages_str=pages,
        )
        stem = sanitize_stem(original_name, fallback="document")

        background_tasks.add_task(cleanup_files, [input_path, image_path, output_path])
        return FileResponse(
            path=str(output_path),
            media_type="application/pdf",
            filename=f"{stem}_watermarked.pdf",
        )
    except Exception:
        cleanup_files([input_path, image_path, output_path])
        raise
