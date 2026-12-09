"""FastAPI inference service exposing the TriBot YOLOv8 waste detector.

The service loads the trained YOLOv8 model once at startup and exposes
``POST /api/inference/detect`` for multipart image uploads. The model path
and inference parameters are configured through environment variables so
the service can run independently from the Spring Boot backend.

Environment variables
---------------------
YOLO_MODEL_PATH               Path to the trained ``best.pt`` file.
YOLO_DEVICE                   Inference device (default ``cpu``).
YOLO_IMAGE_SIZE               Inference image size (default ``416``).
YOLO_MIN_CONFIDENCE           Minimum confidence passed to YOLO (default ``0.10``).
MAX_UPLOAD_BYTES              Maximum accepted upload size (default ``10 MiB``).
INFERENCE_HOST                Bind host for ``python inference_service.py``.
INFERENCE_PORT                Bind port for ``python inference_service.py``.

The service is deliberately stateless: it returns predictions only and never
persists detections. The Spring Boot backend owns review rules, tracking IDs,
timestamps and persistence.
"""

from __future__ import annotations

import os
import time
from contextlib import asynccontextmanager
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal, Protocol

import cv2
import numpy as np
from fastapi import FastAPI, File, HTTPException, UploadFile
from pydantic import BaseModel, Field

PROJECT_DIR = Path(__file__).resolve().parent

DEFAULT_MODEL_CANDIDATES = (
    PROJECT_DIR
    / "runs"
    / "detect"
    / "runs"
    / "waste_detection_final"
    / "weights"
    / "best.pt",
    PROJECT_DIR / "runs" / "waste_detection" / "weights" / "best.pt",
)

KNOWN_CLASSES = {"glass", "metal", "plastic"}
DEFAULT_ALLOWED_CONTENT_TYPES = ("image/", "application/octet-stream")


class Bbox(BaseModel):
    x1: int
    y1: int
    x2: int
    y2: int


class Detection(BaseModel):
    classPredicted: Literal["GLASS", "METAL", "PLASTIC", "UNKNOWN"] = Field(
        ..., description="GLASS, METAL, PLASTIC or UNKNOWN"
    )
    confidence: float = Field(..., ge=0.0, le=1.0)
    bbox: str = Field(
        ...,
        description=(
            "Canonical pixel bounding box '[x1,y1,x2,y2]' in the original "
            "image coordinate system (origin top-left)."
        ),
    )


class InferenceResponse(BaseModel):
    detections: list[Detection]
    processingTime: float
    imageWidth: int
    imageHeight: int


class HealthResponse(BaseModel):
    status: Literal["ok", "degraded"]
    service: str
    version: str
    checkedAt: str
    uptimeSeconds: float
    modelLoaded: bool
    modelPath: str
    device: str
    imageSize: int
    minConfidence: float
    classes: list[str]


@dataclass(frozen=True)
class RawDetection:
    class_name: str
    confidence: float
    bbox: Bbox


class Detector(Protocol):
    def predict(self, image: np.ndarray) -> list[RawDetection]:
        ...


def resolve_model_path(configured: str | None) -> Path:
    """Resolve the configured model path, falling back to known artifacts."""
    if configured:
        path = Path(configured).expanduser()
        if not path.is_absolute():
            path = PROJECT_DIR / path
        return path

    for candidate in DEFAULT_MODEL_CANDIDATES:
        if candidate.exists():
            return candidate
    return DEFAULT_MODEL_CANDIDATES[0]


@dataclass(frozen=True)
class Settings:
    model_path: Path
    device: str = "cpu"
    image_size: int = 416
    min_confidence: float = 0.10
    max_upload_bytes: int = 10 * 1024 * 1024
    allowed_content_types: tuple[str, ...] = DEFAULT_ALLOWED_CONTENT_TYPES

    @classmethod
    def from_env(cls) -> "Settings":
        return cls(
            model_path=resolve_model_path(os.getenv("YOLO_MODEL_PATH")),
            device=os.getenv("YOLO_DEVICE", "cpu"),
            image_size=int(os.getenv("YOLO_IMAGE_SIZE", "416")),
            min_confidence=float(os.getenv("YOLO_MIN_CONFIDENCE", "0.10")),
            max_upload_bytes=int(
                os.getenv("MAX_UPLOAD_BYTES", str(10 * 1024 * 1024))
            ),
        )


class WasteDetector:
    """Thin wrapper around the trained YOLOv8 model."""

    def __init__(self, settings: Settings) -> None:
        # Imported lazily so tests can inject a fake detector without torch.
        from ultralytics import YOLO

        if not settings.model_path.exists():
            raise FileNotFoundError(
                f"YOLO model not found: {settings.model_path}"
            )

        self._settings = settings
        self._model = YOLO(str(settings.model_path))

    def predict(self, image: np.ndarray) -> list[RawDetection]:
        results = self._model.predict(
            source=image,
            imgsz=self._settings.image_size,
            conf=self._settings.min_confidence,
            device=self._settings.device,
            verbose=False,
        )

        predictions: list[RawDetection] = []
        for result in results:
            boxes = result.boxes
            if boxes is None:
                continue

            names = result.names or self._model.names
            for box in boxes:
                class_id = int(box.cls[0])
                confidence = float(box.conf[0])
                x1, y1, x2, y2 = (
                    int(value) for value in box.xyxy[0].tolist()
                )
                predictions.append(
                    RawDetection(
                        class_name=str(names[class_id]),
                        confidence=confidence,
                        bbox=Bbox(x1=x1, y1=y1, x2=x2, y2=y2),
                    )
                )

        return predictions


def normalize_prediction(
    raw: RawDetection, image_width: int, image_height: int
) -> Detection:
    """Map a raw YOLO prediction to the public detection contract.

    Low confidence is intentionally not converted to ``UNKNOWN`` here. The
    predicted class is preserved and the Spring Boot backend decides whether
    the detection requires manual review.
    """
    class_name = raw.class_name.strip().lower()
    predicted_class = (
        class_name.upper() if class_name in KNOWN_CLASSES else "UNKNOWN"
    )

    return Detection(
        classPredicted=predicted_class,
        confidence=round(max(0.0, min(1.0, raw.confidence)), 6),
        bbox=format_bbox(clamp_bbox(raw.bbox, image_width, image_height)),
    )


def clamp_bbox(bbox: Bbox, width: int, height: int) -> Bbox:
    """Clamp and order a bounding box inside the image dimensions."""
    x1 = max(0, min(bbox.x1, width))
    y1 = max(0, min(bbox.y1, height))
    x2 = max(0, min(bbox.x2, width))
    y2 = max(0, min(bbox.y2, height))

    return Bbox(
        x1=min(x1, x2),
        y1=min(y1, y2),
        x2=max(x1, x2),
        y2=max(y1, y2),
    )


def format_bbox(bbox: Bbox) -> str:
    """Return the canonical pixel bounding-box string."""
    return f"[{bbox.x1},{bbox.y1},{bbox.x2},{bbox.y2}]"


def decode_image(data: bytes) -> np.ndarray:
    buffer = np.frombuffer(data, dtype=np.uint8)
    image = cv2.imdecode(buffer, cv2.IMREAD_COLOR)
    if image is None:
        raise HTTPException(
            status_code=400, detail="Invalid or unsupported image file"
        )
    return image


def _is_allowed_content_type(
    content_type: str, allowed_prefixes: tuple[str, ...]
) -> bool:
    normalized = content_type.lower()
    return any(normalized.startswith(prefix) for prefix in allowed_prefixes)


def create_app(
    detector: Detector | None = None,
    settings: Settings | None = None,
) -> FastAPI:
    resolved_settings = settings or Settings.from_env()

    @asynccontextmanager
    async def lifespan(application: FastAPI):
        application.state.detector = (
            detector
            if detector is not None
            else WasteDetector(resolved_settings)
        )
        yield

    app = FastAPI(
        title="TriBot Waste Inference Service",
        version="1.0.0",
        lifespan=lifespan,
    )
    app.state.settings = resolved_settings
    app.state.started_monotonic = time.monotonic()

    @app.get("/health", response_model=HealthResponse)
    def health() -> HealthResponse:
        current_settings: Settings = app.state.settings
        detector = getattr(app.state, "detector", None)
        model_loaded = detector is not None

        return HealthResponse(
            status="ok" if model_loaded else "degraded",
            service="tribot-inference",
            version="1.0.0",
            checkedAt=datetime.now(timezone.utc).isoformat(),
            uptimeSeconds=round(
                time.monotonic() - app.state.started_monotonic, 3
            ),
            modelLoaded=model_loaded,
            modelPath=str(current_settings.model_path),
            device=current_settings.device,
            imageSize=current_settings.image_size,
            minConfidence=current_settings.min_confidence,
            classes=["GLASS", "METAL", "PLASTIC"],
        )

    @app.post("/api/inference/detect", response_model=InferenceResponse)
    async def detect(file: UploadFile = File(...)) -> InferenceResponse:
        current_settings: Settings = app.state.settings

        if file.content_type and not _is_allowed_content_type(
            file.content_type, current_settings.allowed_content_types
        ):
            raise HTTPException(
                status_code=415,
                detail=f"Unsupported content type: {file.content_type}",
            )

        data = await file.read()
        if not data:
            raise HTTPException(status_code=400, detail="Uploaded file is empty")
        if len(data) > current_settings.max_upload_bytes:
            raise HTTPException(
                status_code=413, detail="Uploaded file is too large"
            )

        image = decode_image(data)
        height, width = image.shape[:2]

        started_at = time.perf_counter()
        try:
            raw_predictions = app.state.detector.predict(image)
        except HTTPException:
            raise
        except Exception as exc:  # noqa: BLE001 - surface as HTTP 500
            raise HTTPException(
                status_code=500, detail="Inference failed"
            ) from exc
        processing_time = time.perf_counter() - started_at

        detections = [
            normalize_prediction(raw, width, height)
            for raw in raw_predictions
        ]
        detections.sort(
            key=lambda detection: detection.confidence, reverse=True
        )

        return InferenceResponse(
            detections=detections,
            processingTime=round(processing_time, 6),
            imageWidth=width,
            imageHeight=height,
        )

    return app


app = create_app()


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        app,
        host=os.getenv("INFERENCE_HOST", "127.0.0.1"),
        port=int(os.getenv("INFERENCE_PORT", "8000")),
    )
