import re
import uuid
from pathlib import Path

from fastapi import HTTPException, UploadFile, status

from app.config import settings


def sanitize_stem(filename: str | None, fallback: str = "document") -> str:
    """Extract a safe filename stem without directory traversal or unsafe characters."""
    if not filename:
        return fallback
    stem = Path(filename).stem
    cleaned = re.sub(r"[^A-Za-z0-9._-]+", "_", stem).strip("._-")
    return cleaned[:80] if cleaned else fallback


def generate_unique_path(base_dir: Path, extension: str, prefix: str = "pdfusion") -> Path:
    """Generate a unique file path inside base_dir."""
    ext = extension if extension.startswith(".") else f".{extension}"
    filename = f"{prefix}_{uuid.uuid4().hex}{ext}"
    return base_dir / filename


async def save_upload_file(
    upload: UploadFile,
    destination_dir: Path | None = None,
    allowed_extensions: tuple[str, ...] = (".pdf",),
    max_size_mb: int | None = None,
) -> tuple[Path, str]:
    """Read and save an UploadFile safely while enforcing extension and size limits."""
    target_dir = destination_dir or settings.upload_path
    target_dir.mkdir(parents=True, exist_ok=True)

    original_name = upload.filename or "upload"
    suffix = Path(original_name).suffix.lower()

    if allowed_extensions and suffix not in allowed_extensions:
        allowed_str = ", ".join(allowed_extensions)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f'Unsupported file type "{suffix or "unknown"}". Allowed: {allowed_str}.',
        )

    limit_mb = max_size_mb if max_size_mb is not None else settings.max_file_size_mb
    max_bytes = limit_mb * 1024 * 1024

    output_path = generate_unique_path(target_dir, suffix or ".bin", prefix="upload")
    total_bytes = 0

    try:
        with output_path.open("wb") as out_file:
            while True:
                chunk = await upload.read(1024 * 1024)
                if not chunk:
                    break
                total_bytes += len(chunk)
                if total_bytes > max_bytes:
                    raise HTTPException(
                        status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                        detail=f'"{original_name}" exceeds the {limit_mb} MB limit.',
                    )
                out_file.write(chunk)
    except HTTPException:
        if output_path.exists():
            output_path.unlink(missing_ok=True)
        raise
    except Exception as exc:
        if output_path.exists():
            output_path.unlink(missing_ok=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to save uploaded file.",
        ) from exc
    finally:
        await upload.close()

    if total_bytes == 0:
        output_path.unlink(missing_ok=True)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f'"{original_name}" is empty (0 bytes).',
        )

    return output_path, original_name
