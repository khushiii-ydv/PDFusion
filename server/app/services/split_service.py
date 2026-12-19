import zipfile
from io import BytesIO
from pathlib import Path

from fastapi import HTTPException, status
from pypdf import PdfWriter

from app.config import settings
from app.utils.file_handler import generate_unique_path, sanitize_stem
from app.utils.validators import parse_page_ranges, validate_pdf_file


def split_pdf(
    input_path: Path,
    original_name: str,
    mode: str = "ranges",
    ranges_str: str = "",
) -> tuple[Path, str, str]:
    """
    Split a PDF either by custom page ranges (e.g. '1-3, 5, 7-9') or into individual pages.
    Returns (output_path, download_filename, media_type).
    If only a single range is produced, returns a PDF directly; otherwise packages outputs in a ZIP.
    """
    reader = validate_pdf_file(input_path, original_name)
    total_pages = len(reader.pages)
    stem = sanitize_stem(original_name, fallback="document")

    normalized_mode = (mode or "ranges").strip().lower()
    if normalized_mode == "every":
        groups = [(i, i) for i in range(1, total_pages + 1)]
    elif normalized_mode == "ranges":
        groups = parse_page_ranges(ranges_str, total_pages)
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail='Invalid split mode. Use "ranges" or "every".',
        )

    # Single range group -> return a PDF directly
    if len(groups) == 1:
        start, end = groups[0]
        writer = PdfWriter()
        for page_num in range(start, end + 1):
            writer.add_page(reader.pages[page_num - 1])
        output_path = generate_unique_path(settings.output_path, ".pdf", prefix="split")
        with output_path.open("wb") as out_file:
            writer.write(out_file)
        label = f"page_{start}" if start == end else f"pages_{start}-{end}"
        return output_path, f"{stem}_{label}.pdf", "application/pdf"

    # Multiple outputs -> package into a ZIP archive
    output_path = generate_unique_path(settings.output_path, ".zip", prefix="split")
    with zipfile.ZipFile(output_path, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        for idx, (start, end) in enumerate(groups, start=1):
            writer = PdfWriter()
            for page_num in range(start, end + 1):
                writer.add_page(reader.pages[page_num - 1])
            buf = BytesIO()
            writer.write(buf)
            if normalized_mode == "every":
                member_name = f"{stem}_page_{start}.pdf"
            else:
                label = f"p{start}" if start == end else f"p{start}-{end}"
                member_name = f"{stem}_part{idx}_{label}.pdf"
            archive.writestr(member_name, buf.getvalue())

    return output_path, f"{stem}_split.zip", "application/zip"
