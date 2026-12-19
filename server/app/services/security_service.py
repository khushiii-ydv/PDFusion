from pathlib import Path

from fastapi import HTTPException, status
from pypdf import PdfReader, PdfWriter
from pypdf.constants import UserAccessPermissions
from pypdf.errors import PdfReadError

from app.config import settings
from app.utils.file_handler import generate_unique_path
from app.utils.validators import validate_pdf_file


def protect_pdf(
    input_path: Path,
    original_name: str,
    password: str,
    confirm_password: str,
    allow_print: bool = True,
    allow_copy: bool = False,
    allow_modify: bool = False,
) -> Path:
    """
    Encrypt a PDF with AES-256 and apply user access permission flags.
    Passwords are never logged.
    """
    if not password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please enter an encryption password.",
        )
    if password != confirm_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password and confirmation password do not match.",
        )

    reader = validate_pdf_file(input_path, original_name)
    writer = PdfWriter()
    for page in reader.pages:
        writer.add_page(page)

    if reader.metadata:
        writer.add_metadata(dict(reader.metadata))

    permissions = 0
    if allow_print:
        permissions |= int(UserAccessPermissions.PRINT) | int(
            UserAccessPermissions.PRINT_TO_REPRESENTATION
        )
    if allow_copy:
        permissions |= int(UserAccessPermissions.EXTRACT) | int(
            UserAccessPermissions.EXTRACT_TEXT_AND_GRAPHICS
        )
    if allow_modify:
        permissions |= (
            int(UserAccessPermissions.MODIFY)
            | int(UserAccessPermissions.ADD_OR_MODIFY)
            | int(UserAccessPermissions.FILL_FORM_FIELDS)
            | int(UserAccessPermissions.ASSEMBLE_DOC)
        )

    writer.encrypt(
        user_password=password,
        owner_password=password,
        permissions_flag=permissions,
        algorithm="AES-256",
    )

    output_path = generate_unique_path(settings.output_path, ".pdf", prefix="protected")
    with output_path.open("wb") as out_file:
        writer.write(out_file)

    return output_path


def unlock_pdf(input_path: Path, original_name: str, password: str) -> Path:
    """
    Decrypt a password-protected PDF using the valid user/owner password.
    Never logs passwords and never attempts password cracking.
    """
    if not password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please provide the current PDF password.",
        )

    try:
        with input_path.open("rb") as f:
            header = f.read(5)
    except OSError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f'Unable to read "{original_name}".',
        ) from exc

    if header != b"%PDF-":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f'"{original_name}" is not a valid PDF file.',
        )

    try:
        reader = PdfReader(str(input_path))
    except (PdfReadError, Exception) as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f'"{original_name}" is corrupted or unreadable.',
        ) from exc

    if not reader.is_encrypted:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This PDF is not password-protected.",
        )

    decrypt_status = reader.decrypt(password)
    if decrypt_status == 0:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect password. Unable to unlock this PDF.",
        )

    writer = PdfWriter()
    for page in reader.pages:
        writer.add_page(page)

    if reader.metadata:
        writer.add_metadata(dict(reader.metadata))

    output_path = generate_unique_path(settings.output_path, ".pdf", prefix="unlocked")
    with output_path.open("wb") as out_file:
        writer.write(out_file)

    return output_path
