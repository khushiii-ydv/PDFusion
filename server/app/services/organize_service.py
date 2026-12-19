from io import BytesIO
from pathlib import Path

from fastapi import HTTPException, status
from pypdf import PdfReader, PdfWriter
from reportlab.pdfgen import canvas

from app.config import settings
from app.utils.file_handler import generate_unique_path
from app.utils.validators import expand_page_selection, validate_pdf_file


def remove_pages(input_path: Path, original_name: str, pages_str: str) -> Path:
    """Remove specified 1-based pages from a PDF while keeping at least one page."""
    reader = validate_pdf_file(input_path, original_name)
    total_pages = len(reader.pages)
    to_remove = set(expand_page_selection(pages_str, total_pages))

    if len(to_remove) >= total_pages:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot remove every page from the PDF. At least 1 page must remain.",
        )

    writer = PdfWriter()
    for idx, page in enumerate(reader.pages, start=1):
        if idx not in to_remove:
            writer.add_page(page)

    output_path = generate_unique_path(settings.output_path, ".pdf", prefix="removed")
    with output_path.open("wb") as out_file:
        writer.write(out_file)

    return output_path


def rotate_pages(
    input_path: Path,
    original_name: str,
    rotations: dict[int, int] | None = None,
    angle: int = 90,
    scope: str = "all",
    pages_str: str = "",
) -> Path:
    """
    Rotate PDF pages either via explicit per-page rotation map {page_num: degrees}
    or by applying `angle` (90, 180, 270) to all or selected pages.
    """
    reader = validate_pdf_file(input_path, original_name)
    total_pages = len(reader.pages)
    writer = PdfWriter()

    per_page_map: dict[int, int] = {}
    if rotations:
        for page_num, deg in rotations.items():
            if page_num < 1 or page_num > total_pages:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Page {page_num} exceeds total page count ({total_pages}).",
                )
            normalized_deg = deg % 360
            if normalized_deg not in (0, 90, 180, 270):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Invalid rotation angle ({deg}). Use 90, 180, or 270.",
                )
            per_page_map[page_num] = normalized_deg
    else:
        normalized_angle = angle % 360
        if normalized_angle not in (90, 180, 270):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Rotation angle must be 90, 180, or 270 degrees.",
            )
        if scope == "all":
            targets = list(range(1, total_pages + 1))
        elif scope == "selected":
            targets = expand_page_selection(pages_str, total_pages)
        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail='Invalid rotation scope. Use "all" or "selected".',
            )
        for page_num in targets:
            per_page_map[page_num] = normalized_angle

    for idx, page in enumerate(reader.pages, start=1):
        delta = per_page_map.get(idx, 0)
        if delta:
            page.rotate(delta)
        writer.add_page(page)

    output_path = generate_unique_path(settings.output_path, ".pdf", prefix="rotated")
    with output_path.open("wb") as out_file:
        writer.write(out_file)

    return output_path


def _format_page_label(number: int, total_labeled: int, number_format: str) -> str:
    if number_format == "page-n":
        return f"Page {number}"
    if number_format == "n-of-total":
        return f"{number} of {total_labeled}"
    return str(number)


def _create_page_number_overlay(
    width: float,
    height: float,
    label: str,
    position: str,
    font_size: int,
) -> PdfReader:
    buf = BytesIO()
    c = canvas.Canvas(buf, pagesize=(width, height))
    c.setFont("Helvetica", font_size)
    c.setFillColorRGB(0.18, 0.24, 0.2)

    margin_x = 36
    margin_y = 26

    if "top" in position:
        y = height - margin_y - font_size * 0.35
    else:
        y = margin_y

    if "left" in position:
        c.drawString(margin_x, y, label)
    elif "right" in position:
        c.drawRightString(width - margin_x, y, label)
    else:
        c.drawCentredString(width / 2, y, label)

    c.save()
    buf.seek(0)
    return PdfReader(buf)


def add_page_numbers(
    input_path: Path,
    original_name: str,
    start_page: int = 1,
    start_number: int = 1,
    position: str = "bottom-center",
    font_size: int = 11,
    number_format: str = "number",
) -> Path:
    """Stamp formatted page numbers onto a PDF starting at `start_page`."""
    reader = validate_pdf_file(input_path, original_name)
    total_pages = len(reader.pages)

    if start_page < 1 or start_page > total_pages:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Starting page must be between 1 and {total_pages}.",
        )
    if start_number < 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Starting number value cannot be negative.",
        )
    if font_size < 6 or font_size > 72:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Font size must be between 6 and 72 pt.",
        )

    valid_positions = {
        "top-left",
        "top-center",
        "top-right",
        "bottom-left",
        "bottom-center",
        "bottom-right",
    }
    if position not in valid_positions:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid position '{position}'.",
        )

    if number_format not in ("number", "page-n", "n-of-total"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid numbering format '{number_format}'.",
        )

    total_labeled = start_number + (total_pages - start_page)
    writer = PdfWriter()

    current_num = start_number
    for idx, page in enumerate(reader.pages, start=1):
        if idx >= start_page:
            width = float(page.mediabox.width)
            height = float(page.mediabox.height)
            label = _format_page_label(current_num, total_labeled, number_format)
            overlay_reader = _create_page_number_overlay(width, height, label, position, font_size)
            page.merge_page(overlay_reader.pages[0])
            current_num += 1
        writer.add_page(page)

    output_path = generate_unique_path(settings.output_path, ".pdf", prefix="numbered")
    with output_path.open("wb") as out_file:
        writer.write(out_file)

    return output_path
