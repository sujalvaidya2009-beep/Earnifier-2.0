from pathlib import Path
from uuid import UUID

from fastapi.testclient import TestClient

from tests.conftest import (
    ADMIN_ID,
    ADMIN_TOKEN,
    BUYER_TOKEN,
    FARMER_ID,
    FARMER_TOKEN,
)


def test_health_endpoint_ok(client: TestClient) -> None:
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["supabase_configured"] is True
    assert res.headers.get("X-Content-Type-Options") == "nosniff"
    assert res.headers.get("X-Frame-Options") == "DENY"


def test_profile_requires_auth(client: TestClient) -> None:
    res = client.get("/api/me")
    assert res.status_code == 401


def test_profile_rejects_invalid_token(client: TestClient) -> None:
    res = client.get("/api/me", headers={"Authorization": "Bearer not-a-real-token"})
    assert res.status_code == 401


def test_profile_returns_own_data(client: TestClient) -> None:
    res = client.get("/api/me", headers={"Authorization": f"Bearer {FARMER_TOKEN}"})
    assert res.status_code == 200
    body = res.json()
    assert body["id"] == FARMER_ID
    assert body["email"] == "asha@example.com"
    assert body["role"] == "farmer"
    assert body["preferred_language"] == "mr"


def test_profile_update_valid_fields(client: TestClient) -> None:
    res = client.patch(
        "/api/me",
        headers={"Authorization": f"Bearer {FARMER_TOKEN}"},
        json={"full_name": "Asha S. Patil", "preferred_language": "hi", "phone": "+919988776655"},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["full_name"] == "Asha S. Patil"
    assert body["preferred_language"] == "hi"
    assert body["phone"] == "+919988776655"


def test_profile_update_blocks_empty_payload(client: TestClient) -> None:
    res = client.patch(
        "/api/me",
        headers={"Authorization": f"Bearer {FARMER_TOKEN}"},
        json={},
    )
    assert res.status_code == 400


def test_profile_update_blocks_role_escalation(client: TestClient) -> None:
    res = client.patch(
        "/api/me",
        headers={"Authorization": f"Bearer {FARMER_TOKEN}"},
        json={"role": "admin"},
    )
    assert res.status_code == 422


def test_profile_update_blocks_approval_escalation(client: TestClient) -> None:
    res = client.patch(
        "/api/me",
        headers={"Authorization": f"Bearer {BUYER_TOKEN}"},
        json={"is_approved": True},
    )
    assert res.status_code == 422


def test_profile_update_rejects_bad_phone_and_language(client: TestClient) -> None:
    bad_phone = client.patch(
        "/api/me",
        headers={"Authorization": f"Bearer {FARMER_TOKEN}"},
        json={"phone": "abc"},
    )
    assert bad_phone.status_code == 422

    bad_lang = client.patch(
        "/api/me",
        headers={"Authorization": f"Bearer {FARMER_TOKEN}"},
        json={"preferred_language": "fr"},
    )
    assert bad_lang.status_code == 422


def test_profile_update_rejects_oversized_name(client: TestClient) -> None:
    res = client.patch(
        "/api/me",
        headers={"Authorization": f"Bearer {FARMER_TOKEN}"},
        json={"full_name": "A" * 500},
    )
    assert res.status_code == 422


def test_locations_cross_user_isolation(client: TestClient) -> None:
    # Farmer sees their own seeded location
    farmer_locs = client.get(
        "/api/me/locations",
        headers={"Authorization": f"Bearer {FARMER_TOKEN}"},
    )
    assert farmer_locs.status_code == 200
    assert len(farmer_locs.json()) == 1

    # Buyer must NOT see Farmer's private location
    buyer_locs = client.get(
        "/api/me/locations",
        headers={"Authorization": f"Bearer {BUYER_TOKEN}"},
    )
    assert buyer_locs.status_code == 200
    assert buyer_locs.json() == []

    # Buyer must NOT be able to delete Farmer's location
    farmer_loc_id = str(UUID(int=101))
    del_res = client.delete(
        f"/api/me/locations/{farmer_loc_id}",
        headers={"Authorization": f"Bearer {BUYER_TOKEN}"},
    )
    assert del_res.status_code == 404


def test_location_create_validation(client: TestClient) -> None:
    invalid = client.post(
        "/api/me/locations",
        headers={"Authorization": f"Bearer {FARMER_TOKEN}"},
        json={
            "label": "North Field",
            "state": "Maharashtra",
            "district": "Pune",
            "pincode": "000123",  # Invalid Indian pincode starting with 0
            "latitude": 120.0,    # Out of range
        },
    )
    assert invalid.status_code == 422

    valid = client.post(
        "/api/me/locations",
        headers={"Authorization": f"Bearer {FARMER_TOKEN}"},
        json={
            "label": "North Field",
            "state": "Maharashtra",
            "district": "Pune",
            "pincode": "411001",
            "latitude": 18.5204,
            "longitude": 73.8567,
            "is_primary": False,
        },
    )
    assert valid.status_code == 201
    assert valid.json()["pincode"] == "411001"


def test_oversized_payload_rejected(client: TestClient) -> None:
    res = client.patch(
        "/api/me",
        headers={
            "Authorization": f"Bearer {FARMER_TOKEN}",
            "Content-Type": "application/json",
        },
        content='{"full_name":"' + ("x" * 70000) + '"}',
    )
    assert res.status_code == 413


def test_admin_endpoint_role_enforcement(client: TestClient) -> None:
    # Unauthenticated -> 401
    assert client.get("/api/admin/ping").status_code == 401

    # Farmer -> 403
    farmer_res = client.get(
        "/api/admin/ping",
        headers={"Authorization": f"Bearer {FARMER_TOKEN}"},
    )
    assert farmer_res.status_code == 403

    # Buyer -> 403
    buyer_res = client.get(
        "/api/admin/ping",
        headers={"Authorization": f"Bearer {BUYER_TOKEN}"},
    )
    assert buyer_res.status_code == 403

    # Admin -> 200
    admin_res = client.get(
        "/api/admin/ping",
        headers={"Authorization": f"Bearer {ADMIN_TOKEN}"},
    )
    assert admin_res.status_code == 200
    assert admin_res.json()["admin_user_id"] == ADMIN_ID


def test_sql_migration_blocks_public_admin_signup_and_enables_rls() -> None:
    sql_path = Path("app/database/migrations/001_phase1_profiles.sql")
    sql = sql_path.read_text(encoding="utf-8")
    assert "ENABLE ROW LEVEL SECURITY" in sql
    assert "requested_role NOT IN ('farmer', 'buyer', 'supplier')" in sql
    assert "prevent_privilege_escalation" in sql
    assert "initial_approved := (requested_role <> 'supplier')" in sql
    assert "public.is_admin(auth.uid())" in sql
