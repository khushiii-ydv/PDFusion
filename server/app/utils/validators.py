import re
from pathlib import Path

from fastapi import HTTPException, status
from pypdf import PdfReader
from pypdf.errors import PdfReadError

PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"
JPEG_SIGNATURE = b"\xff\xd8\xff"


def validate_pdf_file(path: Path, filename: str = "PDF") -> PdfReader:
    """Validate PDF magic bytes and ensure the document can be read and is not encrypted."""
    try:
        with path.open("rb") as f:
            header = f.read(5)
    except OSError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f'Unable to read "{filename}".',
        ) from exc

    if header != b"%PDF-":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f'"{filename}" is not a valid PDF file.',
        )

    try:
        reader = PdfReader(str(path))
    except (PdfReadError, Exception) as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f'"{filename}" is corrupted or unreadable.',
        ) from exc

    if reader.is_encrypted:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f'"{filename}" is password-protected. Please unlock it first.',
        )

    if len(reader.pages) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f'"{filename}" contains no pages.',
        )

    return reader


def validate_image_file(path: Path, filename: str = "image") -> None:
    """Validate PNG or JPEG magic bytes."""
    try:
        with path.open("rb") as f:
            header = f.read(8)
    except OSError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f'Unable to read "{filename}".',
        ) from exc

    if not (header.startswith(PNG_SIGNATURE) or header.startswith(JPEG_SIGNATURE)):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f'"{filename}" is not a valid JPG or PNG image.',
        )


def validate_docx_file(path: Path, filename: str = "document.docx") -> None:
    """Validate DOCX zip container magic bytes."""
    try:
        with path.open("rb") as f:
            header = f.read(4)
    except OSError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f'Unable to read "{filename}".',
        ) from exc

    if not header.startswith(b"PK\x03\x04"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f'"{filename}" is not a valid Word (.docx) document.',
        )


def parse_page_ranges(range_str: str, total_pages: int) -> list[tuple[int, int]]:
    """
    Parse a page-range string like '1-3, 5, 7-9' into inclusive 1-based (start, end) tuples.
    Raises HTTPException(400) for invalid syntax or out-of-range page numbers.
    """
    raw = (range_str or "").strip()
    if not raw:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please provide at least one page or page range (e.g. 1-3, 5).",
        )

    ranges: list[tuple[int, int]] = []
    parts = [part.strip() for part in raw.split(",") if part.strip()]
    if not parts:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid page range specification.",
        )

    for part in parts:
        single_match = re.fullmatch(r"\d+", part)
        range_match = re.fullmatch(r"(\d+)\s*-\s*(\d+)", part)

        if single_match:
            page = int(part)
            start = end = page
        elif range_match:
            start = int(range_match.group(1))
            end = int(range_match.group(2))
        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f'Invalid range token "{part}". Use formats like "1-3, 5, 7-9".',
            )

        if start < 1 or end < 1:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f'Page numbers must be at least 1 (got "{part}").',
            )
        if start > end:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f'Invalid range "{part}": start page cannot be greater than end page.',
            )
        if end > total_pages:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f'Page range "{part}" exceeds total page count ({total_pages}).',
            )

        ranges.append((start, end))

    return ranges


def expand_page_selection(range_str: str, total_pages: int) -> list[int]:
    """Expand a page-range string into a sorted list of unique 1-based page numbers."""
    ranges = parse_page_ranges(range_str, total_pages)
    pages: set[int] = set()
    for start, end in ranges:
        pages.update(range(start, end + 1))
    return sorted(pages)
