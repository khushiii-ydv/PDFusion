from io import BytesIO
from pathlib import Path

from fastapi import HTTPException, status
from PIL import Image
from pypdf import PdfReader, PdfWriter
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen import canvas

from app.config import settings
from app.utils.file_handler import generate_unique_path
from app.utils.validators import expand_page_selection, validate_image_file, validate_pdf_file


def _resolve_anchor(width: float, height: float, position: str) -> tuple[float, float]:
    margin = 64
    if position == "top-left":
        return margin, height - margin
    if position == "top-right":
        return width - margin, height - margin
    if position == "bottom-left":
        return margin, margin
    if position == "bottom-right":
        return width - margin, margin
    return width / 2, height / 2


def _build_text_overlay(
    width: float,
    height: float,
    text: str,
    opacity: float,
    position: str,
    rotation: float,
    font_size: int = 42,
) -> PdfReader:
    buf = BytesIO()
    c = canvas.Canvas(buf, pagesize=(width, height))
    c.saveState()
    c.setFillColorRGB(0.21, 0.37, 0.27)
    try:
        c.setFillAlpha(opacity)
    except Exception:
        pass

    scaled_font = max(16, min(font_size, int(min(width, height) * 0.12)))
    c.setFont("Helvetica-Bold", scaled_font)

    x, y = _resolve_anchor(width, height, position)
    c.translate(x, y)
    c.rotate(rotation)
    c.drawCentredString(0, -scaled_font / 3, text)
    c.restoreState()
    c.save()
    buf.seek(0)
    return PdfReader(buf)


def _prepare_watermark_image(image_path: Path, opacity: float) -> tuple[BytesIO, int, int]:
    with Image.open(image_path) as img:
        rgba = img.convert("RGBA")
        alpha = rgba.getchannel("A")
        alpha = alpha.point(lambda a: int(a * opacity))
        rgba.putalpha(alpha)
        out = BytesIO()
        rgba.save(out, format="PNG")
        out.seek(0)
        return out, rgba.width, rgba.height


def _build_image_overlay(
    width: float,
    height: float,
    image_path: Path,
    opacity: float,
    position: str,
    rotation: float,
) -> PdfReader:
    img_buf, img_w, img_h = _prepare_watermark_image(image_path, opacity)

    max_draw_w = width * 0.45
    max_draw_h = height * 0.45
    scale = min(max_draw_w / max(img_w, 1), max_draw_h / max(img_h, 1), 1.0)
    draw_w = img_w * scale
    draw_h = img_h * scale

    buf = BytesIO()
    c = canvas.Canvas(buf, pagesize=(width, height))
    c.saveState()

    x, y = _resolve_anchor(width, height, position)
    c.translate(x, y)
    c.rotate(rotation)
    c.drawImage(
        ImageReader(img_buf),
        -draw_w / 2,
        -draw_h / 2,
        width=draw_w,
        height=draw_h,
        mask="auto",
    )
    c.restoreState()
    c.save()
    buf.seek(0)
    return PdfReader(buf)


def apply_watermark(
    input_path: Path,
    original_name: str,
    watermark_type: str = "text",
    text: str = "",
    image_path: Path | None = None,
    image_name: str = "watermark",
    opacity_percent: int = 30,
    position: str = "center",
    rotation: float = 45,
    page_scope: str = "all",
    pages_str: str = "",
) -> Path:
    """Apply a text or image watermark to all or selected pages of a PDF."""
    reader = validate_pdf_file(input_path, original_name)
    total_pages = len(reader.pages)

    wm_type = (watermark_type or "text").strip().lower()
    if wm_type == "text":
        clean_text = (text or "").strip()
        if not clean_text:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Please enter watermark text.",
            )
    elif wm_type == "image":
        if image_path is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Please upload a PNG or JPG watermark image.",
            )
        validate_image_file(image_path, image_name)
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail='Invalid watermark type. Use "text" or "image".',
        )

    if opacity_percent < 5 or opacity_percent > 100:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Opacity must be between 5 and 100 percent.",
        )
    opacity = opacity_percent / 100.0

    valid_positions = {"center", "top-left", "top-right", "bottom-left", "bottom-right"}
    if position not in valid_positions:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid watermark position '{position}'.",
        )

    if page_scope == "all":
        target_pages = set(range(1, total_pages + 1))
    elif page_scope == "selected":
        target_pages = set(expand_page_selection(pages_str, total_pages))
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail='Invalid page scope. Use "all" or "selected".',
        )

    writer = PdfWriter()
    for idx, page in enumerate(reader.pages, start=1):
        if idx in target_pages:
            width = float(page.mediabox.width)
            height = float(page.mediabox.height)
            if wm_type == "text":
                overlay_reader = _build_text_overlay(
                    width, height, clean_text, opacity, position, rotation
                )
            else:
                overlay_reader = _build_image_overlay(
                    width, height, image_path, opacity, position, rotation
                )
            page.merge_page(overlay_reader.pages[0])
        writer.add_page(page)

    output_path = generate_unique_path(settings.output_path, ".pdf", prefix="watermarked")
    with output_path.open("wb") as out_file:
        writer.write(out_file)

    return output_path
