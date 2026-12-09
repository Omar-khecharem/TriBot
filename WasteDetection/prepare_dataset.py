from pathlib import Path
from collections import Counter, defaultdict
import random
import shutil

SOURCE = Path("glass-metal-plastic.v3i.yolov8")
DEST = Path("glass-metal-plastic.yolov8_clean")

CLASSES = {
    0: "glass",
    1: "metal",
    2: "plastic"
}

random.seed(42)

IMAGE_EXTENSIONS = {
    ".jpg", ".jpeg", ".png", ".bmp", ".webp"
}


def convert_annotation(label_path):
    """Convert detection and polygon annotations to bounding boxes."""

    converted = []

    if not label_path.exists():
        return converted

    for line in label_path.read_text().splitlines():

        values = line.split()

        if not values:
            continue

        class_id = int(float(values[0]))

        if class_id not in CLASSES:
            continue

        coords = list(map(float, values[1:]))

        # Already a bounding box
        if len(coords) == 4:
            xc, yc, width, height = coords

        # Polygon: convert to bounding box
        elif len(coords) >= 6 and len(coords) % 2 == 0:

            xs = coords[0::2]
            ys = coords[1::2]

            xmin = min(xs)
            xmax = max(xs)
            ymin = min(ys)
            ymax = max(ys)

            xc = (xmin + xmax) / 2
            yc = (ymin + ymax) / 2
            width = xmax - xmin
            height = ymax - ymin

        else:
            print("Skipped malformed annotation:", label_path.name)
            continue

        # Check normalized coordinates
        if not (
            0 <= xc <= 1 and
            0 <= yc <= 1 and
            0 < width <= 1 and
            0 < height <= 1
        ):
            print("Skipped invalid box:", label_path.name)
            continue

        converted.append(
            f"{class_id} {xc:.8f} {yc:.8f} "
            f"{width:.8f} {height:.8f}"
        )

    return converted


def main():

    if not SOURCE.exists():
        raise FileNotFoundError(SOURCE)

    if DEST.exists():
        raise FileExistsError(
            f"{DEST} already exists. Rename or inspect it first."
        )

    samples = []

    # Collect images and annotations from all original splits
    for split in ["train", "valid", "test"]:

        images_dir = SOURCE / split / "images"
        labels_dir = SOURCE / split / "labels"

        for image in images_dir.iterdir():

            if image.suffix.lower() not in IMAGE_EXTENSIONS:
                continue

            label = labels_dir / f"{image.stem}.txt"
            annotations = convert_annotation(label)

            class_counts = Counter(
                int(line.split()[0]) for line in annotations
            )

            if class_counts:
                primary_class = class_counts.most_common(1)[0][0]
            else:
                primary_class = -1

            samples.append({
                "image": image,
                "annotations": annotations,
                "primary_class": primary_class,
                "original_split": split
            })

    print("Total images collected:", len(samples))

    if not samples:
        raise RuntimeError("No images found.")

    # Group by primary class for stratified splitting
    groups = defaultdict(list)

    for sample in samples:
        groups[sample["primary_class"]].append(sample)

    splits = {
        "train": [],
        "valid": [],
        "test": []
    }

    for class_id, group in groups.items():

        random.shuffle(group)

        n = len(group)

        n_test = int(n * 0.10)
        n_valid = int(n * 0.10)

        if n >= 3:
            n_test = max(1, n_test)
            n_valid = max(1, n_valid)

        test_samples = group[:n_test]
        valid_samples = group[n_test:n_test + n_valid]
        train_samples = group[n_test + n_valid:]

        splits["train"].extend(train_samples)
        splits["valid"].extend(valid_samples)
        splits["test"].extend(test_samples)

    # Create destination folders and copy converted data
    for split, split_samples in splits.items():

        images_dir = DEST / split / "images"
        labels_dir = DEST / split / "labels"

        images_dir.mkdir(parents=True, exist_ok=True)
        labels_dir.mkdir(parents=True, exist_ok=True)

        for sample in split_samples:

            original_name = (
                sample["original_split"] + "__" +
                sample["image"].name
            )

            image_destination = images_dir / original_name

            label_destination = (
                labels_dir / (Path(original_name).stem + ".txt")
            )

            shutil.copy2(sample["image"], image_destination)

            label_destination.write_text(
                "\n".join(sample["annotations"])
            )

    # Create YOLO configuration
    yaml_content = """train: train/images
val: valid/images
test: test/images

nc: 3

names:
  0: glass
  1: metal
  2: plastic
"""

    (DEST / "data.yaml").write_text(yaml_content)

    # Display final statistics
    print("\n========== FINAL DATASET ==========")

    for split in ["train", "valid", "test"]:

        labels_dir = DEST / split / "labels"
        counts = Counter()

        for label in labels_dir.glob("*.txt"):

            for line in label.read_text().splitlines():

                if line.strip():
                    class_id = int(line.split()[0])
                    counts[class_id] += 1

        image_count = len(list(
            (DEST / split / "images").iterdir()
        ))

        print(f"\n{split.upper()}")
        print("Images:", image_count)
        print("Glass:", counts[0])
        print("Metal:", counts[1])
        print("Plastic:", counts[2])
        print("Total objects:", sum(counts.values()))

    print("\nDataset created successfully!")
    print("Location:", DEST.resolve())


if __name__ == "__main__":
    main()
