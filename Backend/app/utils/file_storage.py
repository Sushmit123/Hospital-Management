import os
import uuid
from pathlib import Path

from fastapi import HTTPException, UploadFile

from app.core.config import UPLOAD_ROOT

ALLOWED_EXTENSIONS = {".pdf", ".jpg", ".jpeg", ".png"}
ALLOWED_MIME_TYPES = {"application/pdf", "image/jpeg", "image/png"}
MAX_FILE_SIZE = 10 * 1024 * 1024


def ensure_upload_dir():
    UPLOAD_ROOT.mkdir(parents=True, exist_ok=True)


def validate_upload(file: UploadFile) -> None:
    if not file.filename:
        raise HTTPException(status_code=400, detail="File name is required")
    ext = os.path.splitext(file.filename)[1].lower()
    mime_type = (file.content_type or "").lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail="Unsupported file extension")
    if mime_type not in ALLOWED_MIME_TYPES:
        raise HTTPException(status_code=400, detail="Unsupported file MIME type")


def save_upload(file: UploadFile, folder_name: str) -> str:
    ensure_upload_dir()
    validate_upload(file)
    safe_folder = (UPLOAD_ROOT / folder_name).resolve()
    safe_folder.mkdir(parents=True, exist_ok=True)
    unique_name = f"{uuid.uuid4()}{os.path.splitext(file.filename)[1].lower()}"
    target_path = safe_folder / unique_name
    content = file.file.read()
    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="File too large. Maximum size is 10MB")
    target_path.write_bytes(content)
    return str(Path(folder_name) / unique_name).replace('\\', '/')
