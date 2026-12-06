from fastapi import APIRouter, Depends, File, Header, HTTPException, UploadFile, status

from app.config import Settings, get_settings
from app.schemas import ErrorResponse, InferenceResponse
from app.services.detector import DetectionError, FoodDetector
from app.services.validation import validate_upload
from app.state import get_detector

router = APIRouter(prefix="/v1", tags=["inference"])


def verify_internal_secret(
    x_internal_secret: str | None = Header(default=None, alias="X-Internal-Secret"),
    settings: Settings = Depends(get_settings),
) -> None:
    expected = settings.internal_service_secret.strip()
    if expected and (x_internal_secret or "") != expected:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid internal secret")


@router.post(
    "/infer",
    response_model=InferenceResponse,
    responses={400: {"model": ErrorResponse}, 401: {"model": ErrorResponse}, 500: {"model": ErrorResponse}},
)
async def infer(
    image: UploadFile = File(..., description="JPEG/PNG/WebP food photo"),
    _: None = Depends(verify_internal_secret),
    detector: FoodDetector = Depends(get_detector),
    settings: Settings = Depends(get_settings),
) -> InferenceResponse:
    try:
        content = await image.read()
        validate_upload(image, content, settings)
        result = detector.predict_image_bytes(content)
    except (ValueError, DetectionError) as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Inference failed. Check service logs.",
        ) from exc

    info = detector.model_info()
    return InferenceResponse(
        success=True,
        detections=result.detections,
        detection_count=len(result.detections),
        image_width=result.image_width,
        image_height=result.image_height,
        inference_ms=result.inference_ms,
        model={
            "repo_id": settings.model_repo_id,
            "model_path": info["model_path"],
            "class_count": info["class_count"],
        },
        limitations_note=result.limitations_note,
    )
