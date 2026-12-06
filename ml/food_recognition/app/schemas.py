from typing import Any, Literal

from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: Literal["ok"]
    service: str
    model_loaded: bool
    model_path: str


class ModelInfoResponse(BaseModel):
    repo_id: str
    model_path: str
    loaded: bool
    class_count: int
    class_names: dict[int, str]
    task: str | None = None


class DetectionItem(BaseModel):
    class_id: int
    class_name: str
    confidence: float = Field(ge=0, le=1)
    bbox: list[float] = Field(min_length=4, max_length=4, description="[x1, y1, x2, y2] in pixels")


class InferenceResponse(BaseModel):
    success: bool
    detections: list[DetectionItem]
    detection_count: int
    image_width: int
    image_height: int
    inference_ms: int
    model: dict[str, Any]
    limitations_note: str | None = None


class ErrorResponse(BaseModel):
    success: Literal[False] = False
    error: str
    detail: str | None = None
