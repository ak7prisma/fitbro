from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "fitbro-food-recognition"
    app_env: str = "development"
    host: str = "0.0.0.0"
    port: int = 8001
    log_level: str = "info"

    internal_service_secret: str = Field(default="", alias="INTERNAL_SERVICE_SECRET")

    model_repo_id: str = "wuriyanto/yolo8-indonesian-food-detection-v1"
    model_filename: str = "model.pt"
    model_path: str = "models/indonesian_food_yolov8n.pt"
    model_device: str = "cpu"
    model_confidence: float = 0.25
    model_image_size: int = 640
    model_max_upload_mb: int = 10
    model_allowed_mime_types: str = "image/jpeg,image/png,image/webp"
    model_warmup: bool = False

    @property
    def base_dir(self) -> Path:
        return Path(__file__).resolve().parents[1]

    @property
    def resolved_model_path(self) -> Path:
        path = Path(self.model_path)
        if path.is_absolute():
            return path
        return self.base_dir / path

    @property
    def allowed_mime_types(self) -> set[str]:
        return {m.strip().lower() for m in self.model_allowed_mime_types.split(",") if m.strip()}

    @property
    def max_upload_bytes(self) -> int:
        return self.model_max_upload_mb * 1024 * 1024


@lru_cache
def get_settings() -> Settings:
    return Settings()
