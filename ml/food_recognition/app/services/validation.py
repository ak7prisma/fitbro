from fastapi import UploadFile

from app.config import Settings


def validate_upload(file: UploadFile, content: bytes, settings: Settings) -> None:
    content_type = (file.content_type or "").lower()
    if content_type not in settings.allowed_mime_types:
        raise ValueError(
            "Unsupported file type. Allowed: " + ", ".join(sorted(settings.allowed_mime_types))
        )
    if not content:
        raise ValueError("Uploaded file is empty")
    if len(content) > settings.max_upload_bytes:
        max_mb = settings.model_max_upload_mb
        raise ValueError(f"Image exceeds {max_mb} MB limit")

    signatures = (
        (b"\xff\xd8\xff", "image/jpeg"),
        (b"\x89PNG\r\n\x1a\n", "image/png"),
        (b"RIFF", "image/webp"),
    )
    for signature, _ in signatures:
        if content.startswith(signature):
            return
    raise ValueError("File signature does not match a supported image format")
