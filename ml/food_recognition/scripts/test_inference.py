from __future__ import annotations

import argparse
import json
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.config import get_settings
from app.services.detector import DetectionError, FoodDetector

EXTS = {".jpg", ".jpeg", ".png", ".webp"}
INVALID_CASES = ["invalid_image.jpg"]


def classify_case(name: str, detections: list[dict]) -> list[str]:
    tags: list[str] = []
    low = name.lower()
    if "invalid" in low:
        tags.append("invalid_image")
    if "unsupported" in low or "not_food" in low:
        tags.append("unsupported_expected")
    if "empty" in low or "blank" in low:
        tags.append("empty_expected")
    if "multi" in low or "composed" in low:
        tags.append("multi_food_candidate")
    if not detections:
        tags.append("empty_detection")
    else:
        tags.append("single_or_multi_detection")
        if len(detections) > 1:
            tags.append("multiple_objects_detected")
        if any(float(d.get("confidence", 1)) < 0.5 for d in detections):
            tags.append("low_confidence_present")
    return tags


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", default="test-images", help="Directory with sample images")
    parser.add_argument("--output", default="test-results", help="Output directory")
    args = parser.parse_args()

    settings = get_settings()
    detector = FoodDetector(
        model_path=str(settings.resolved_model_path),
        device=settings.model_device,
        confidence=settings.model_confidence,
        image_size=settings.model_image_size,
    )
    load_started = time.perf_counter()
    detector.load()
    load_ms = int((time.perf_counter() - load_started) * 1000)

    input_dir = Path(args.input)
    output_dir = Path(args.output)
    output_dir.mkdir(parents=True, exist_ok=True)

    images = sorted(p for p in input_dir.rglob("*") if p.suffix.lower() in EXTS or p.name in INVALID_CASES)
    if not images:
        print(f"No images found in {input_dir}. Add food photos to run batch inference.")
        return

    # Reuse one loaded Ultralytics model for visualization to avoid per-image reload.
    from ultralytics import YOLO
    from PIL import Image

    viz_model = YOLO(str(settings.resolved_model_path))

    report = []
    for image_path in images:
        content = image_path.read_bytes()
        record = {
            "file": image_path.name,
            "path": str(image_path),
            "scenario_tags": [],
            "ok": False,
        }
        try:
            result = detector.predict_image_bytes(content)
            record.update(
                {
                    "ok": True,
                    "image_size": [result.image_width, result.image_height],
                    "inference_ms": result.inference_ms,
                    "detection_count": len(result.detections),
                    "detections": result.detections,
                    "limitations_note": result.limitations_note,
                    "scenario_tags": classify_case(image_path.name, result.detections),
                }
            )
            preds = viz_model.predict(
                source=str(image_path),
                conf=settings.model_confidence,
                imgsz=settings.model_image_size,
                device=settings.model_device,
                verbose=False,
            )
            annotated = preds[0].plot()
            out = output_dir / f"{image_path.stem}_bbox.jpg"
            Image.fromarray(annotated[:, :, ::-1]).save(out)
            record["visualization"] = str(out)
        except (DetectionError, Exception) as exc:
            record.update(
                {
                    "ok": False,
                    "error_type": type(exc).__name__,
                    "error": str(exc),
                    "scenario_tags": classify_case(image_path.name, []),
                }
            )
            if "invalid" in image_path.name.lower():
                record["scenario_tags"] = list(dict.fromkeys([*record["scenario_tags"], "invalid_image_handled"]))

        report.append(record)
        print(json.dumps({k: record[k] for k in ["file", "ok", "scenario_tags", "detection_count"] if k in record} | {"error": record.get("error")}, ensure_ascii=False))

    summary = {
        "model_path": str(settings.resolved_model_path),
        "model_load_ms": load_ms,
        "image_count": len(report),
        "ok_count": sum(1 for r in report if r.get("ok")),
        "error_count": sum(1 for r in report if not r.get("ok")),
        "empty_detection_count": sum(1 for r in report if r.get("detection_count") == 0),
        "multi_detection_count": sum(1 for r in report if (r.get("detection_count") or 0) > 1),
        "avg_inference_ms": round(
            sum(int(r["inference_ms"]) for r in report if "inference_ms" in r) / max(1, sum(1 for r in report if "inference_ms" in r)),
            2,
        ),
    }
    payload = {"summary": summary, "results": report}
    report_path = output_dir / "report.json"
    report_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Wrote {report_path}")
    print(json.dumps(summary, ensure_ascii=False))


if __name__ == "__main__":
    main()
