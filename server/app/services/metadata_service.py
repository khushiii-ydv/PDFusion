import json
import uuid
from pathlib import Path

from fastapi import HTTPException, status
from pypdf import PdfWriter

from app.config import settings
from app.utils.file_handler import generate_unique_path, sanitize_stem
from app.utils.validators import validate_pdf_file

METADATA_DIR = settings.upload_path / "metadata_store"


def _ensure_store_dir() -> Path:
    METADATA_DIR.mkdir(parents=True, exist_ok=True)
    return METADATA_DIR


def _validate_doc_id(doc_id: str) -> str:
    try:
        parsed = uuid.UUID(doc_id)
        return str(parsed)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid document identifier.",
        ) from exc


def store_pdf_for_metadata(temp_path: Path, original_name: str) -> dict:
    """Validate and stage an uploaded PDF for GET/PUT metadata inspection and editing."""
    reader = validate_pdf_file(temp_path, original_name)
    doc_id = str(uuid.uuid4())
    store = _ensure_store_dir()
    pdf_path = store / f"{doc_id}.pdf"
    meta_path = store / f"{doc_id}.json"

    temp_path.replace(pdf_path)
    meta_path.write_text(
        json.dumps({"filename": original_name}),
        encoding="utf-8",
    )

    info = reader.metadata or {}
    return {
        "id": doc_id,
        "filename": original_name,
        "page_count": len(reader.pages),
        "metadata": {
            "title": str(info.get("/Title") or ""),
            "author": str(info.get("/Author") or ""),
            "subject": str(info.get("/Subject") or ""),
            "keywords": str(info.get("/Keywords") or ""),
        },
    }


def _resolve_stored_paths(doc_id: str) -> tuple[Path, Path, str]:
    safe_id = _validate_doc_id(doc_id)
    store = _ensure_store_dir()
    pdf_path = store / f"{safe_id}.pdf"
    meta_path = store / f"{safe_id}.json"

    if not pdf_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found or has expired. Please upload it again.",
        )

    filename = "document.pdf"
    if meta_path.exists():
        try:
            filename = json.loads(meta_path.read_text(encoding="utf-8")).get("filename", filename)
        except Exception:
            pass

    return pdf_path, meta_path, filename


def get_metadata_by_id(doc_id: str) -> dict:
    """Read metadata for a staged PDF document by its UUID."""
    pdf_path, _, filename = _resolve_stored_paths(doc_id)
    reader = validate_pdf_file(pdf_path, filename)
    info = reader.metadata or {}

    return {
        "id": doc_id,
        "filename": filename,
        "page_count": len(reader.pages),
        "metadata": {
            "title": str(info.get("/Title") or ""),
            "author": str(info.get("/Author") or ""),
            "subject": str(info.get("/Subject") or ""),
            "keywords": str(info.get("/Keywords") or ""),
        },
    }


def update_metadata_by_id(
    doc_id: str,
    title: str = "",
    author: str = "",
    subject: str = "",
    keywords: str = "",
) -> tuple[Path, str]:
    """Write updated metadata fields into a copy of the staged PDF and return (output_path, download_name)."""
    pdf_path, _, filename = _resolve_stored_paths(doc_id)
    reader = validate_pdf_file(pdf_path, filename)

    writer = PdfWriter()
    for page in reader.pages:
        writer.add_page(page)

    writer.add_metadata(
        {
            "/Title": (title or "").strip(),
            "/Author": (author or "").strip(),
            "/Subject": (subject or "").strip(),
            "/Keywords": (keywords or "").strip(),
        }
    )

    output_path = generate_unique_path(settings.output_path, ".pdf", prefix="metadata")
    with output_path.open("wb") as out_file:
        writer.write(out_file)

    stem = sanitize_stem(filename, fallback="document")
    return output_path, f"{stem}_metadata.pdf"
