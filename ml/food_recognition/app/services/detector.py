from __future__ import annotations

import io
import time
from dataclasses import dataclass
from typing import Any

from PIL import Image, UnidentifiedImageError
from ultralytics import YOLO


class DetectionError(ValueError):
    pass


@dataclass
class DetectionResult:
    detections: list[dict[str, Any]]
    image_width: int
    image_height: int
    inference_ms: int
    limitations_note: str | None


class FoodDetector:
    def __init__(self, model_path: str, device: str = "cpu", confidence: float = 0.25, image_size: int = 640):
        self.model_path = model_path
        self.device = device
        self.confidence = confidence
        self.image_size = image_size
        self.model: YOLO | None = None

    def load(self) -> None:
        if self.model is not None:
            return
        self.model = YOLO(self.model_path)
        # Ensure class names are readable at startup; this also validates weights.
        _ = self.class_names

    @property
    def is_loaded(self) -> bool:
        return self.model is not None

    @property
    def class_names(self) -> dict[int, str]:
        if self.model is None:
            return {}
        names = self.model.names
        if isinstance(names, dict):
            return {int(k): str(v) for k, v in names.items()}
        if isinstance(names, list):
            return {i: str(v) for i, v in enumerate(names)}
        return {}

    def model_info(self) -> dict[str, Any]:
        task = None
        if self.model is not None:
            task = getattr(self.model, "task", None)
        return {
            "model_path": self.model_path,
            "loaded": self.is_loaded,
            "class_count": len(self.class_names),
            "class_names": self.class_names,
            "task": task,
        }

    def warmup(self) -> None:
        if self.model is None:
            raise DetectionError("Model is not loaded")
        blank = Image.new("RGB", (self.image_size, self.image_size), color=(128, 128, 128))
        self.model.predict(source=blank, conf=self.confidence, imgsz=self.image_size, device=self.device, verbose=False)

    def predict_image_bytes(self, content: bytes) -> DetectionResult:
        if self.model is None:
            raise DetectionError("Model is not loaded")
        if not content:
            raise DetectionError("Image file is empty")

        try:
            image = Image.open(io.BytesIO(content)).convert("RGB")
        except (UnidentifiedImageError, OSError) as exc:
            raise DetectionError("Invalid or unsupported image file") from exc

        width, height = image.size
        started = time.perf_counter()
        results = self.model.predict(
            source=image,
            conf=self.confidence,
            imgsz=self.image_size,
            device=self.device,
            verbose=False,
        )
        inference_ms = int((time.perf_counter() - started) * 1000)

        detections: list[dict[str, Any]] = []
        names = self.class_names
        for result in results:
            boxes = getattr(result, "boxes", None)
            if boxes is None:
                continue
            for box in boxes:
                cls_idx = int(box.cls[0].item())
                conf = float(box.conf[0].item())
                xyxy = [float(v) for v in box.xyxy[0].tolist()]
                detections.append(
                    {
                        "class_id": cls_idx,
                        "class_name": names.get(cls_idx, f"class_{cls_idx}"),
                        "confidence": round(conf, 4),
                        "bbox": [round(v, 2) for v in xyxy],
                    }
                )

        detections.sort(key=lambda d: d["confidence"], reverse=True)
        limitations_note = None
        if not detections:
            limitations_note = (
                "No supported food detected. Use manual entry or retake photo with clearer angle/lighting."
            )

        return DetectionResult(
            detections=detections,
            image_width=width,
            image_height=height,
            inference_ms=inference_ms,
            limitations_note=limitations_note,
        )
