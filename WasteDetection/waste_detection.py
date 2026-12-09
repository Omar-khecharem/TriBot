import argparse
import os
from pathlib import Path

import yaml
from ultralytics import YOLO


# ============================================================
# PROJECT CONFIGURATION
# ============================================================

PROJECT_DIR = Path(__file__).resolve().parent

# Roboflow dataset directory
DATASET_DIR = PROJECT_DIR / "glass-metal-plastic.v3i.yolov8"

# Dataset configuration
DATA_YAML = DATASET_DIR / "data.yaml"

# YOLOv8 configuration
MODEL_NAME = "yolov8n.pt"

EPOCHS = int(os.getenv("YOLO_EPOCHS", "30"))
IMAGE_SIZE = int(os.getenv("YOLO_IMAGE_SIZE", "416"))
BATCH_SIZE = int(os.getenv("YOLO_BATCH_SIZE", "4"))
MIN_CONFIDENCE = float(os.getenv("YOLO_MIN_CONFIDENCE", "0.10"))

# CPU configuration
# Change to "0" if you have a compatible NVIDIA GPU.
DEVICE = os.getenv("YOLO_DEVICE", "cpu")


# ============================================================
# DATASET VALIDATION
# ============================================================

def check_dataset():

    print("\n========== DATASET VALIDATION ==========\n")

    if not DATASET_DIR.exists():
        raise FileNotFoundError(
            f"Dataset directory not found: {DATASET_DIR}"
        )

    if not DATA_YAML.exists():
        raise FileNotFoundError(
            f"Dataset configuration not found: {DATA_YAML}"
        )

    with open(DATA_YAML, "r") as file:
        data = yaml.safe_load(file)

    print("Dataset configuration found.")

    # Verify dataset directories
    required_dirs = [
        DATASET_DIR / "train" / "images",
        DATASET_DIR / "train" / "labels",
        DATASET_DIR / "valid" / "images",
        DATASET_DIR / "valid" / "labels",
        DATASET_DIR / "test" / "images",
        DATASET_DIR / "test" / "labels"
    ]

    for directory in required_dirs:

        if not directory.exists():
            raise FileNotFoundError(
                f"Required directory not found: {directory}"
            )

        print(f"[OK] {directory.relative_to(PROJECT_DIR)}")

    # Verify classes
    names = data.get("names", {})

    if isinstance(names, dict):
        class_names = [
            names[key] for key in sorted(names.keys(), key=int)
        ]
    else:
        class_names = names

    print("\nClasses:")

    for index, name in enumerate(class_names):
        print(f"{index}: {name}")

    expected_classes = {"glass", "metal", "plastic"}

    actual_classes = {
        str(name).strip().lower()
        for name in class_names
    }

    if actual_classes != expected_classes:

        raise ValueError(
            f"Incorrect dataset classes.\n"
            f"Expected: {expected_classes}\n"
            f"Found: {actual_classes}"
        )

    if data.get("nc") != 3:
        raise ValueError("The dataset must contain exactly 3 classes.")

    # Verify dataset paths
    print("\nDataset paths:")

    for split in ["train", "val", "test"]:

        if split not in data:
            raise ValueError(f"Missing '{split}' path in data.yaml")

        print(f"{split}: {data[split]}")

    print("\nDataset validation successful!")

    return DATA_YAML


# ============================================================
# MODEL TRAINING
# ============================================================

def train_model():

    print("\n========== YOLOv8 TRAINING ==========\n")

    dataset = check_dataset()

    # Load pretrained YOLOv8 Nano model
    model = YOLO(MODEL_NAME)

    print("Starting model training...")

    model.train(

        data=str(dataset),

        epochs=EPOCHS,

        imgsz=IMAGE_SIZE,

        batch=BATCH_SIZE,

        device=DEVICE,

        workers=4,

        patience=20,

        project=str(PROJECT_DIR / "runs"),

        name="waste_detection",

        pretrained=True,

        optimizer="auto",

        plots=True,

        save=True,

        verbose=True

    )

    print("\nTraining completed successfully!")

    print("\nBest model location:")

    print(
        PROJECT_DIR
        / "runs"
        / "waste_detection"
        / "weights"
        / "best.pt"
    )


# ============================================================
# MODEL VALIDATION
# ============================================================

def validate_model():

    print("\n========== MODEL VALIDATION ==========\n")

    model_path = (
        PROJECT_DIR
        / "runs"
        / "waste_detection"
        / "weights"
        / "best.pt"
    )

    if not model_path.exists():

        raise FileNotFoundError(
            "Trained model not found. Train the model first."
        )

    dataset = check_dataset()

    model = YOLO(str(model_path))

    results = model.val(

        data=str(dataset),

        imgsz=IMAGE_SIZE,

        device=DEVICE,

        plots=True

    )

    print("\n========== EVALUATION RESULTS ==========\n")

    print(f"mAP50:    {results.box.map50:.4f}")

    print(f"mAP50-95: {results.box.map:.4f}")

    print(f"Precision: {results.box.mp:.4f}")

    print(f"Recall:    {results.box.mr:.4f}")

    print("\nValidation completed!")


# ============================================================
# WASTE DETECTION AND CLASSIFICATION
# ============================================================

def detect_waste(source):

    print("\n========== WASTE DETECTION ==========\n")

    model_path = (
        PROJECT_DIR
        / "runs"
        / "waste_detection"
        / "weights"
        / "best.pt"
    )

    if not model_path.exists():

        raise FileNotFoundError(
            "Trained model not found. Train the model first."
        )

    model = YOLO(str(model_path))

    print("Loading trained YOLOv8 model...")

    print("Detecting industrial waste...")

    results = model.predict(

        source=source,

        conf=MIN_CONFIDENCE,

        imgsz=IMAGE_SIZE,

        device=DEVICE,

        show=True,

        save=True,

        project=str(PROJECT_DIR / "runs"),

        name="detection_results",

        verbose=True

    )

    print("\n========== DETECTION RESULTS ==========\n")

    for result in results:

        if result.boxes is None:
            continue

        for box in result.boxes:

            class_id = int(box.cls[0])

            confidence = float(box.conf[0])

            class_name = model.names[class_id]

            x1, y1, x2, y2 = map(
                int,
                box.xyxy[0].tolist()
            )

            print(
                f"Material: {class_name.upper()} | "
                f"Confidence: {confidence:.2%} | "
                f"Bounding box: ({x1}, {y1}, {x2}, {y2})"
            )

    print("\nDetection completed!")

    print(
        "\nResults saved in:",
        PROJECT_DIR / "runs" / "detection_results"
    )


# ============================================================
# MAIN PROGRAM
# ============================================================

def main():

    parser = argparse.ArgumentParser(

        description=(
            "Industrial Waste Detection and Classification "
            "using YOLOv8"
        )

    )

    parser.add_argument(

        "mode",

        choices=["train", "validate", "detect"],

        help="Select train, validate or detect"

    )

    parser.add_argument(

        "--source",

        type=str,

        default="0",

        help="Image path, video path or webcam ID"

    )

    args = parser.parse_args()

    if args.mode == "train":

        train_model()

    elif args.mode == "validate":

        validate_model()

    elif args.mode == "detect":

        source = 0 if args.source == "0" else args.source

        detect_waste(source)


if __name__ == "__main__":

    main()
