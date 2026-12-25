from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status

from app.config import Settings, get_settings
from app.database.supabase_client import create_user_scoped_client
from app.schemas.auth import AdminPingResponse
from app.schemas.platform import AdminApprovalRequest, AdminModerateListingRequest
from app.services.auth_service import AuthenticatedUser, require_roles

router = APIRouter(prefix="/api/admin", tags=["admin"])


@router.get("/ping", response_model=AdminPingResponse)
def admin_ping(
    admin_ctx: tuple[AuthenticatedUser, dict[str, Any]] = Depends(
        require_roles("admin")
    ),
) -> AdminPingResponse:
    user, _profile = admin_ctx
    return AdminPingResponse(
        status="ok",
        message="Admin access verified.",
        admin_user_id=user.id,
    )


@router.get("/suppliers")
def admin_list_suppliers(
    admin_ctx: tuple[AuthenticatedUser, dict[str, Any]] = Depends(require_roles("admin")),
    settings: Settings = Depends(get_settings),
) -> list[dict[str, Any]]:
    user, _ = admin_ctx
    scoped = create_user_scoped_client(settings, user.access_token)
    res = scoped.table("suppliers").select("*").order("created_at", desc=True).limit(100).execute()
    return list(getattr(res, "data", None) or [])


@router.patch("/suppliers/{supplier_id}/approval")
def admin_approve_supplier(
    supplier_id: UUID,
    payload: AdminApprovalRequest,
    admin_ctx: tuple[AuthenticatedUser, dict[str, Any]] = Depends(require_roles("admin")),
    settings: Settings = Depends(get_settings),
) -> dict[str, Any]:
    user, _ = admin_ctx
    scoped = create_user_scoped_client(settings, user.access_token)
    res = (
        scoped.table("suppliers")
        .update({"is_approved": payload.is_approved})
        .eq("id", str(supplier_id))
        .execute()
    )
    rows = getattr(res, "data", None) or []
    if not rows:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Supplier not found.")
    return dict(rows[0])


@router.patch("/produce/{listing_id}/moderate")
def admin_moderate_listing(
    listing_id: UUID,
    payload: AdminModerateListingRequest,
    admin_ctx: tuple[AuthenticatedUser, dict[str, Any]] = Depends(require_roles("admin")),
    settings: Settings = Depends(get_settings),
) -> dict[str, Any]:
    user, _ = admin_ctx
    scoped = create_user_scoped_client(settings, user.access_token)
    res = (
        scoped.table("produce_listings")
        .update({"status": payload.status})
        .eq("id", str(listing_id))
        .execute()
    )
    rows = getattr(res, "data", None) or []
    if not rows:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Listing not found.")
    return dict(rows[0])


@router.get("/orders")
def admin_list_orders(
    admin_ctx: tuple[AuthenticatedUser, dict[str, Any]] = Depends(require_roles("admin")),
    settings: Settings = Depends(get_settings),
) -> list[dict[str, Any]]:
    user, _ = admin_ctx
    scoped = create_user_scoped_client(settings, user.access_token)
    res = scoped.table("orders").select("*").order("created_at", desc=True).limit(100).execute()
    return list(getattr(res, "data", None) or [])
