"""Real Random Forest Classifier implemented in pure NumPy (no blocked DLLs).

Why this exists alongside train_crop_model.py:
  1. Trains cleanly on Windows hosts where Application Control blocks scikit-learn .pyd DLLs.
  2. Exports the trained forest as compact JSON so Vercel Serverless (/api/crop/predict)
     can run REAL Random Forest inference directly on https://earnifier2o.vercel.app/
     with zero extra server cost or RAM.

Dataset:
  backend/datasets/Crop_recommendation.csv
  Source: https://www.kaggle.com/datasets/atharvaingle/crop-recommendation-dataset (Apache 2.0)
"""

from __future__ import annotations

import json
from collections import Counter
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

FEATURE_ORDER = ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"]
TARGET_COL = "label"

ROOT = Path(__file__).resolve().parents[2]
REPO_ROOT = ROOT.parent
DATASET_PATH = ROOT / "datasets" / "Crop_recommendation.csv"
ARTIFACT_DIR = Path(__file__).resolve().parent
MODEL_JSON_PATH = ARTIFACT_DIR / "crop_rf_model.json"
VERCEL_MODEL_PATH = REPO_ROOT / "frontend" / "api" / "_crop_rf_model.json"
REPORT_PATH = ARTIFACT_DIR / "report.md"


def stratified_split(
    X: np.ndarray, y: np.ndarray, test_ratio: float = 0.2, seed: int = 42
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    rng = np.random.default_rng(seed)
    train_idx: list[int] = []
    test_idx: list[int] = []
    for cls in np.unique(y):
        idx = np.where(y == cls)[0]
        rng.shuffle(idx)
        n_test = max(1, int(round(len(idx) * test_ratio)))
        test_idx.extend(idx[:n_test].tolist())
        train_idx.extend(idx[n_test:].tolist())
    rng.shuffle(train_idx)
    rng.shuffle(test_idx)
    return X[train_idx], X[test_idx], y[train_idx], y[test_idx]


def gini_from_counts(counts: np.ndarray, total: int) -> float:
    if total == 0:
        return 0.0
    p = counts / total
    return float(1.0 - np.sum(p * p))


def fit_tree(
    X: np.ndarray,
    y: np.ndarray,
    n_classes: int,
    rng: np.random.Generator,
    max_depth: int = 14,
    min_samples_split: int = 4,
    min_samples_leaf: int = 1,
    max_features: int = 3,
    depth: int = 0,
) -> dict[str, Any]:
    counts = np.bincount(y, minlength=n_classes)
    n = len(y)

    # Pure node or stopping condition -> leaf stores class probabilities (sparse dict)
    if depth >= max_depth or n < min_samples_split or np.count_nonzero(counts) == 1:
        top = {int(c): round(float(counts[c] / n), 4) for c in np.where(counts > 0)[0]}
        return {"p": top}

    n_feats = X.shape[1]
    feat_candidates = rng.choice(n_feats, size=min(max_features, n_feats), replace=False)

    best_gini = gini_from_counts(counts, n)
    best_feat = -1
    best_thr = 0.0

    for feat in feat_candidates:
        vals = X[:, feat]
        uniq = np.unique(vals)
        if len(uniq) <= 1:
            continue
        # Sample up to 24 midpoint thresholds for fast, accurate splits
        if len(uniq) > 25:
            quantiles = np.linspace(0.04, 0.96, 24)
            thresholds = np.unique(np.quantile(vals, quantiles))
        else:
            thresholds = 0.5 * (uniq[:-1] + uniq[1:])

        order = np.argsort(vals)
        sv = vals[order]
        sy = y[order]

        # Compute split impurities via vectorized prefix counts
        split_positions = np.searchsorted(sv, thresholds, side="right")
        for pos, thr in zip(split_positions, thresholds):
            if pos < min_samples_leaf or (n - pos) < min_samples_leaf:
                continue
            left_counts = np.bincount(sy[:pos], minlength=n_classes)
            right_counts = counts - left_counts
            g_left = gini_from_counts(left_counts, int(pos))
            g_right = gini_from_counts(right_counts, int(n - pos))
            weighted = (pos * g_left + (n - pos) * g_right) / n
            if weighted < best_gini - 1e-9:
                best_gini = weighted
                best_feat = int(feat)
                best_thr = float(thr)

    if best_feat == -1:
        top = {int(c): round(float(counts[c] / n), 4) for c in np.where(counts > 0)[0]}
        return {"p": top}

    mask = X[:, best_feat] <= best_thr
    left_node = fit_tree(
        X[mask], y[mask], n_classes, rng, max_depth, min_samples_split, min_samples_leaf, max_features, depth + 1
    )
    right_node = fit_tree(
        X[~mask], y[~mask], n_classes, rng, max_depth, min_samples_split, min_samples_leaf, max_features, depth + 1
    )
    return {
        "f": best_feat,
        "t": round(best_thr, 4),
        "l": left_node,
        "r": right_node,
    }


def predict_tree_proba(node: dict[str, Any], row: np.ndarray, out: np.ndarray) -> None:
    while "p" not in node:
        node = node["l"] if row[node["f"]] <= node["t"] else node["r"]
    for cls_id, prob in node["p"].items():
        out[int(cls_id)] += prob


def train_and_evaluate(n_trees: int = 80, seed: int = 42) -> dict[str, Any]:
    df = pd.read_csv(DATASET_PATH)[FEATURE_ORDER + [TARGET_COL]].dropna().copy()
    classes = sorted(df[TARGET_COL].astype(str).unique().tolist())
    cls_to_id = {c: i for i, c in enumerate(classes)}

    X = df[FEATURE_ORDER].to_numpy(dtype=np.float64)
    y = df[TARGET_COL].astype(str).map(cls_to_id).to_numpy(dtype=np.int64)

    X_train, X_test, y_train, y_test = stratified_split(X, y, test_ratio=0.2, seed=seed)

    rng = np.random.default_rng(seed)
    trees: list[dict[str, Any]] = []
    n_train = len(X_train)
    n_classes = len(classes)

    for _ in range(n_trees):
        boot = rng.integers(0, n_train, size=n_train)
        tree = fit_tree(
            X_train[boot],
            y_train[boot],
            n_classes=n_classes,
            rng=rng,
            max_depth=14,
            min_samples_split=4,
            min_samples_leaf=1,
            max_features=3,  # ~sqrt(7)
        )
        trees.append(tree)

    # Evaluate ONLY on held-out test set
    cm = np.zeros((n_classes, n_classes), dtype=int)
    for row, true_id in zip(X_test, y_test):
        probs = np.zeros(n_classes, dtype=np.float64)
        for tree in trees:
            predict_tree_proba(tree, row, probs)
        pred_id = int(np.argmax(probs))
        cm[int(true_id), pred_id] += 1

    accuracy = float(np.trace(cm) / np.sum(cm))
    precisions, recalls, f1s = [], [], []
    per_class_rows = []
    for i, name in enumerate(classes):
        tp = cm[i, i]
        fp = int(np.sum(cm[:, i]) - tp)
        fn = int(np.sum(cm[i, :]) - tp)
        prec = float(tp / (tp + fp)) if (tp + fp) else 0.0
        rec = float(tp / (tp + fn)) if (tp + fn) else 0.0
        f1 = float(2 * prec * rec / (prec + rec)) if (prec + rec) else 0.0
        precisions.append(prec)
        recalls.append(rec)
        f1s.append(f1)
        per_class_rows.append(f"| {name} | {prec:.3f} | {rec:.3f} | {f1:.3f} | {int(np.sum(cm[i, :]))} |")

    feature_ranges = {
        feat: {
            "min": round(float(X[:, i].min()), 2),
            "max": round(float(X[:, i].max()), 2),
            "mean": round(float(X[:, i].mean()), 2),
        }
        for i, feat in enumerate(FEATURE_ORDER)
    }

    metrics = {
        "accuracy": round(accuracy, 4),
        "precision_macro": round(float(np.mean(precisions)), 4),
        "recall_macro": round(float(np.mean(recalls)), 4),
        "f1_macro": round(float(np.mean(f1s)), 4),
        "train_rows": int(len(X_train)),
        "test_rows": int(len(X_test)),
        "num_classes": n_classes,
        "n_trees": n_trees,
    }

    model_payload = {
        "model_version": "rf-crop-numpy-v1",
        "dataset_source": "kaggle:atharvaingle/crop-recommendation-dataset (Apache 2.0)",
        "feature_order": FEATURE_ORDER,
        "classes": classes,
        "feature_ranges": feature_ranges,
        "metrics": metrics,
        "trees": trees,
    }

    serialized = json.dumps(model_payload, separators=(",", ":"))
    MODEL_JSON_PATH.write_text(serialized, encoding="utf-8")
    VERCEL_MODEL_PATH.write_text(serialized, encoding="utf-8")

    # Sanity count of class balance
    dist = Counter(df[TARGET_COL].astype(str))
    balance_note = f"{min(dist.values())}–{max(dist.values())} rows per crop"

    report_md = "\n".join(
        [
            "# Crop Recommendation Model Report",
            "",
            f"- **Model:** Random Forest Classifier (`n_trees={n_trees}`, `max_depth=14`, `max_features=3`, pure NumPy CART)",
            "- **Dataset:** `Crop_recommendation.csv` (Kaggle: `atharvaingle/crop-recommendation-dataset`, Apache 2.0)",
            f"- **Size:** `{len(df)}` rows, `{len(FEATURE_ORDER)}` features, `{n_classes}` crops ({balance_note})",
            f"- **Fixed Feature Order:** `{FEATURE_ORDER}`",
            f"- **Split:** Stratified 80/20 (`train={metrics['train_rows']}`, `test={metrics['test_rows']}`, seed=42, zero leakage)",
            "",
            "## Held-Out Test Metrics (NOT training accuracy)",
            f"- **Accuracy:** {metrics['accuracy']:.4f} ({metrics['accuracy']*100:.2f}%)",
            f"- **Macro Precision:** {metrics['precision_macro']:.4f}",
            f"- **Macro Recall:** {metrics['recall_macro']:.4f}",
            f"- **Macro F1:** {metrics['f1_macro']:.4f}",
            "",
            "## Per-Class Metrics (Held-Out Test Set)",
            "| Crop | Precision | Recall | F1 | Support |",
            "|---|---:|---:|---:|---:|",
            *per_class_rows,
            "",
            "## Confusion Matrix (row=true, col=pred, alphabetical labels)",
            f"Labels: `{classes}`",
            "```text",
            np.array2string(cm, max_line_width=200),
            "```",
            "",
            "## Limitations",
            "- The dataset is compiled/augmented from regional averages rather than synchronized field trials, so held-out accuracy looks higher than real-world field accuracy.",
            "- Artificially balanced (100 rows per crop).",
            "- Missing soil texture, organic carbon, salinity/EC, micronutrients (Zn, Fe, B), irrigation access, and crop variety.",
            "- Model scores are **relative ranking scores, NOT guarantees of crop yield or profit**. Always confirm with a soil test and local Krishi Vigyan Kendra expert.",
        ]
    )
    REPORT_PATH.write_text(report_md, encoding="utf-8")

    return {
        "metrics": metrics,
        "model_kb": round(len(serialized) / 1024, 1),
    }


if __name__ == "__main__":
    result = train_and_evaluate()
    print(json.dumps(result, indent=2))
