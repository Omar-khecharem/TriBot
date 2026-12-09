import os
from pathlib import Path

import cv2
from ultralytics import YOLO

PROJECT_DIR = Path(__file__).resolve().parent

# Load trained YOLO model
MODEL_PATH = Path(
    os.getenv(
        "YOLO_MODEL_PATH",
        PROJECT_DIR
        / "runs"
        / "detect"
        / "runs"
        / "waste_detection_final"
        / "weights"
        / "best.pt",
    )
).expanduser()

model = YOLO(str(MODEL_PATH))

# YOLO candidate threshold and backend review threshold.
MIN_CONFIDENCE = float(os.getenv("YOLO_MIN_CONFIDENCE", "0.10"))
REVIEW_CONFIDENCE_THRESHOLD = float(
    os.getenv("TRIBOT_REVIEW_CONFIDENCE_THRESHOLD", "0.60")
)
KNOWN_CLASSES = {"glass", "metal", "plastic"}

# Open webcam
cap = cv2.VideoCapture(0)

cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)

if not cap.isOpened():
    print("Error: Cannot open webcam.")
    exit()

print("Waste detection started.")
print("Press Q to quit.")

while True:

    ret, frame = cap.read()

    if not ret:
        print("Error: Cannot read camera frame.")
        break

    # Run YOLO inference
    results = model.predict(
        frame,
        imgsz=320,
        conf=MIN_CONFIDENCE,
        device="cpu",
        verbose=False
    )

    for result in results:

        boxes = result.boxes

        if boxes is None:
            continue

        for box in boxes:

            confidence = float(box.conf[0])
            class_id = int(box.cls[0])
            class_name = str(model.names[class_id]).strip().lower()

            x1, y1, x2, y2 = map(int, box.xyxy[0])

            # Low confidence keeps the predicted class but is flagged for review.
            if class_name not in KNOWN_CLASSES:
                label = "UNKNOWN"
                color = (0, 0, 255)
            elif confidence < REVIEW_CONFIDENCE_THRESHOLD:
                label = f"{class_name.upper()} (REVIEW)"
                color = (0, 165, 255)
            else:
                label = class_name.upper()
                color = (0, 255, 0)

            # Display confidence
            text = f"{label} {confidence * 100:.1f}%"

            # Draw bounding box
            cv2.rectangle(
                frame,
                (x1, y1),
                (x2, y2),
                color,
                2
            )

            # Draw label
            cv2.putText(
                frame,
                text,
                (x1, max(y1 - 10, 20)),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.7,
                color,
                2
            )

    cv2.imshow("Waste Sorting - YOLOv8", frame)

    # Press Q to exit
    if cv2.waitKey(1) & 0xFF == ord("q"):
        break

cap.release()
cv2.destroyAllWindows()

print("Detection stopped.")
