from pathlib import Path

import cv2
import numpy as np
from fastapi.testclient import TestClient

from inference_service import Bbox, RawDetection, Settings, create_app


class FakeDetector:
    def __init__(self, predictions=None, error=None):
        self.predictions = list(predictions or [])
        self.error = error
        self.calls = 0

    def predict(self, image):
        self.calls += 1
        if self.error is not None:
            raise self.error
        return list(self.predictions)


def image_bytes(width=32, height=24):
    image = np.zeros((height, width, 3), dtype=np.uint8)
    success, buffer = cv2.imencode(".png", image)
    assert success
    return buffer.tobytes()


def build_client(detector, **settings_overrides):
    settings = Settings(model_path=Path("unused.pt"), **settings_overrides)
    return TestClient(create_app(detector=detector, settings=settings))


def post_image(
    client,
    content=None,
    content_type="image/png",
    filename="waste.png",
):
    return client.post(
        "/api/inference/detect",
        files={
            "file": (
                filename,
                image_bytes() if content is None else content,
                content_type,
            )
        },
    )


def test_detect_returns_structured_json():
    detector = FakeDetector(
        [RawDetection("plastic", 0.91, Bbox(x1=1, y1=2, x2=10, y2=20))]
    )

    with build_client(detector) as client:
        response = post_image(client)

    assert response.status_code == 200
    body = response.json()
    assert body["detections"] == [
        {
            "classPredicted": "PLASTIC",
            "confidence": 0.91,
            "bbox": "[1,2,10,20]",
        }
    ]
    assert body["imageWidth"] == 32
    assert body["imageHeight"] == 24
    assert body["processingTime"] >= 0.0
    assert detector.calls == 1


def test_detect_sorts_by_confidence_and_clamps_bbox():
    detector = FakeDetector(
        [
            RawDetection("glass", 0.80, Bbox(x1=-5, y1=-5, x2=100, y2=100)),
            RawDetection("metal", 0.95, Bbox(x1=1, y1=1, x2=2, y2=2)),
        ]
    )

    with build_client(detector) as client:
        response = post_image(client)

    detections = response.json()["detections"]
    assert [item["classPredicted"] for item in detections] == ["METAL", "GLASS"]
    assert detections[1]["bbox"] == "[0,0,32,24]"


def test_low_confidence_preserves_predicted_class_for_backend_review():
    detector = FakeDetector(
        [RawDetection("glass", 0.40, Bbox(x1=1, y1=1, x2=2, y2=2))]
    )

    with build_client(detector) as client:
        body = post_image(client).json()

    assert body["detections"][0]["classPredicted"] == "GLASS"
    assert body["detections"][0]["confidence"] == 0.40


def test_unknown_class_name_is_mapped_to_unknown():
    detector = FakeDetector(
        [RawDetection("cardboard", 0.99, Bbox(x1=1, y1=1, x2=2, y2=2))]
    )

    with build_client(detector) as client:
        body = post_image(client).json()

    assert body["detections"][0]["classPredicted"] == "UNKNOWN"


def test_no_detections_returns_empty_list():
    with build_client(FakeDetector()) as client:
        response = post_image(client)

    assert response.status_code == 200
    assert response.json()["detections"] == []


def test_rejects_non_image_content_type():
    with build_client(FakeDetector()) as client:
        response = post_image(
            client,
            content=b"hello",
            content_type="text/plain",
            filename="notes.txt",
        )

    assert response.status_code == 415


def test_rejects_empty_file():
    with build_client(FakeDetector()) as client:
        response = post_image(client, content=b"")

    assert response.status_code == 400
    assert response.json()["detail"] == "Uploaded file is empty"


def test_rejects_corrupt_image():
    with build_client(FakeDetector()) as client:
        response = post_image(client, content=b"not-an-image")

    assert response.status_code == 400
    assert "Invalid" in response.json()["detail"]


def test_rejects_oversized_file():
    with build_client(FakeDetector(), max_upload_bytes=10) as client:
        response = post_image(client)

    assert response.status_code == 413


def test_inference_failure_returns_500():
    detector = FakeDetector(error=RuntimeError("boom"))

    with build_client(detector) as client:
        response = post_image(client)

    assert response.status_code == 500
    assert response.json()["detail"] == "Inference failed"


def test_health_endpoint_reports_model_state():
    with build_client(FakeDetector()) as client:
        response = client.get("/health")

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["service"] == "tribot-inference"
    assert body["modelLoaded"] is True
    assert body["device"] == "cpu"
    assert body["imageSize"] == 416
    assert body["classes"] == ["GLASS", "METAL", "PLASTIC"]
    assert body["uptimeSeconds"] >= 0
    assert body["modelPath"].endswith("unused.pt")


def test_settings_reads_environment(monkeypatch):
    monkeypatch.setenv("YOLO_MODEL_PATH", "custom/best.pt")
    monkeypatch.setenv("YOLO_DEVICE", "cuda")
    monkeypatch.setenv("YOLO_IMAGE_SIZE", "320")
    monkeypatch.setenv("YOLO_MIN_CONFIDENCE", "0.2")
    monkeypatch.setenv("MAX_UPLOAD_BYTES", "1234")

    settings = Settings.from_env()

    assert settings.model_path.name == "best.pt"
    assert settings.model_path.is_absolute()
    assert settings.device == "cuda"
    assert settings.image_size == 320
    assert settings.min_confidence == 0.2
    assert settings.max_upload_bytes == 1234
