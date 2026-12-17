from pathlib import Path
import csv
import json
import math

BASE_DIR = Path(__file__).resolve().parent
DATA_PATH = BASE_DIR / "data" / "Crop_recommendation.csv"
MODEL_DIR = BASE_DIR / "model"
MODEL_PATH = MODEL_DIR / "crop_model.json"
FEATURES = ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"]
TARGET = "label"


def main():
    if not DATA_PATH.exists():
        raise FileNotFoundError(
            f"Dataset not found: {DATA_PATH}\n"
            "Place Crop_recommendation.csv inside the backend/data folder."
        )

    grouped = {}
    with DATA_PATH.open("r", newline="", encoding="utf-8-sig") as file:
        reader = csv.DictReader(file)
        required = FEATURES + [TARGET]
        missing = [name for name in required if name not in (reader.fieldnames or [])]
        if missing:
            raise ValueError(f"Dataset is missing columns: {missing}")

        for row in reader:
            try:
                values = [float(row[name]) for name in FEATURES]
                label = row[TARGET].strip()
                if not label:
                    continue
            except (TypeError, ValueError):
                continue
            grouped.setdefault(label, []).append(values)

    if len(grouped) < 2:
        raise ValueError("Dataset must contain at least two crop labels.")

    total_rows = sum(len(rows) for rows in grouped.values())
    model = {"features": FEATURES, "classes": {}}

    for label, rows in grouped.items():
        count = len(rows)
        means = []
        variances = []
        for column in range(len(FEATURES)):
            column_values = [row[column] for row in rows]
            mean = sum(column_values) / count
            variance = sum((value - mean) ** 2 for value in column_values) / max(count, 1)
            means.append(mean)
            variances.append(max(variance, 1e-6))

        model["classes"][label] = {
            "prior": count / total_rows,
            "means": means,
            "variances": variances,
            "samples": count,
        }

    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    MODEL_PATH.write_text(json.dumps(model, indent=2), encoding="utf-8")
    print(f"Training complete: {total_rows} rows, {len(grouped)} crop classes.")
    print(f"Pure-Python Gaussian Naive Bayes model saved to: {MODEL_PATH}")
    print("This is a dataset-based estimate, not a guarantee of farm outcomes.")


if __name__ == "__main__":
    main()
