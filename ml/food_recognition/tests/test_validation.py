import io

import pytest
from fastapi import UploadFile
from PIL import Image
from starlette.datastructures import Headers

from app.config import Settings
from app.services.validation import validate_upload


def _jpeg_bytes() -> bytes:
    image = Image.new("RGB", (32, 32), (255, 0, 0))
    buf = io.BytesIO()
    image.save(buf, format="JPEG")
    return buf.getvalue()


def _upload(content_type: str, filename: str = "x.jpg") -> UploadFile:
    return UploadFile(filename=filename, file=io.BytesIO(b""), headers=Headers({"content-type": content_type}))


def test_validate_upload_accepts_jpeg() -> None:
    settings = Settings()
    validate_upload(_upload("image/jpeg"), _jpeg_bytes(), settings)


def test_validate_upload_rejects_bad_type() -> None:
    settings = Settings()
    with pytest.raises(ValueError):
        validate_upload(_upload("text/plain", "x.txt"), b"hello", settings)


def test_validate_upload_rejects_empty() -> None:
    settings = Settings()
    with pytest.raises(ValueError):
        validate_upload(_upload("image/jpeg"), b"", settings)


def test_validate_upload_rejects_large_file() -> None:
    settings = Settings()
    object.__setattr__(settings, "model_max_upload_mb", 0)
    with pytest.raises(ValueError):
        validate_upload(_upload("image/jpeg"), _jpeg_bytes(), settings)
