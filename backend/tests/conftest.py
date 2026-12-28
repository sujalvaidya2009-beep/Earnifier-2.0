from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any
from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from app.config import Settings, get_settings
from app.main import create_app


@dataclass
class FakeResult:
    data: list[dict[str, Any]]


class FakeTableQuery:
    def __init__(self, store: dict[str, list[dict[str, Any]]], table_name: str, user_id: str | None = None):
        self._store = store
        self._table = table_name
        self._user_id = user_id
        self._op = "select"
        self._payload: dict[str, Any] = {}
        self._filters: list[tuple[str, str]] = []
        self._limit: int | None = None

    def select(self, *_args: Any) -> "FakeTableQuery":
        self._op = "select"
        return self

    def insert(self, data: dict[str, Any]) -> "FakeTableQuery":
        self._op = "insert"
        self._payload = dict(data)
        return self

    def update(self, data: dict[str, Any]) -> "FakeTableQuery":
        self._op = "update"
        self._payload = dict(data)
        return self

    def delete(self) -> "FakeTableQuery":
        self._op = "delete"
        return self

    def eq(self, key: str, value: str) -> "FakeTableQuery":
        self._filters.append((key, str(value)))
        return self

    def order(self, *_args: Any, **_kwargs: Any) -> "FakeTableQuery":
        return self

    def limit(self, count: int) -> "FakeTableQuery":
        self._limit = count
        return self

    def _matches(self, row: dict[str, Any]) -> bool:
        return all(str(row.get(k)) == v for k, v in self._filters)

    def _is_visible_to_user(self, row: dict[str, Any]) -> bool:
        if self._user_id is None:
            return False
        if self._table == "profiles":
            # Simulates RLS: users only see their own profile unless admin
            caller = next((p for p in self._store["profiles"] if p["id"] == self._user_id), None)
            is_admin = caller is not None and caller.get("role") == "admin"
            return row.get("id") == self._user_id or is_admin
        if self._table == "farmer_locations":
            return row.get("user_id") == self._user_id
        return False

    def execute(self) -> FakeResult:
        rows = self._store.setdefault(self._table, [])
        now = datetime.now(timezone.utc).isoformat()

        if self._op == "select":
            matched = [r for r in rows if self._is_visible_to_user(r) and self._matches(r)]
            if self._limit is not None:
                matched = matched[: self._limit]
            return FakeResult(data=[dict(r) for r in matched])

        if self._op == "insert":
            # Simulates RLS WITH CHECK (auth.uid() = user_id)
            if self._table == "farmer_locations" and self._payload.get("user_id") != self._user_id:
                raise PermissionError("RLS violation on insert")
            new_row = dict(self._payload)
            new_row.setdefault("id", f"00000000-0000-0000-0000-{len(rows) + 1:012d}")
            new_row.setdefault("created_at", now)
            new_row.setdefault("updated_at", now)
            rows.append(new_row)
            return FakeResult(data=[dict(new_row)])

        if self._op == "update":
            updated = []
            for row in rows:
                if self._is_visible_to_user(row) and self._matches(row):
                    row.update(self._payload)
                    row["updated_at"] = now
                    updated.append(dict(row))
            return FakeResult(data=updated)

        if self._op == "delete":
            deleted = []
            remaining = []
            for row in rows:
                if self._is_visible_to_user(row) and self._matches(row):
                    deleted.append(dict(row))
                else:
                    remaining.append(row)
            self._store[self._table] = remaining
            return FakeResult(data=deleted)

        return FakeResult(data=[])


class FakeAuth:
    def __init__(self, tokens: dict[str, dict[str, str]]):
        self._tokens = tokens

    def get_user(self, token: str) -> Any:
        info = self._tokens.get(token)
        if not info:
            raise ValueError("Invalid token")

        @dataclass
        class _User:
            id: str
            email: str

        @dataclass
        class _Resp:
            user: _User

        return _Resp(user=_User(id=info["id"], email=info["email"]))


class FakeSupabaseClient:
    def __init__(
        self,
        store: dict[str, list[dict[str, Any]]],
        tokens: dict[str, dict[str, str]],
        scoped_user_id: str | None = None,
    ):
        self.auth = FakeAuth(tokens)
        self._store = store
        self._scoped_user_id = scoped_user_id

    def table(self, name: str) -> FakeTableQuery:
        return FakeTableQuery(self._store, name, self._scoped_user_id)


FARMER_ID = "11111111-1111-1111-1111-111111111111"
BUYER_ID = "22222222-2222-2222-2222-222222222222"
ADMIN_ID = "33333333-3333-3333-3333-333333333333"
FARMER_TOKEN = "token-farmer"
BUYER_TOKEN = "token-buyer"
ADMIN_TOKEN = "token-admin"


@pytest.fixture
def fake_db() -> dict[str, Any]:
    now = datetime.now(timezone.utc).isoformat()
    store: dict[str, list[dict[str, Any]]] = {
        "profiles": [
            {
                "id": FARMER_ID,
                "full_name": "Asha Patil",
                "phone": "+91 9876543210",
                "role": "farmer",
                "preferred_language": "mr",
                "state": "Maharashtra",
                "district": "Pune",
                "village": "Baramati",
                "is_approved": True,
                "created_at": now,
                "updated_at": now,
            },
            {
                "id": BUYER_ID,
                "full_name": "Rohan Deshmukh",
                "phone": None,
                "role": "buyer",
                "preferred_language": "en",
                "state": "Maharashtra",
                "district": "Nashik",
                "village": None,
                "is_approved": True,
                "created_at": now,
                "updated_at": now,
            },
            {
                "id": ADMIN_ID,
                "full_name": "Platform Admin",
                "phone": None,
                "role": "admin",
                "preferred_language": "en",
                "state": "Maharashtra",
                "district": "Mumbai",
                "village": None,
                "is_approved": True,
                "created_at": now,
                "updated_at": now,
            },
        ],
        "farmer_locations": [
            {
                "id": str(UUID(int=101)),
                "user_id": FARMER_ID,
                "label": "Home Plot",
                "state": "Maharashtra",
                "district": "Pune",
                "village": "Baramati",
                "pincode": "413102",
                "latitude": 18.1517,
                "longitude": 74.5772,
                "is_primary": True,
                "created_at": now,
                "updated_at": now,
            }
        ],
    }
    tokens = {
        FARMER_TOKEN: {"id": FARMER_ID, "email": "asha@example.com"},
        BUYER_TOKEN: {"id": BUYER_ID, "email": "rohan@example.com"},
        ADMIN_TOKEN: {"id": ADMIN_ID, "email": "admin@example.com"},
    }
    return {"store": store, "tokens": tokens}


@pytest.fixture
def client(fake_db: dict[str, Any], monkeypatch: pytest.MonkeyPatch) -> TestClient:
    test_settings = Settings(
        app_name="Earnifier 2.0 Test API",
        app_env="test",
        allowed_origins="http://localhost:5173",
        supabase_url="https://test-project.supabase.co",
        supabase_anon_key="test-anon-key",
        ai_api_key="",
    )

    def _fake_anon_client(_settings: Settings) -> FakeSupabaseClient:
        return FakeSupabaseClient(fake_db["store"], fake_db["tokens"])

    def _fake_scoped_client(_settings: Settings, access_token: str) -> FakeSupabaseClient:
        info = fake_db["tokens"].get(access_token)
        user_id = info["id"] if info else None
        return FakeSupabaseClient(fake_db["store"], fake_db["tokens"], scoped_user_id=user_id)

    monkeypatch.setattr("app.services.auth_service.create_anon_client", _fake_anon_client)
    monkeypatch.setattr("app.services.auth_service.create_user_scoped_client", _fake_scoped_client)
    monkeypatch.setattr("app.api.profile.create_user_scoped_client", _fake_scoped_client)

    app = create_app()
    app.dependency_overrides[get_settings] = lambda: test_settings
    return TestClient(app)
