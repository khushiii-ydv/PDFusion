import shutil
import subprocess
from io import BytesIO
from pathlib import Path

import fitz  # PyMuPDF
from fastapi import HTTPException, status
from PIL import Image

from app.config import settings
from app.utils.file_handler import generate_unique_path
from app.utils.validators import validate_pdf_file

GS_SETTINGS = {
    "low": "/printer",    # higher quality, modest reduction
    "medium": "/ebook",   # balanced
    "high": "/screen",    # smallest size
}

IMAGE_PROFILES = {
    "low": {"max_dim": 2000, "quality": 85},
    "medium": {"max_dim": 1400, "quality": 65},
    "high": {"max_dim": 900, "quality": 45},
}


def _find_ghostscript() -> str | None:
    for candidate in ("gswin64c", "gswin32c", "gs"):
        found = shutil.which(candidate)
        if found:
            return found
    return None


def _compress_with_ghostscript(input_path: Path, gs_bin: str, level: str) -> Path:
    output_path = generate_unique_path(settings.output_path, ".pdf", prefix="compressed")
    preset = GS_SETTINGS[level]
    cmd = [
        gs_bin,
        "-sDEVICE=pdfwrite",
        "-dCompatibilityLevel=1.4",
        f"-dPDFSETTINGS={preset}",
        "-dNOPAUSE",
        "-dQUIET",
        "-dBATCH",
        f"-sOutputFile={output_path}",
        str(input_path),
    ]
    result = subprocess.run(cmd, capture_output=True, text=True, timeout=120, check=False)
    if result.returncode != 0 or not output_path.exists():
        output_path.unlink(missing_ok=True)
        raise RuntimeError(result.stderr or "Ghostscript compression failed.")
    return output_path


def _compress_with_pymupdf(input_path: Path, level: str) -> Path:
    profile = IMAGE_PROFILES[level]
    max_dim = profile["max_dim"]
    jpeg_quality = profile["quality"]

    output_path = generate_unique_path(settings.output_path, ".pdf", prefix="compressed")
    doc = fitz.open(str(input_path))
    try:
        processed_xrefs: set[int] = set()
        for page in doc:
            for img_info in page.get_images(full=True):
                xref = img_info[0]
                if xref in processed_xrefs:
                    continue
                processed_xrefs.add(xref)
                try:
                    extracted = doc.extract_image(xref)
                    raw_bytes = extracted.get("image")
                    if not raw_bytes:
                        continue
                    with Image.open(BytesIO(raw_bytes)) as img:
                        if img.mode in ("RGBA", "LA", "P"):
                            bg = Image.new("RGB", img.size, (255, 255, 255))
                            rgba = img.convert("RGBA")
                            bg.paste(rgba, mask=rgba.split()[-1])
                            work = bg
                        else:
                            work = img.convert("RGB")

                        if max(work.size) > max_dim:
                            work.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)

                        buf = BytesIO()
                        work.save(buf, format="JPEG", quality=jpeg_quality, optimize=True)
                        new_bytes = buf.getvalue()

                        if len(new_bytes) < len(raw_bytes):
                            page.replace_image(xref, stream=new_bytes)
                except Exception:
                    continue

        doc.save(
            str(output_path),
            garbage=4,
            deflate=True,
            clean=True,
        )
    finally:
        doc.close()

    return output_path


def compress_pdf(input_path: Path, original_name: str, level: str = "medium") -> dict:
    """
    Compress a PDF at 'low', 'medium', or 'high' strength.
    Uses Ghostscript when available, otherwise falls back to PyMuPDF stream/image optimization.
    Never returns a larger file claiming reduction succeeded.
    """
    validate_pdf_file(input_path, original_name)

    normalized_level = (level or "medium").strip().lower()
    if normalized_level not in GS_SETTINGS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail='Invalid compression level. Use "low", "medium", or "high".',
        )

    original_size = input_path.stat().st_size
    gs_bin = _find_ghostscript()
    engine = "ghostscript" if gs_bin else "pymupdf"

    if gs_bin:
        try:
            candidate_path = _compress_with_ghostscript(input_path, gs_bin, normalized_level)
        except Exception:
            engine = "pymupdf"
            candidate_path = _compress_with_pymupdf(input_path, normalized_level)
    else:
        candidate_path = _compress_with_pymupdf(input_path, normalized_level)

    compressed_size = candidate_path.stat().st_size
    if compressed_size >= original_size:
        # Output was not smaller: keep original bytes and be honest about it
        candidate_path.unlink(missing_ok=True)
        final_path = generate_unique_path(settings.output_path, ".pdf", prefix="compressed")
        shutil.copy2(input_path, final_path)
        return {
            "output_path": final_path,
            "original_size": original_size,
            "compressed_size": original_size,
            "reduction_pct": 0.0,
            "was_reduced": False,
            "engine": engine,
        }

    reduction_pct = round(((original_size - compressed_size) / max(original_size, 1)) * 100.0, 1)
    return {
        "output_path": candidate_path,
        "original_size": original_size,
        "compressed_size": compressed_size,
        "reduction_pct": reduction_pct,
        "was_reduced": True,
        "engine": engine,
    }
