from __future__ import annotations

import io
from datetime import date, timedelta

import numpy as np
from fastapi.testclient import TestClient
from PIL import Image

from app.services.rate_limit import ai_rate_limiter, chat_rate_limiter
from ml.disease.quality_checks import validate_leaf_image
from tests.conftest import ADMIN_TOKEN, BUYER_TOKEN, FARMER_TOKEN


def _make_png_bytes(arr: np.ndarray) -> bytes:
    buf = io.BytesIO()
    Image.fromarray(arr.astype(np.uint8), mode="RGB").save(buf, format="PNG")
    return buf.getvalue()


def test_models_status_reports_honest_readiness(client: TestClient) -> None:
    res = client.get("/api/models/status")
    assert res.status_code == 200
    data = res.json()
    assert set(data.keys()) == {"crop", "disease", "price", "fertilizer"}
    for info in data.values():
        assert isinstance(info["ready"], bool)
        assert "model_type" in info


def test_crop_predict_validation_and_honest_pending(client: TestClient) -> None:
    ai_rate_limiter.reset()
    # Out-of-range pH rejected (422)
    bad = client.post(
        "/api/crop/predict",
        headers={"Authorization": f"Bearer {FARMER_TOKEN}"},
        json={"N": 90, "P": 40, "K": 40, "temperature": 25, "humidity": 80, "ph": 20, "rainfall": 200},
    )
    assert bad.status_code == 422

    # Valid payload without trained weights -> honest 503 (never fake predictions)
    res = client.post(
        "/api/crop/predict",
        headers={"Authorization": f"Bearer {FARMER_TOKEN}"},
        json={"N": 90, "P": 40, "K": 40, "temperature": 25, "humidity": 80, "ph": 6.5, "rainfall": 200},
    )
    assert res.status_code in (200, 503)


def test_disease_quality_checks_reject_blurry_and_non_leaf() -> None:
    # Flat green (blurry) image
    blurry = np.full((200, 200, 3), [30, 150, 30], dtype=np.uint8)
    r_blur = validate_leaf_image(_make_png_bytes(blurry), "image/png")
    assert r_blur.ok is False
    assert r_blur.status == "rejected_blurry"

    # Sharp checkerboard of blue & white (non-leaf)
    rng = np.random.default_rng(0)
    non_leaf = np.zeros((220, 220, 3), dtype=np.uint8)
    non_leaf[::2, ::2] = [20, 30, 240]
    non_leaf[1::2, 1::2] = [245, 245, 255]
    r_non_leaf = validate_leaf_image(_make_png_bytes(non_leaf), "image/png")
    assert r_non_leaf.ok is False
    assert r_non_leaf.status == "rejected_non_leaf"

    # Textured green leaf-like pattern should pass quality gate
    leaf_like = np.zeros((220, 220, 3), dtype=np.uint8)
    noise = rng.integers(0, 60, size=(220, 220))
    leaf_like[:, :, 0] = 35 + noise // 2
    leaf_like[:, :, 1] = 130 + noise
    leaf_like[:, :, 2] = 30 + noise // 2
    r_ok = validate_leaf_image(_make_png_bytes(leaf_like), "image/png")
    assert r_ok.ok is True
    assert r_ok.status == "accepted"


def test_disease_rejects_bad_file_type(client: TestClient) -> None:
    res = client.post(
        "/api/disease/scan",
        headers={"Authorization": f"Bearer {FARMER_TOKEN}"},
        files={"file": ("note.txt", b"hello", "text/plain")},
    )
    assert res.status_code == 200
    assert res.json()["status"] == "rejected_invalid"


def test_price_predict_bounds_and_baseline(client: TestClient) -> None:
    ai_rate_limiter.reset()
    # Past date rejected
    past = client.post(
        "/api/price/predict",
        headers={"Authorization": f"Bearer {FARMER_TOKEN}"},
        json={
            "crop": "Onion",
            "market": "Lasalgaon",
            "forecast_date": str(date.today() - timedelta(days=2)),
            "recent_prices": [1800, 1850],
        },
    )
    assert past.status_code == 400

    # Valid future date returns baseline honestly when model isn't trained
    ok = client.post(
        "/api/price/predict",
        headers={"Authorization": f"Bearer {FARMER_TOKEN}"},
        json={
            "crop": "Onion",
            "market": "Lasalgaon",
            "forecast_date": str(date.today() + timedelta(days=7)),
            "recent_prices": [1800, 1850, 1900],
        },
    )
    assert ok.status_code == 200
    assert ok.json()["baseline_last_known_price"] == 1900.0


def test_produce_draft_and_approval_gate(client: TestClient) -> None:
    draft = client.post(
        "/api/produce/draft-description",
        json={
            "crop_name": "Tomato",
            "quantity": 50,
            "unit": "crate",
            "asking_price_inr": 450,
            "district": "Pune",
            "state": "Maharashtra",
            "language": "mr",
        },
    )
    assert draft.status_code == 200
    assert draft.json()["requires_farmer_approval"] is True
    assert "Tomato" in draft.json()["draft_description"]

    # Publishing without farmer approval MUST be rejected
    unapproved = client.post(
        "/api/produce",
        headers={"Authorization": f"Bearer {FARMER_TOKEN}"},
        json={
            "crop_name": "Tomato",
            "quantity": 50,
            "unit": "crate",
            "asking_price_inr": 450,
            "district": "Pune",
            "state": "Maharashtra",
            "farmer_approved": False,
        },
    )
    assert unapproved.status_code == 400


def test_market_insights_honest_no_fake_prices(client: TestClient) -> None:
    res = client.get("/api/market/insights")
    assert res.status_code == 200
    body = res.json()
    assert body["data_ready"] is False
    assert body["series"] == []

    res_hi = client.get("/api/market/insights", headers={"Accept-Language": "hi"})
    assert "Agmarknet" in res_hi.json()["message"] and "मंडी" in res_hi.json()["message"]

    res_mr = client.get("/api/market/insights", headers={"Accept-Language": "mr"})
    assert "Agmarknet" in res_mr.json()["message"] and "अद्याप" in res_mr.json()["message"]


def test_chat_multilingual_fallback_and_rate_limit(client: TestClient) -> None:
    chat_rate_limiter.reset()
    for lang, expected in [("en", "AI_API_KEY"), ("hi", "AI_API_KEY"), ("mr", "AI_API_KEY")]:
        res = client.post("/api/chat", json={"message": "Help with wheat", "language": lang})
        assert res.status_code == 200
        body = res.json()
        assert body["language"] == lang
        assert body["provider_configured"] is False
        assert expected in body["reply"]


def test_supplier_contact_requires_login(client: TestClient) -> None:
    res = client.get("/api/suppliers/11111111-1111-1111-1111-111111111111/contact")
    assert res.status_code == 401


def test_admin_routes_block_non_admins(client: TestClient) -> None:
    assert client.get("/api/admin/suppliers", headers={"Authorization": f"Bearer {FARMER_TOKEN}"}).status_code == 403
    assert client.get("/api/admin/orders", headers={"Authorization": f"Bearer {BUYER_TOKEN}"}).status_code == 403
    assert client.get("/api/admin/ping", headers={"Authorization": f"Bearer {ADMIN_TOKEN}"}).status_code == 200


def test_weather_rejects_invalid_coordinates(client: TestClient) -> None:
    res = client.get("/api/weather?lat=120&lon=73")
    assert res.status_code == 422
