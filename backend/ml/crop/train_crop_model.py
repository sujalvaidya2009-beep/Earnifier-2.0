"""Phase 2 — Crop Recommendation training script (Random Forest Classifier).

Usage (once Crop_recommendation.csv is placed in backend/datasets/):
    backend/.venv/Scripts/python.exe backend/ml/crop/train_crop_model.py

Dataset reference:
    https://www.kaggle.com/datasets/atharvaingle/crop-recommendation-dataset
    License: Apache 2.0
    Columns: N, P, K, temperature, humidity, ph, rainfall, label
"""

from __future__ import annotations

import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.model_selection import train_test_split

FEATURE_ORDER = ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"]
TARGET_COL = "label"

ROOT = Path(__file__).resolve().parents[2]
DATASET_PATH = ROOT / "datasets" / "Crop_recommendation.csv"
ARTIFACT_DIR = Path(__file__).resolve().parent
MODEL_PATH = ARTIFACT_DIR / "crop_rf_bundle.joblib"
REPORT_PATH = ARTIFACT_DIR / "report.md"


def train_and_evaluate(csv_path: Path = DATASET_PATH) -> dict:
    if not csv_path.exists():
        raise FileNotFoundError(
            f"Dataset not found at {csv_path}. "
            "Download Crop_recommendation.csv (Apache 2.0) from Kaggle and place it there."
        )

    df = pd.read_csv(csv_path)
    missing = set(FEATURE_ORDER + [TARGET_COL]) - set(df.columns)
    if missing:
        raise ValueError(f"Dataset is missing required columns: {sorted(missing)}")

    df = df[FEATURE_ORDER + [TARGET_COL]].dropna().copy()
    X = df[FEATURE_ORDER].astype(float)
    y = df[TARGET_COL].astype(str)

    # Stratified split — prevents class imbalance drift and avoids leakage
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    model = RandomForestClassifier(
        n_estimators=200,
        random_state=42,
        n_jobs=-1,
    )
    model.fit(X_train, y_train)

    y_pred = model.predict(X_test)
    labels = sorted(y.unique().tolist())

    metrics = {
        "accuracy": float(accuracy_score(y_test, y_pred)),
        "precision_macro": float(precision_score(y_test, y_pred, average="macro", zero_division=0)),
        "recall_macro": float(recall_score(y_test, y_pred, average="macro", zero_division=0)),
        "f1_macro": float(f1_score(y_test, y_pred, average="macro", zero_division=0)),
        "train_rows": int(len(X_train)),
        "test_rows": int(len(X_test)),
        "num_classes": len(labels),
        "classes": labels,
        "confusion_matrix": confusion_matrix(y_test, y_pred, labels=labels).tolist(),
        "feature_importances": {
            feat: float(imp)
            for feat, imp in zip(FEATURE_ORDER, model.feature_importances_)
        },
        "feature_ranges": {
            feat: {"min": float(X[feat].min()), "max": float(X[feat].max()), "mean": float(X[feat].mean())}
            for feat in FEATURE_ORDER
        },
    }

    bundle = {
        "model": model,
        "feature_order": FEATURE_ORDER,
        "classes": labels,
        "metrics": metrics,
        "model_version": "rf-crop-v1",
        "dataset_source": "kaggle:atharvaingle/crop-recommendation-dataset (Apache 2.0)",
    }
    joblib.dump(bundle, MODEL_PATH)

    cls_report = classification_report(y_test, y_pred, zero_division=0)
    report_md = "\n".join(
        [
            "# Crop Recommendation Model Report",
            "",
            "- **Model:** Random Forest Classifier (`n_estimators=200`, `random_state=42`)",
            "- **Dataset:** `Crop_recommendation.csv` (Apache 2.0, Atharva Ingle)",
            f"- **Fixed Feature Order:** `{FEATURE_ORDER}`",
            f"- **Split:** Stratified 80/20 (`train={metrics['train_rows']}`, `test={metrics['test_rows']}`)",
            "",
            "## Held-Out Test Metrics",
            f"- **Accuracy:** {metrics['accuracy']:.4f}",
            f"- **Macro Precision:** {metrics['precision_macro']:.4f}",
            f"- **Macro Recall:** {metrics['recall_macro']:.4f}",
            f"- **Macro F1:** {metrics['f1_macro']:.4f}",
            "",
            "## Feature Importances",
            "```json",
            json.dumps(metrics["feature_importances"], indent=2),
            "```",
            "",
            "## Per-Class Classification Report",
            "```text",
            cls_report,
            "```",
            "",
            "## Confusion Matrix (row=true, col=pred, alphabetical labels)",
            f"Labels: `{labels}`",
            "```text",
            np.array2string(np.array(metrics["confusion_matrix"])),
            "```",
            "",
            "## Limitations",
            "- The dataset is compiled/augmented from regional averages rather than synchronized field trials.",
            "- Exactly 100 rows per crop (artificially balanced).",
            "- Does not include soil texture, organic carbon, salinity, micronutrients, irrigation, or crop variety.",
            "- Model scores are **relative ranking scores, NOT guarantees of crop yield or success**.",
        ]
    )
    REPORT_PATH.write_text(report_md, encoding="utf-8")
    return metrics


if __name__ == "__main__":
    result = train_and_evaluate()
    print(json.dumps({k: result[k] for k in ("accuracy", "precision_macro", "recall_macro", "f1_macro", "train_rows", "test_rows")}, indent=2))
