from pathlib import Path

import fitz  # PyMuPDF

from app.utils.validators import validate_pdf_file


def extract_text_from_pdf(input_path: Path, original_name: str) -> dict:
    """
    Extract readable text from each page of a PDF using PyMuPDF.
    Detects image-only / scanned PDFs when no selectable text exists.
    """
    validate_pdf_file(input_path, original_name)

    doc = fitz.open(str(input_path))
    try:
        page_count = doc.page_count
        sections: list[str] = []
        non_empty_chars = 0

        for idx, page in enumerate(doc, start=1):
            page_text = (page.get_text("text") or "").strip()
            non_empty_chars += len(page_text)
            if page_text:
                sections.append(f"--- Page {idx} ---\n{page_text}")
            else:
                sections.append(f"--- Page {idx} ---\n[No selectable text on this page]")

        is_scanned = non_empty_chars == 0
        combined_text = "" if is_scanned else "\n\n".join(sections)

        return {
            "filename": original_name,
            "page_count": page_count,
            "character_count": non_empty_chars,
            "is_scanned": is_scanned,
            "text": combined_text,
            "message": (
                "No selectable text was found in this PDF. It appears to be a scanned or image-only document (OCR is not currently available)."
                if is_scanned
                else f"Extracted text from {page_count} page{'s' if page_count != 1 else ''}."
            ),
        }
    finally:
        doc.close()
