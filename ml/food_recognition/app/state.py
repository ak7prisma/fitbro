from app.config import Settings, get_settings
from app.services.detector import FoodDetector


_detector: FoodDetector | None = None


def build_detector(settings: Settings) -> FoodDetector:
    return FoodDetector(
        model_path=str(settings.resolved_model_path),
        device=settings.model_device,
        confidence=settings.model_confidence,
        image_size=settings.model_image_size,
    )


def init_detector(settings: Settings | None = None) -> FoodDetector:
    global _detector
    if _detector is None:
        cfg = settings or get_settings()
        _detector = build_detector(cfg)
        _detector.load()
        if cfg.model_warmup:
            _detector.warmup()
    return _detector


def get_detector() -> FoodDetector:
    if _detector is None:
        return init_detector()
    return _detector
