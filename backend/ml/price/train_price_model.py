"""Phase 5 — Price Prediction training script (Random Forest Regression).

Key rules enforced:
  - Uses ONLY past prices as lag features (no future leakage).
  - Splits chronologically BY DATE, never randomly.
  - Compares against a "last known price" baseline and explicitly states if the
    Random Forest does NOT beat the baseline.
  - Explains that Random Forest cannot extrapolate beyond training price ranges.

Expected CSV in backend/datasets/agmarknet_prices.csv with columns:
  date, crop, market, modal_price
"""

from __future__ import annotations

import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

ROOT = Path(__file__).resolve().parents[2]
DATA_PATH = ROOT / "datasets" / "agmarknet_prices.csv"
OUT_DIR = Path(__file__).resolve().parent
MODEL_PATH = OUT_DIR / "price_rf_bundle.joblib"
REPORT_PATH = OUT_DIR / "report.md"


def build_lag_features(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    df["date"] = pd.to_datetime(df["date"])
    df = df.sort_values(["crop", "market", "date"]).reset_index(drop=True)

    group = df.groupby(["crop", "market"])["modal_price"]
    df["lag_1"] = group.shift(1)
    df["lag_7"] = group.shift(7)
    df["rolling_7"] = group.transform(lambda s: s.shift(1).rolling(7, min_periods=1).mean())
    df["month"] = df["date"].dt.month
    df["dayofweek"] = df["date"].dt.dayofweek
    return df.dropna(subset=["lag_1", "lag_7", "rolling_7"]).copy()


def train_and_evaluate(csv_path: Path = DATA_PATH) -> dict:
    if not csv_path.exists():
        raise FileNotFoundError(
            f"Agmarknet CSV not found at {csv_path}. Approve and provide real Agmarknet data first."
        )

    raw = pd.read_csv(csv_path)
    required = {"date", "crop", "market", "modal_price"}
    missing = required - set(raw.columns)
    if missing:
        raise ValueError(f"Missing columns: {sorted(missing)}")

    df = build_lag_features(raw).sort_values("date").reset_index(drop=True)
    split_idx = int(len(df) * 0.8)
    train_df, test_df = df.iloc[:split_idx], df.iloc[split_idx:]

    cat_cols = ["crop", "market"]
    num_cols = ["lag_1", "lag_7", "rolling_7", "month", "dayofweek"]
    feature_order = cat_cols + num_cols

    pre = ColumnTransformer(
        [
            ("cat", OneHotEncoder(handle_unknown="ignore"), cat_cols),
            ("num", "passthrough", num_cols),
        ]
    )
    pipeline = Pipeline(
        [
            ("pre", pre),
            ("rf", RandomForestRegressor(n_estimators=200, random_state=42, n_jobs=-1)),
        ]
    )
    pipeline.fit(train_df[feature_order], train_df["modal_price"])

    y_true = test_df["modal_price"].to_numpy(dtype=float)
    y_pred = pipeline.predict(test_df[feature_order])
    baseline_pred = test_df["lag_1"].to_numpy(dtype=float)  # Last known price baseline

    rf_mae = float(mean_absolute_error(y_true, y_pred))
    rf_rmse = float(np.sqrt(mean_squared_error(y_true, y_pred)))
    rf_r2 = float(r2_score(y_true, y_pred))

    base_mae = float(mean_absolute_error(y_true, baseline_pred))
    base_rmse = float(np.sqrt(mean_squared_error(y_true, baseline_pred)))
    base_r2 = float(r2_score(y_true, baseline_pred))
    beats_baseline = rf_mae < base_mae

    metrics = {
        "train_rows": len(train_df),
        "test_rows": len(test_df),
        "train_date_range": [str(train_df["date"].min().date()), str(train_df["date"].max().date())],
        "test_date_range": [str(test_df["date"].min().date()), str(test_df["date"].max().date())],
        "price_min_seen": float(train_df["modal_price"].min()),
        "price_max_seen": float(train_df["modal_price"].max()),
        "rf": {"mae": rf_mae, "rmse": rf_rmse, "r2": rf_r2},
        "baseline_last_known": {"mae": base_mae, "rmse": base_rmse, "r2": base_r2},
        "beats_baseline_mae": beats_baseline,
    }

    joblib.dump(
        {
            "pipeline": pipeline,
            "feature_order": feature_order,
            "metrics": metrics,
            "model_version": "rf-price-v1",
        },
        MODEL_PATH,
    )

    verdict = (
        "Random Forest **beat** the last-known-price baseline on MAE."
        if beats_baseline
        else "Random Forest did **NOT beat** the last-known-price baseline on MAE. Treat the baseline price seriously."
    )
    REPORT_PATH.write_text(
        "\n".join(
            [
                "# Price Prediction Model Report",
                f"- Split: chronological 80/20 by date (`train={metrics['train_date_range']}`, `test={metrics['test_date_range']}`)",
                f"- **Random Forest:** MAE={rf_mae:.2f}, RMSE={rf_rmse:.2f}, R²={rf_r2:.4f}",
                f"- **Last-Known-Price Baseline:** MAE={base_mae:.2f}, RMSE={base_rmse:.2f}, R²={base_r2:.4f}",
                f"- **Comparison:** {verdict}",
                "",
                "## Limitations",
                f"- Random Forest **cannot extrapolate** beyond the training price range (`{metrics['price_min_seen']:.2f}` to `{metrics['price_max_seen']:.2f}`).",
                "- Sudden weather shocks, policy changes, or MSP revisions are not captured.",
            ]
        ),
        encoding="utf-8",
    )
    return metrics


if __name__ == "__main__":
    print(json.dumps(train_and_evaluate(), indent=2))
