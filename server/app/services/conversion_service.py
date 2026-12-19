import html
import re
import shutil
import subprocess
import tempfile
import zipfile
from io import BytesIO
from pathlib import Path
from typing import Sequence

import bleach
import fitz  # PyMuPDF
import markdown as md_lib
from docx import Document as DocxDocument
from fastapi import HTTPException, status
from PIL import Image, ImageOps
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, LEGAL, LETTER, landscape, portrait
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen import canvas
from reportlab.platypus import (
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)
from xhtml2pdf import pisa

from app.config import settings
from app.utils.file_handler import generate_unique_path, sanitize_stem
from app.utils.validators import (
    validate_docx_file,
    validate_image_file,
    validate_pdf_file,
)

PAGE_SIZES = {
    "A4": A4,
    "LETTER": LETTER,
    "LEGAL": LEGAL,
}

MARGIN_PT = {
    "none": 0,
    "small": 24,
    "medium": 48,
}

ALLOWED_HTML_TAGS = [
    "h1", "h2", "h3", "h4", "h5", "h6",
    "p", "br", "hr", "blockquote", "pre", "code",
    "ul", "ol", "li", "dl", "dt", "dd",
    "strong", "b", "em", "i", "u", "s", "del", "sub", "sup", "span", "div",
    "a", "table", "thead", "tbody", "tfoot", "tr", "th", "td",
]

ALLOWED_HTML_ATTRS = {
    "a": ["href", "title"],
    "th": ["colspan", "rowspan", "align"],
    "td": ["colspan", "rowspan", "align"],
    "ol": ["start"],
}

ALLOWED_PROTOCOLS = ["http", "https", "mailto"]


def _resolve_pagesize(page_size: str = "A4", orientation: str = "portrait"):
    base = PAGE_SIZES.get((page_size or "A4").upper(), A4)
    orient = (orientation or "portrait").strip().lower()
    if orient == "landscape":
        return landscape(base)
    if orient == "portrait":
        return portrait(base)
    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail='Invalid orientation. Use "portrait" or "landscape".',
    )


def _block_external_links(uri: str, _rel: str | None) -> str:
    """Strictly block external and local filesystem resource loading during HTML->PDF rendering."""
    raise ValueError(f"External resource loading is disabled for security: {uri}")


def images_to_pdf(
    image_entries: Sequence[tuple[Path, str]],
    orientation: str = "portrait",
    margin: str = "small",
    page_size: str = "A4",
) -> Path:
    """Combine one or more JPG/PNG images into a single PDF document."""
    if not image_entries:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please upload at least one JPG or PNG image.",
        )

    margin_key = (margin or "small").strip().lower()
    if margin_key not in MARGIN_PT:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail='Invalid margin option. Use "none", "small", or "medium".',
        )

    pad = MARGIN_PT[margin_key]
    pw, ph = _resolve_pagesize(page_size, orientation)
    avail_w = max(1.0, pw - 2 * pad)
    avail_h = max(1.0, ph - 2 * pad)

    output_path = generate_unique_path(settings.output_path, ".pdf", prefix="images")
    c = canvas.Canvas(str(output_path), pagesize=(pw, ph))

    for path, name in image_entries:
        validate_image_file(path, name)
        try:
            with Image.open(path) as img:
                oriented = ImageOps.exif_transpose(img)
                if oriented.mode in ("RGBA", "LA", "P"):
                    bg = Image.new("RGB", oriented.size, (255, 255, 255))
                    rgba = oriented.convert("RGBA")
                    bg.paste(rgba, mask=rgba.split()[-1])
                    rgb = bg
                else:
                    rgb = oriented.convert("RGB")

                iw, ih = rgb.size
                scale = min(avail_w / max(iw, 1), avail_h / max(ih, 1))
                draw_w = iw * scale
                draw_h = ih * scale
                x = (pw - draw_w) / 2
                y = (ph - draw_h) / 2

                buf = BytesIO()
                rgb.save(buf, format="JPEG", quality=92)
                buf.seek(0)
                c.drawImage(ImageReader(buf), x, y, width=draw_w, height=draw_h)
                c.showPage()
        except HTTPException:
            output_path.unlink(missing_ok=True)
            raise
        except Exception as exc:
            output_path.unlink(missing_ok=True)
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f'Failed to process image "{name}".',
            ) from exc

    c.save()
    return output_path


def html_or_markdown_to_pdf(
    content: str,
    mode: str = "markdown",
    page_size: str = "A4",
    orientation: str = "portrait",
) -> Path:
    """Sanitize HTML or convert Markdown to sanitized HTML and render it to a PDF."""
    raw = (content or "").strip()
    if not raw:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please provide HTML or Markdown content to convert.",
        )

    normalized_mode = (mode or "markdown").strip().lower()
    if normalized_mode == "markdown":
        body_html = md_lib.markdown(raw, extensions=["tables", "fenced_code", "sane_lists"])
    elif normalized_mode == "html":
        body_html = raw
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail='Invalid mode. Use "markdown" or "html".',
        )

    # Remove dangerous container tags along with their inner content before bleach sanitization
    body_html = re.sub(
        r"<\s*(script|style|iframe|object|embed|svg)\b[^>]*>.*?<\s*/\s*\1\s*>",
        "",
        body_html,
        flags=re.IGNORECASE | re.DOTALL,
    )

    sanitized_body = bleach.clean(
        body_html,
        tags=ALLOWED_HTML_TAGS,
        attributes=ALLOWED_HTML_ATTRS,
        protocols=ALLOWED_PROTOCOLS,
        strip=True,
    )

    page_token = (page_size or "A4").upper()
    if page_token not in PAGE_SIZES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail='Invalid page size. Use "A4", "Letter", or "Legal".',
        )
    orient_token = (orientation or "portrait").strip().lower()
    if orient_token not in ("portrait", "landscape"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail='Invalid orientation. Use "portrait" or "landscape".',
        )

    css_page_size = page_token.capitalize() if page_token != "A4" else "A4"
    full_html = f"""<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  @page {{
    size: {css_page_size} {orient_token};
    margin: 0.7in;
  }}
  body {{
    font-family: Helvetica, Arial, sans-serif;
    font-size: 11pt;
    line-height: 1.5;
    color: #1f2e25;
  }}
  h1, h2, h3, h4 {{
    color: #355e46;
    margin-top: 14pt;
    margin-bottom: 6pt;
  }}
  h1 {{ font-size: 20pt; border-bottom: 1px solid #d5e0d2; padding-bottom: 4pt; }}
  h2 {{ font-size: 15pt; }}
  h3 {{ font-size: 12.5pt; }}
  p {{ margin: 0 0 8pt 0; }}
  a {{ color: #355e46; text-decoration: underline; }}
  blockquote {{
    border-left: 3px solid #789477;
    padding: 4pt 10pt;
    color: #4a5a50;
    background-color: #faf9f4;
    margin: 8pt 0;
  }}
  pre, code {{
    font-family: Courier, monospace;
    background-color: #f2f4ee;
    font-size: 9.5pt;
  }}
  pre {{ padding: 8pt; border: 1px solid #dce5d8; }}
  table {{
    border-collapse: collapse;
    width: 100%;
    margin: 10pt 0;
  }}
  th, td {{
    border: 1px solid #c9d6c5;
    padding: 5pt 8pt;
    text-align: left;
    font-size: 10pt;
  }}
  th {{
    background-color: #e8efe5;
    color: #355e46;
    font-weight: bold;
  }}
  ul, ol {{ margin: 6pt 0 8pt 18pt; }}
</style>
</head>
<body>
{sanitized_body}
</body>
</html>"""

    output_path = generate_unique_path(settings.output_path, ".pdf", prefix="htmlpdf")

    try:
        with output_path.open("wb") as out_file:
            pisa_status = pisa.CreatePDF(
                src=full_html,
                dest=out_file,
                encoding="utf-8",
                link_callback=_block_external_links,
            )
        if pisa_status.err:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Failed to render HTML/Markdown content into PDF.",
            )
    except HTTPException:
        output_path.unlink(missing_ok=True)
        raise
    except Exception as exc:
        output_path.unlink(missing_ok=True)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid HTML/Markdown content or unsupported resource reference.",
        ) from exc

    return output_path


def _find_libreoffice() -> str | None:
    for candidate in ("soffice", "libreoffice"):
        found = shutil.which(candidate)
        if found:
            return found
    windows_path = Path(r"C:\Program Files\LibreOffice\program\soffice.exe")
    if windows_path.exists():
        return str(windows_path)
    return None


def _convert_docx_with_libreoffice(input_path: Path, soffice_bin: str) -> Path:
    with tempfile.TemporaryDirectory(prefix="pdfusion_lo_") as tmp_dir:
        cmd = [
            soffice_bin,
            "--headless",
            "--convert-to",
            "pdf",
            "--outdir",
            tmp_dir,
            str(input_path),
        ]
        result = subprocess.run(cmd, capture_output=True, text=True, timeout=60, check=False)
        if result.returncode != 0:
            raise RuntimeError(result.stderr or "LibreOffice conversion failed.")
        generated = list(Path(tmp_dir).glob("*.pdf"))
        if not generated:
            raise RuntimeError("LibreOffice did not produce a PDF file.")
        output_path = generate_unique_path(settings.output_path, ".pdf", prefix="docx")
        shutil.copy2(generated[0], output_path)
        return output_path


def _docx_paragraph_to_markup(para) -> str:
    parts = []
    for run in para.runs:
        text = html.escape(run.text or "")
        if not text:
            continue
        if run.bold:
            text = f"<b>{text}</b>"
        if run.italic:
            text = f"<i>{text}</i>"
        if run.underline:
            text = f"<u>{text}</u>"
        parts.append(text)
    return "".join(parts) or html.escape(para.text or "")


def _convert_docx_with_reportlab(input_path: Path) -> Path:
    doc = DocxDocument(str(input_path))
    output_path = generate_unique_path(settings.output_path, ".pdf", prefix="docx")

    pdf = SimpleDocTemplate(
        str(output_path),
        pagesize=A4,
        leftMargin=0.75 * inch,
        rightMargin=0.75 * inch,
        topMargin=0.75 * inch,
        bottomMargin=0.75 * inch,
    )
    styles = getSampleStyleSheet()
    body_style = ParagraphStyle(
        "PDFusionBody",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=10.5,
        leading=15,
        spaceAfter=6,
        textColor=colors.HexColor("#1f2e25"),
    )
    h1_style = ParagraphStyle(
        "PDFusionH1",
        parent=styles["Heading1"],
        fontName="Helvetica-Bold",
        fontSize=18,
        leading=22,
        spaceBefore=12,
        spaceAfter=6,
        textColor=colors.HexColor("#355e46"),
    )
    h2_style = ParagraphStyle(
        "PDFusionH2",
        parent=styles["Heading2"],
        fontName="Helvetica-Bold",
        fontSize=14,
        leading=18,
        spaceBefore=10,
        spaceAfter=4,
        textColor=colors.HexColor("#355e46"),
    )
    h3_style = ParagraphStyle(
        "PDFusionH3",
        parent=styles["Heading3"],
        fontName="Helvetica-Bold",
        fontSize=12,
        leading=15,
        spaceBefore=8,
        spaceAfter=4,
        textColor=colors.HexColor("#355e46"),
    )

    story = []
    for para in doc.paragraphs:
        raw_text = (para.text or "").strip()
        if not raw_text:
            story.append(Spacer(1, 6))
            continue

        style_name = (para.style.name or "").lower() if para.style else ""
        markup = _docx_paragraph_to_markup(para).replace("\n", "<br/>")
        if "heading 1" in style_name or style_name == "title":
            story.append(Paragraph(markup, h1_style))
        elif "heading 2" in style_name:
            story.append(Paragraph(markup, h2_style))
        elif "heading" in style_name:
            story.append(Paragraph(markup, h3_style))
        elif "list" in style_name:
            story.append(Paragraph(f"&bull;&nbsp;&nbsp;{markup}", body_style))
        else:
            story.append(Paragraph(markup, body_style))

    for tbl in doc.tables:
        data = []
        for row in tbl.rows:
            data.append([Paragraph(html.escape(cell.text.strip()), body_style) for cell in row.cells])
        if not data:
            continue
        col_count = max(len(r) for r in data)
        usable_w = A4[0] - 1.5 * inch
        table = Table(data, colWidths=[usable_w / col_count] * col_count, repeatRows=1)
        table.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#e8efe5")),
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#c9d6c5")),
                    ("VALIGN", (0, 0), (-1, -1), "TOP"),
                    ("PADDING", (0, 0), (-1, -1), 5),
                ]
            )
        )
        story.append(Spacer(1, 8))
        story.append(table)
        story.append(Spacer(1, 8))

    if not story:
        story.append(Paragraph("(Empty Word document)", body_style))

    pdf.build(story)
    return output_path


def _convert_txt_to_pdf(input_path: Path) -> Path:
    try:
        raw_text = input_path.read_text(encoding="utf-8")
    except UnicodeDecodeError:
        raw_text = input_path.read_text(encoding="latin-1", errors="replace")

    output_path = generate_unique_path(settings.output_path, ".pdf", prefix="txt")
    pdf = SimpleDocTemplate(
        str(output_path),
        pagesize=A4,
        leftMargin=0.7 * inch,
        rightMargin=0.7 * inch,
        topMargin=0.7 * inch,
        bottomMargin=0.7 * inch,
    )
    styles = getSampleStyleSheet()
    text_style = ParagraphStyle(
        "PDFusionTxt",
        parent=styles["Normal"],
        fontName="Courier",
        fontSize=9.5,
        leading=13.5,
        spaceAfter=4,
        textColor=colors.HexColor("#1f2e25"),
    )

    story = []
    for line in raw_text.splitlines():
        if not line.strip():
            story.append(Spacer(1, 8))
        else:
            escaped = html.escape(line).replace("  ", "&nbsp;&nbsp;")
            story.append(Paragraph(escaped, text_style))

    if not story:
        story.append(Paragraph("(Empty text file)", text_style))

    pdf.build(story)
    return output_path


def document_to_pdf(input_path: Path, original_name: str) -> tuple[Path, str]:
    """
    Convert a .docx or .txt file to PDF.
    Returns (output_path, engine_used).
    """
    suffix = Path(original_name).suffix.lower()
    if suffix == ".txt":
        return _convert_txt_to_pdf(input_path), "reportlab"

    if suffix == ".docx":
        validate_docx_file(input_path, original_name)
        soffice = _find_libreoffice()
        if soffice:
            try:
                return _convert_docx_with_libreoffice(input_path, soffice), "libreoffice"
            except Exception:
                # Fall back to python-docx + ReportLab if headless LibreOffice fails
                pass
        try:
            return _convert_docx_with_reportlab(input_path), "python-docx"
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f'Failed to convert Word document "{original_name}".',
            ) from exc

    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail='Unsupported document format. Upload a ".docx" or ".txt" file.',
    )


def pdf_to_images_zip(
    input_path: Path,
    original_name: str,
    image_format: str = "png",
    dpi: int = 200,
) -> tuple[Path, str, int]:
    """
    Render every PDF page as PNG or JPG using PyMuPDF and package all images into a ZIP archive.
    Returns (zip_path, download_filename, page_count).
    """
    validate_pdf_file(input_path, original_name)

    fmt = (image_format or "png").strip().lower()
    if fmt == "jpeg":
        fmt = "jpg"
    if fmt not in ("png", "jpg"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail='Invalid output image format. Use "png" or "jpg".',
        )

    if dpi < 72 or dpi > 400:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Resolution (DPI) must be between 72 and 400.",
        )

    stem = sanitize_stem(original_name, fallback="document")
    zoom = dpi / 72.0
    matrix = fitz.Matrix(zoom, zoom)

    zip_path = generate_unique_path(settings.output_path, ".zip", prefix="pdf_images")
    doc = fitz.open(str(input_path))
    try:
        page_count = doc.page_count
        with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED) as archive:
            for idx, page in enumerate(doc, start=1):
                pix = page.get_pixmap(matrix=matrix, alpha=False)
                if fmt == "png":
                    img_bytes = pix.tobytes("png")
                else:
                    img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
                    buf = BytesIO()
                    img.save(buf, format="JPEG", quality=90)
                    img_bytes = buf.getvalue()
                archive.writestr(f"{stem}_page_{idx}.{fmt}", img_bytes)
    finally:
        doc.close()

    return zip_path, f"{stem}_{fmt}_{dpi}dpi.zip", page_count
