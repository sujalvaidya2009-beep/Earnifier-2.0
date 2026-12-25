from typing import Any

from fastapi import APIRouter, Depends

from app.config import Settings, get_settings
from app.database.supabase_client import create_user_scoped_client
from app.services.auth_service import (
    AuthenticatedUser,
    fetch_user_profile_row,
    get_current_user,
)

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


def _safe_list(scoped: Any, table: str, owner_col: str, user_id: str, limit: int = 5) -> list[dict[str, Any]]:
    try:
        res = (
            scoped.table(table)
            .select("*")
            .eq(owner_col, user_id)
            .order("created_at", desc=True)
            .limit(limit)
            .execute()
        )
        return list(getattr(res, "data", None) or [])
    except Exception:
        return []


@router.get("/summary")
def dashboard_summary(
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> dict[str, Any]:
    profile = fetch_user_profile_row(user, settings)
    profile["email"] = user.email

    scoped = create_user_scoped_client(settings, user.access_token)
    uid = str(user.id)

    return {
        "profile": profile,
        "locations": _safe_list(scoped, "farmer_locations", "user_id", uid, 10),
        "crop_predictions": _safe_list(scoped, "crop_predictions", "user_id", uid, 5),
        "disease_scans": _safe_list(scoped, "disease_scans", "user_id", uid, 5),
        "orders": _safe_list(scoped, "orders", "buyer_id", uid, 5),
        "produce_listings": _safe_list(scoped, "produce_listings", "farmer_id", uid, 5),
    }
