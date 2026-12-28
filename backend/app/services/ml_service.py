"""Loads real trained ML bundles only when present on disk. Never fakes predictions."""

from __future__ import annotations

from pathlib import Path
from typing import Any

import joblib

ML_ROOT = Path(__file__).resolve().parents[2] / "ml"

CROP_MODEL_PATH = ML_ROOT / "crop" / "crop_rf_bundle.joblib"
CROP_JSON_MODEL_PATH = ML_ROOT / "crop" / "crop_rf_model.json"
DISEASE_MODEL_PATH = ML_ROOT / "disease" / "mobilenetv2_disease.keras"
DISEASE_CLASSES_PATH = ML_ROOT / "disease" / "classes.json"
PRICE_MODEL_PATH = ML_ROOT / "price" / "price_rf_bundle.joblib"
FERT_MODEL_PATH = ML_ROOT / "fertilizer" / "fertilizer_dt_bundle.joblib"


def get_models_status() -> dict[str, dict[str, Any]]:
    return {
        "crop": {
            "ready": CROP_MODEL_PATH.exists() or CROP_JSON_MODEL_PATH.exists(),
            "model_type": "Random Forest Classifier",
            "dataset_needed": "backend/datasets/Crop_recommendation.csv (Apache 2.0)",
        },
        "disease": {
            "ready": DISEASE_MODEL_PATH.exists() and DISEASE_CLASSES_PATH.exists(),
            "model_type": "CNN Transfer Learning (MobileNetV2)",
            "dataset_needed": "backend/datasets/plantvillage/ (+ optional plantdoc_test/)",
        },
        "price": {
            "ready": PRICE_MODEL_PATH.exists(),
            "model_type": "Random Forest Regression",
            "dataset_needed": "backend/datasets/agmarknet_prices.csv (data.gov.in)",
        },
        "fertilizer": {
            "ready": FERT_MODEL_PATH.exists(),
            "model_type": "Decision Tree Classifier",
            "dataset_needed": "backend/datasets/fertilizer_dataset.csv (approved public dataset)",
        },
    }


def load_crop_bundle() -> dict[str, Any] | None:
    if not CROP_MODEL_PATH.exists():
        return None
    return joblib.load(CROP_MODEL_PATH)


def load_price_bundle() -> dict[str, Any] | None:
    if not PRICE_MODEL_PATH.exists():
        return None
    return joblib.load(PRICE_MODEL_PATH)


def load_fertilizer_bundle() -> dict[str, Any] | None:
    if not FERT_MODEL_PATH.exists():
        return None
    return joblib.load(FERT_MODEL_PATH)
