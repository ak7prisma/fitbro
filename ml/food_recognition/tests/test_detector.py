import io

from PIL import Image

from app.services.detector import FoodDetector


class _FakeBox:
    def __init__(self, cls_idx: int, conf: float, xyxy: list[float]):
        self.cls = [type("V", (), {"item": lambda self=None: cls_idx})()]
        self.conf = [type("V", (), {"item": lambda self=None: conf})()]
        self.xyxy = [type("V", (), {"tolist": lambda self=None: xyxy})()]


class _FakeResult:
    def __init__(self, boxes):
        self.boxes = boxes


class _FakeModel:
    names = {0: "Ayam Goreng", 1: "Bakso"}

    def predict(self, **kwargs):
        return [_FakeResult([_FakeBox(1, 0.91, [1, 2, 30, 40])])]


def _jpeg_bytes() -> bytes:
    image = Image.new("RGB", (64, 64), (255, 255, 255))
    buf = io.BytesIO()
    image.save(buf, format="JPEG")
    return buf.getvalue()


def test_detector_returns_structured_detection() -> None:
    detector = FoodDetector("unused.pt")
    detector.model = _FakeModel()  # type: ignore[assignment]
    result = detector.predict_image_bytes(_jpeg_bytes())
    assert result.image_width == 64
    assert result.image_height == 64
    assert result.limitations_note is None
    assert result.detections[0]["class_name"] == "Bakso"
    assert result.detections[0]["confidence"] == 0.91
    assert result.detections[0]["bbox"] == [1.0, 2.0, 30.0, 40.0]


def test_detector_empty_detection_note() -> None:
    class EmptyModel(_FakeModel):
        def predict(self, **kwargs):
            return [_FakeResult([])]

    detector = FoodDetector("unused.pt")
    detector.model = EmptyModel()  # type: ignore[assignment]
    result = detector.predict_image_bytes(_jpeg_bytes())
    assert result.detections == []
    assert result.limitations_note
