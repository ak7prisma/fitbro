from fastapi import APIRouter, Depends

from app.config import Settings, get_settings
from app.schemas import HealthResponse, ModelInfoResponse
from app.services.detector import FoodDetector
from app.state import get_detector

router = APIRouter(tags=["system"])


@router.get("/health", response_model=HealthResponse)
def health(
    settings: Settings = Depends(get_settings),
    detector: FoodDetector = Depends(get_detector),
) -> HealthResponse:
    return HealthResponse(
        status="ok",
        service=settings.app_name,
        model_loaded=detector.is_loaded,
        model_path=settings.resolved_model_path.as_posix(),
    )


@router.get("/v1/model", response_model=ModelInfoResponse)
def model_info(
    settings: Settings = Depends(get_settings),
    detector: FoodDetector = Depends(get_detector),
) -> ModelInfoResponse:
    info = detector.model_info()
    return ModelInfoResponse(
        repo_id=settings.model_repo_id,
        model_path=info["model_path"],
        loaded=bool(info["loaded"]),
        class_count=int(info["class_count"]),
        class_names=dict(info["class_names"]),
        task=info.get("task"),
    )
