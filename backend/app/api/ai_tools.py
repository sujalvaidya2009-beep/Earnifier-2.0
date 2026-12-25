from datetime import date
from typing import Any

import numpy as np
import pandas as pd
from fastapi import APIRouter, Depends, File, HTTPException, Request, UploadFile, status

from app.config import Settings, get_settings
from app.database.supabase_client import create_user_scoped_client
from app.schemas.platform import (
    CropOption,
    CropPredictRequest,
    CropPredictResponse,
    DiseaseScanResponse,
    FertilizerPredictRequest,
    PricePredictRequest,
)
from app.services.auth_service import AuthenticatedUser, get_current_user
from app.services.messages import get_lang, msg
from app.services.ml_service import (
    DISEASE_CLASSES_PATH,
    DISEASE_MODEL_PATH,
    get_models_status,
    load_crop_bundle,
    load_fertilizer_bundle,
    load_price_bundle,
)
from app.services.rate_limit import rate_limit_ai
from ml.disease.quality_checks import MAX_IMAGE_BYTES, validate_leaf_image

router = APIRouter(prefix="/api", tags=["ai-tools"])

CROP_DISCLAIMER = (
    "Model scores are relative rankings based on the approved dataset — NOT a guarantee of yield "
    "or profit. Confirm with a soil test and local agriculture expert."
)


@router.get("/models/status")
def models_status() -> dict[str, Any]:
    return get_models_status()


@router.post("/crop/predict", response_model=CropPredictResponse, dependencies=[Depends(rate_limit_ai)])
def predict_crop(
    request: Request,
    payload: CropPredictRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> CropPredictResponse:
    lang = get_lang(request)
    bundle = load_crop_bundle()
    if bundle is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=msg("crop_model_pending", lang),
        )

    model = bundle["model"]
    feature_order: list[str] = bundle["feature_order"]
    ranges: dict[str, dict[str, float]] = bundle["metrics"].get("feature_ranges", {})

    values = payload.model_dump()
    X_df = pd.DataFrame([[float(values[f]) for f in feature_order]], columns=feature_order)
    probs = model.predict_proba(X_df)[0]
    classes = list(model.classes_)
    top_idx = np.argsort(probs)[::-1][:3]

    top_crops: list[CropOption] = []
    for idx in top_idx:
        crop_name = str(classes[idx])
        score = round(float(probs[idx]), 4)
        notes = []
        for feat in ("rainfall", "temperature", "ph"):
            r = ranges.get(feat)
            if r and (values[feat] < r["min"] or values[feat] > r["max"]):
                notes.append(f"{feat} is outside training range ({r['min']:.1f}–{r['max']:.1f})")
        explanation = (
            f"Relative model score {score * 100:.1f}% based on NPK, pH, temperature, humidity, and rainfall."
            + (f" Note: {'; '.join(notes)}." if notes else "")
        )
        top_crops.append(CropOption(crop=crop_name, score=score, explanation=explanation))

    saved = False
    pred_id: str | None = None
    if settings.supabase_configured:
        try:
            scoped = create_user_scoped_client(settings, user.access_token)
            res = (
                scoped.table("crop_predictions")
                .insert(
                    {
                        "user_id": str(user.id),
                        "nitrogen": payload.N,
                        "phosphorus": payload.P,
                        "potassium": payload.K,
                        "temperature": payload.temperature,
                        "humidity": payload.humidity,
                        "ph": payload.ph,
                        "rainfall": payload.rainfall,
                        "top_predictions": [c.model_dump() for c in top_crops],
                        "model_version": bundle.get("model_version", "rf-crop-v1"),
                        "explanation": top_crops[0].explanation if top_crops else "",
                    }
                )
                .execute()
            )
            rows = getattr(res, "data", None) or []
            if rows:
                saved = True
                pred_id = str(rows[0].get("id"))
        except Exception:
            saved = False

    return CropPredictResponse(
        model_version=bundle.get("model_version", "rf-crop-v1"),
        top_crops=top_crops,
        disclaimer=msg("crop_disclaimer", lang),
        saved=saved,
        prediction_id=pred_id,
    )


@router.get("/crop/predictions")
def list_crop_predictions(
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> list[dict[str, Any]]:
    scoped = create_user_scoped_client(settings, user.access_token)
    res = (
        scoped.table("crop_predictions")
        .select("*")
        .eq("user_id", str(user.id))
        .order("created_at", desc=True)
        .limit(20)
        .execute()
    )
    return list(getattr(res, "data", None) or [])


@router.post("/disease/scan", response_model=DiseaseScanResponse, dependencies=[Depends(rate_limit_ai)])
async def scan_disease(
    request: Request,
    file: UploadFile = File(...),
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> DiseaseScanResponse:
    lang = get_lang(request)
    raw = await file.read(MAX_IMAGE_BYTES + 1)
    quality = validate_leaf_image(raw, file.content_type)

    if not quality.ok:
        return DiseaseScanResponse(
            status=quality.status,  # type: ignore[arg-type]
            sharpness_score=quality.sharpness_score,
            plant_color_ratio=quality.plant_color_ratio,
            message=quality.reason,
            rejection_warning=msg("disease_rejection_warning", lang),
            saved=False,
        )

    model_ready = DISEASE_MODEL_PATH.exists() and DISEASE_CLASSES_PATH.exists()
    if not model_ready:
        saved = False
        if settings.supabase_configured:
            try:
                scoped = create_user_scoped_client(settings, user.access_token)
                scoped.table("disease_scans").insert(
                    {
                        "user_id": str(user.id),
                        "predicted_label": "Pending model training",
                        "confidence": None,
                        "status": "model_pending",
                        "rejection_reason": None,
                    }
                ).execute()
                saved = True
            except Exception:
                saved = False
        return DiseaseScanResponse(
            status="model_pending",
            sharpness_score=quality.sharpness_score,
            plant_color_ratio=quality.plant_color_ratio,
            message=msg("disease_model_pending", lang),
            rejection_warning=msg("disease_rejection_warning", lang),
            saved=saved,
        )

    # Real inference path once weights exist
    raise HTTPException(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        detail="Trained model detected; enable TensorFlow runtime on host to serve predictions.",
    )


@router.get("/disease/scans")
def list_disease_scans(
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> list[dict[str, Any]]:
    scoped = create_user_scoped_client(settings, user.access_token)
    res = (
        scoped.table("disease_scans")
        .select("*")
        .eq("user_id", str(user.id))
        .order("created_at", desc=True)
        .limit(20)
        .execute()
    )
    return list(getattr(res, "data", None) or [])


@router.post("/price/predict", dependencies=[Depends(rate_limit_ai)])
def predict_price(
    request: Request,
    payload: PricePredictRequest,
    user: AuthenticatedUser = Depends(get_current_user),
) -> dict[str, Any]:
    _ = user
    lang = get_lang(request)
    days_ahead = (payload.forecast_date - date.today()).days
    if days_ahead < 1 or days_ahead > 30:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=msg("price_date_range", lang),
        )

    bundle = load_price_bundle()
    baseline = round(float(payload.recent_prices[-1]), 2)
    if bundle is None:
        return {
            "status": "model_pending",
            "crop": payload.crop,
            "market": payload.market,
            "forecast_date": str(payload.forecast_date),
            "baseline_last_known_price": baseline,
            "predicted_price": None,
            "note": msg("price_model_pending", lang),
        }

    pipe = bundle["pipeline"]
    lag_1 = float(payload.recent_prices[-1])
    lag_7 = float(payload.recent_prices[0]) if len(payload.recent_prices) >= 7 else lag_1
    rolling_7 = float(np.mean(payload.recent_prices[-7:]))
    row = pd.DataFrame(
        [
            {
                "crop": payload.crop,
                "market": payload.market,
                "lag_1": lag_1,
                "lag_7": lag_7,
                "rolling_7": rolling_7,
                "month": payload.forecast_date.month,
                "dayofweek": payload.forecast_date.weekday(),
            }
        ]
    )
    pred = round(float(pipe.predict(row)[0]), 2)
    return {
        "status": "ok",
        "crop": payload.crop,
        "market": payload.market,
        "forecast_date": str(payload.forecast_date),
        "predicted_price": pred,
        "baseline_last_known_price": baseline,
        "beats_baseline_mae": bundle["metrics"]["beats_baseline_mae"],
        "price_range_seen": [
            bundle["metrics"]["price_min_seen"],
            bundle["metrics"]["price_max_seen"],
        ],
        "note": (
            "Random Forest cannot predict beyond prices seen in training. "
            "Compare this forecast against the last-known-price baseline."
        ),
    }


@router.post("/fertilizer/predict", dependencies=[Depends(rate_limit_ai)])
def predict_fertilizer(
    request: Request,
    payload: FertilizerPredictRequest,
    user: AuthenticatedUser = Depends(get_current_user),
) -> dict[str, Any]:
    _ = user
    lang = get_lang(request)
    bundle = load_fertilizer_bundle()
    if bundle is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=msg("fertilizer_model_pending", lang),
        )

    feature_cols: list[str] = bundle["feature_cols"]
    missing = [c for c in feature_cols if c not in payload.inputs]
    if missing:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=f"Missing required model inputs: {missing}",
        )

    row = pd.DataFrame([{c: payload.inputs[c] for c in feature_cols}])
    category = str(bundle["pipeline"].predict(row)[0])
    return {
        "recommended_category": category,
        "model_version": bundle.get("model_version", "dt-fert-v1"),
        "reason": "Matched input pattern against the Decision Tree trained on the approved dataset.",
        "disclaimer": (
            "Do not apply fertilizers blindly. This tool never prescribes exact dosages — "
            "confirm with a lab soil test and local agriculture expert."
        ),
    }
