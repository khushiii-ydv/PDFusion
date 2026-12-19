from pathlib import Path
from typing import Iterable


def remove_file_silently(path: Path) -> None:
    """Delete a temporary file if it exists, ignoring filesystem errors."""
    try:
        if path and path.exists() and path.is_file():
            path.unlink()
    except OSError:
        pass


def cleanup_files(paths: Iterable[Path]) -> None:
    """Delete multiple temporary files safely."""
    for path in paths:
        if path is not None:
            remove_file_silently(Path(path))
