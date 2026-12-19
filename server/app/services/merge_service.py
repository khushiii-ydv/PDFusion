from pathlib import Path
from typing import Sequence

from fastapi import HTTPException, status
from pypdf import PdfWriter

from app.config import settings
from app.utils.file_handler import generate_unique_path
from app.utils.validators import validate_pdf_file


def merge_pdfs(file_entries: Sequence[tuple[Path, str]]) -> Path:
    """Merge multiple validated PDF files in the provided order into a single output PDF."""
    if len(file_entries) < 2:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please upload at least 2 PDF files to merge.",
        )

    writer = PdfWriter()
    for path, name in file_entries:
        reader = validate_pdf_file(path, name)
        for page in reader.pages:
            writer.add_page(page)

    output_path = generate_unique_path(settings.output_path, ".pdf", prefix="merged")
    with output_path.open("wb") as out_file:
        writer.write(out_file)

    return output_path
