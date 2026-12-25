"""Phase 5 — Fertilizer Recommendation training script (Decision Tree Classifier).

Uses ONLY the columns present in the approved public dataset. Never invents
dosages; outputs fertilizer category, reason, and soil-test guidance.

Expected CSV in backend/datasets/fertilizer_dataset.csv.
"""

from __future__ import annotations

import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder
from sklearn.tree import DecisionTreeClassifier

ROOT = Path(__file__).resolve().parents[2]
DATA_PATH = ROOT / "datasets" / "fertilizer_dataset.csv"
OUT_DIR = Path(__file__).resolve().parent
MODEL_PATH = OUT_DIR / "fertilizer_dt_bundle.joblib"
REPORT_PATH = OUT_DIR / "report.md"


def train_and_evaluate(csv_path: Path = DATA_PATH, target_col: str = "Fertilizer Name") -> dict:
    if not csv_path.exists():
        raise FileNotFoundError(
            f"Fertilizer dataset not found at {csv_path}. Approve a documented public dataset first."
        )

    df = pd.read_csv(csv_path).dropna().copy()
    if target_col not in df.columns:
        raise ValueError(f"Target column '{target_col}' not found. Available: {list(df.columns)}")

    feature_cols = [c for c in df.columns if c != target_col]
    cat_cols = [c for c in feature_cols if df[c].dtype == "object"]
    num_cols = [c for c in feature_cols if c not in cat_cols]

    X_train, X_test, y_train, y_test = train_test_split(
        df[feature_cols], df[target_col].astype(str), test_size=0.2, random_state=42, stratify=df[target_col].astype(str)
    )

    pre = ColumnTransformer(
        [
            ("cat", OneHotEncoder(handle_unknown="ignore"), cat_cols),
            ("num", "passthrough", num_cols),
        ]
    )
    pipe = Pipeline(
        [
            ("pre", pre),
            ("dt", DecisionTreeClassifier(max_depth=8, random_state=42)),
        ]
    )
    pipe.fit(X_train, y_train)
    y_pred = pipe.predict(X_test)
    labels = sorted(df[target_col].astype(str).unique().tolist())

    metrics = {
        "accuracy": float(accuracy_score(y_test, y_pred)),
        "precision_macro": float(precision_score(y_test, y_pred, average="macro", zero_division=0)),
        "recall_macro": float(recall_score(y_test, y_pred, average="macro", zero_division=0)),
        "f1_macro": float(f1_score(y_test, y_pred, average="macro", zero_division=0)),
        "feature_cols": feature_cols,
        "cat_cols": cat_cols,
        "num_cols": num_cols,
        "classes": labels,
        "confusion_matrix": confusion_matrix(y_test, y_pred, labels=labels).tolist(),
    }

    joblib.dump(
        {
            "pipeline": pipe,
            "feature_cols": feature_cols,
            "cat_cols": cat_cols,
            "num_cols": num_cols,
            "classes": labels,
            "metrics": metrics,
            "model_version": "dt-fert-v1",
        },
        MODEL_PATH,
    )

    REPORT_PATH.write_text(
        "\n".join(
            [
                "# Fertilizer Recommendation Model Report",
                f"- **Columns used:** `{feature_cols}`",
                f"- **Accuracy:** {metrics['accuracy']:.4f} | **Macro F1:** {metrics['f1_macro']:.4f}",
                "",
                "## Classification Report",
                "```text",
                classification_report(y_test, y_pred, zero_division=0),
                "```",
                "",
                "## Confusion Matrix",
                f"Labels: `{labels}`",
                "```text",
                np.array2string(np.array(metrics["confusion_matrix"])),
                "```",
                "",
                "## Limitations",
                "- Small public fertilizer datasets can overfit easily.",
                "- **Never invent exact dosages.** Always recommend a lab soil test and local agriculture expert.",
            ]
        ),
        encoding="utf-8",
    )
    return metrics


if __name__ == "__main__":
    print(json.dumps(train_and_evaluate(), indent=2))
