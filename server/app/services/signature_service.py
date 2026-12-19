from io import BytesIO
from pathlib import Path

from fastapi import HTTPException, status
from PIL import Image
from pypdf import PdfReader, PdfWriter
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen import canvas

from app.config import settings
from app.utils.file_handler import generate_unique_path
from app.utils.validators import validate_image_file, validate_pdf_file


def _prepare_signature_png(image_path: Path) -> BytesIO:
    with Image.open(image_path) as img:
        rgba = img.convert("RGBA")
        out = BytesIO()
        rgba.save(out, format="PNG")
        out.seek(0)
        return out


def sign_pdf(
    input_path: Path,
    original_name: str,
    signature_image_path: Path,
    signature_image_name: str,
    page_number: int = 1,
    x_pct: float = 0.60,
    y_pct: float = 0.78,
    width_pct: float = 0.25,
    height_pct: float = 0.08,
) -> Path:
    """
    Place a visible signature image onto the chosen PDF page.
    Coordinates are normalized [0, 1] fractions from the top-left corner of the page.
    Note: This adds visible signature placement, not cryptographic PKI signing.
    """
    reader = validate_pdf_file(input_path, original_name)
    validate_image_file(signature_image_path, signature_image_name)

    total_pages = len(reader.pages)
    if page_number < 1 or page_number > total_pages:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Page number must be between 1 and {total_pages}.",
        )

    x_pct = max(0.0, min(0.95, float(x_pct)))
    y_pct = max(0.0, min(0.95, float(y_pct)))
    width_pct = max(0.05, min(0.95, float(width_pct)))
    height_pct = max(0.02, min(0.50, float(height_pct)))

    sig_buf = _prepare_signature_png(signature_image_path)
    writer = PdfWriter()

    for idx, page in enumerate(reader.pages, start=1):
        if idx == page_number:
            pw = float(page.mediabox.width)
            ph = float(page.mediabox.height)

            draw_w = pw * width_pct
            draw_h = ph * height_pct
            draw_x = max(0.0, min(pw - draw_w, pw * x_pct))
            # Convert top-left origin percentage into ReportLab bottom-left origin
            draw_y = max(0.0, min(ph - draw_h, ph * (1.0 - y_pct - height_pct)))

            overlay_buf = BytesIO()
            c = canvas.Canvas(overlay_buf, pagesize=(pw, ph))
            c.drawImage(
                ImageReader(sig_buf),
                draw_x,
                draw_y,
                width=draw_w,
                height=draw_h,
                preserveAspectRatio=True,
                anchor="c",
                mask="auto",
            )
            c.save()
            overlay_buf.seek(0)
            overlay_reader = PdfReader(overlay_buf)
            page.merge_page(overlay_reader.pages[0])

        writer.add_page(page)

    output_path = generate_unique_path(settings.output_path, ".pdf", prefix="signed")
    with output_path.open("wb") as out_file:
        writer.write(out_file)

    return output_path
