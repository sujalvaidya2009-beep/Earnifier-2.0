from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.config import Settings, get_settings
from app.database.supabase_client import create_anon_client, create_user_scoped_client
from app.schemas.platform import (
    InputOrderCreateRequest,
    OrderStatusUpdateRequest,
    ProduceCreateRequest,
    ProduceDraftRequest,
    ProduceOrderCreateRequest,
    ProductCreateRequest,
    SupplierRegisterRequest,
)
from app.services.auth_service import AuthenticatedUser, get_current_user

router = APIRouter(prefix="/api", tags=["marketplace"])


@router.get("/products")
def list_products(
    search: str = Query(default="", max_length=100),
    category: str = Query(default="", max_length=40),
    sort: str = Query(default="newest", pattern="^(newest|price_asc|price_desc)$"),
    settings: Settings = Depends(get_settings),
) -> dict[str, Any]:
    if not settings.supabase_configured:
        return {"items": [], "supabase_configured": False}

    client = create_anon_client(settings)
    query = client.table("products").select("*, suppliers(business_name, state, district, is_approved)").eq("is_active", True)
    if category:
        query = query.eq("category", category)
    if search.strip():
        query = query.ilike("name", f"%{search.strip()}%")
    if sort == "price_asc":
        query = query.order("price_inr", desc=False)
    elif sort == "price_desc":
        query = query.order("price_inr", desc=True)
    else:
        query = query.order("created_at", desc=True)

    try:
        res = query.limit(50).execute()
        return {"items": list(getattr(res, "data", None) or []), "supabase_configured": True}
    except Exception:
        return {
            "items": [],
            "supabase_configured": True,
            "schema_ready": False,
        }


@router.post("/products", status_code=status.HTTP_201_CREATED)
def create_product(
    payload: ProductCreateRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> dict[str, Any]:
    scoped = create_user_scoped_client(settings, user.access_token)
    sup_res = scoped.table("suppliers").select("id, is_approved").eq("owner_id", str(user.id)).limit(1).execute()
    sup_rows = getattr(sup_res, "data", None) or []
    if not sup_rows or not sup_rows[0].get("is_approved"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Admin-approved suppliers can list input products.",
        )

    data = payload.model_dump()
    data["supplier_id"] = sup_rows[0]["id"]
    res = scoped.table("products").insert(data).execute()
    rows = getattr(res, "data", None) or []
    return dict(rows[0])


@router.get("/suppliers")
def list_suppliers(
    district: str = Query(default="", max_length=80),
    search: str = Query(default="", max_length=100),
    settings: Settings = Depends(get_settings),
) -> dict[str, Any]:
    """Lists approved suppliers with contact details intentionally hidden from public browsing."""
    if not settings.supabase_configured:
        return {"items": [], "supabase_configured": False}

    client = create_anon_client(settings)
    # Intentionally omit contact_phone & contact_email from public listing response
    query = (
        client.table("suppliers")
        .select("id, business_name, description, categories, state, district, is_approved, created_at")
        .eq("is_approved", True)
    )
    if district.strip():
        query = query.ilike("district", f"%{district.strip()}%")
    if search.strip():
        query = query.ilike("business_name", f"%{search.strip()}%")

    try:
        res = query.limit(50).execute()
        return {
            "items": list(getattr(res, "data", None) or []),
            "contact_protected": True,
            "supabase_configured": True,
        }
    except Exception:
        return {
            "items": [],
            "contact_protected": True,
            "supabase_configured": True,
            "schema_ready": False,
        }


@router.get("/suppliers/{supplier_id}/contact")
def get_supplier_contact(
    supplier_id: UUID,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> dict[str, Any]:
    """Contact details require login."""
    scoped = create_user_scoped_client(settings, user.access_token)
    res = (
        scoped.table("suppliers")
        .select("id, business_name, contact_phone, contact_email, address, district, state")
        .eq("id", str(supplier_id))
        .eq("is_approved", True)
        .limit(1)
        .execute()
    )
    rows = getattr(res, "data", None) or []
    if not rows:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Supplier not found.")
    return dict(rows[0])


@router.post("/suppliers/register", status_code=status.HTTP_201_CREATED)
def register_supplier(
    payload: SupplierRegisterRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> dict[str, Any]:
    scoped = create_user_scoped_client(settings, user.access_token)
    data = payload.model_dump()
    data["owner_id"] = str(user.id)
    data["is_approved"] = False  # Always starts unapproved until Admin reviews
    res = scoped.table("suppliers").insert(data).execute()
    rows = getattr(res, "data", None) or []
    return dict(rows[0])


@router.get("/produce")
def list_produce(
    crop: str = Query(default="", max_length=80),
    district: str = Query(default="", max_length=80),
    settings: Settings = Depends(get_settings),
) -> dict[str, Any]:
    if not settings.supabase_configured:
        return {"items": [], "supabase_configured": False}

    client = create_anon_client(settings)
    query = client.table("produce_listings").select("*").eq("status", "active")
    if crop.strip():
        query = query.ilike("crop_name", f"%{crop.strip()}%")
    if district.strip():
        query = query.ilike("district", f"%{district.strip()}%")
    try:
        res = query.order("created_at", desc=True).limit(50).execute()
        return {"items": list(getattr(res, "data", None) or []), "supabase_configured": True}
    except Exception:
        return {
            "items": [],
            "supabase_configured": True,
            "schema_ready": False,
        }


@router.post("/produce/draft-description")
def draft_produce_description(payload: ProduceDraftRequest) -> dict[str, Any]:
    """Structured template draft — farmer MUST review and approve before publishing."""
    harvest_text = f" Harvest date: {payload.harvest_date}." if payload.harvest_date else ""
    if payload.language == "hi":
        draft = (
            f"{payload.district}, {payload.state} से ताज़ा {payload.crop_name} उपलब्ध है। "
            f"मात्रा: {payload.quantity} {payload.unit}, अपेक्षित मूल्य: ₹{payload.asking_price_inr:.0f} प्रति {payload.unit}।"
            + (f" कटाई तिथि: {payload.harvest_date}।" if payload.harvest_date else "")
            + " केवल कैश ऑन डिलीवरी (COD)।"
        )
    elif payload.language == "mr":
        draft = (
            f"{payload.district}, {payload.state} येथील ताजे {payload.crop_name} उपलब्ध आहे. "
            f"प्रमाण: {payload.quantity} {payload.unit}, अपेक्षित किंमत: ₹{payload.asking_price_inr:.0f} प्रति {payload.unit}."
            + (f" काढणी तारीख: {payload.harvest_date}." if payload.harvest_date else "")
            + " फक्त कॅश ऑन डिलिव्हरी (COD)."
        )
    else:
        draft = (
            f"Fresh {payload.crop_name} from {payload.district}, {payload.state}. "
            f"Available quantity: {payload.quantity} {payload.unit} at ₹{payload.asking_price_inr:.0f} per {payload.unit}."
            f"{harvest_text} Payment method: Cash on Delivery (COD) only."
        )
    return {"draft_description": draft, "requires_farmer_approval": True}


@router.post("/produce", status_code=status.HTTP_201_CREATED)
def create_produce_listing(
    payload: ProduceCreateRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> dict[str, Any]:
    if not payload.farmer_approved:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please review and confirm approval before publishing your listing.",
        )
    scoped = create_user_scoped_client(settings, user.access_token)
    data = payload.model_dump(exclude={"farmer_approved"})
    data["farmer_id"] = str(user.id)
    data["status"] = "active"
    if data.get("harvest_date"):
        data["harvest_date"] = str(data["harvest_date"])
    res = scoped.table("produce_listings").insert(data).execute()
    rows = getattr(res, "data", None) or []
    return dict(rows[0])


@router.post("/orders/input-cod", status_code=status.HTTP_201_CREATED)
def place_input_order(
    payload: InputOrderCreateRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> dict[str, Any]:
    """Atomic stock-safe Cash on Delivery checkout via Postgres RPC."""
    scoped = create_user_scoped_client(settings, user.access_token)
    res = scoped.rpc(
        "place_input_order_cod",
        {
            "p_product_id": str(payload.product_id),
            "p_quantity": payload.quantity,
            "p_delivery_name": payload.delivery_name,
            "p_delivery_phone": payload.delivery_phone,
            "p_delivery_address": payload.delivery_address,
            "p_notes": payload.notes,
        },
    ).execute()
    return {"order_id": res.data, "payment_method": "cod", "status": "placed"}


@router.post("/orders/produce-cod", status_code=status.HTTP_201_CREATED)
def place_produce_order(
    payload: ProduceOrderCreateRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> dict[str, Any]:
    scoped = create_user_scoped_client(settings, user.access_token)
    listing_res = (
        scoped.table("produce_listings")
        .select("*")
        .eq("id", str(payload.produce_listing_id))
        .eq("status", "active")
        .limit(1)
        .execute()
    )
    rows = getattr(listing_res, "data", None) or []
    if not rows:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Produce listing unavailable.")
    listing = rows[0]
    if payload.quantity > float(listing["quantity"]):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Requested quantity exceeds available stock ({listing['quantity']} {listing['unit']}).",
        )

    total = round(float(listing["asking_price_inr"]) * payload.quantity, 2)
    order_res = (
        scoped.table("orders")
        .insert(
            {
                "buyer_id": str(user.id),
                "seller_id": listing["farmer_id"],
                "order_type": "produce",
                "payment_method": "cod",
                "status": "placed",
                "total_inr": total,
                "delivery_name": payload.delivery_name,
                "delivery_phone": payload.delivery_phone,
                "delivery_address": payload.delivery_address,
                "notes": payload.notes,
            }
        )
        .execute()
    )
    order_row = (getattr(order_res, "data", None) or [])[0]
    return {"order": order_row, "payment_method": "cod"}


@router.get("/orders")
def list_my_orders(
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> list[dict[str, Any]]:
    scoped = create_user_scoped_client(settings, user.access_token)
    res = (
        scoped.table("orders")
        .select("*")
        .or_(f"buyer_id.eq.{user.id},seller_id.eq.{user.id}")
        .order("created_at", desc=True)
        .limit(50)
        .execute()
    )
    return list(getattr(res, "data", None) or [])


@router.patch("/orders/{order_id}/status")
def update_order_status(
    order_id: UUID,
    payload: OrderStatusUpdateRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> dict[str, Any]:
    scoped = create_user_scoped_client(settings, user.access_token)
    res = (
        scoped.table("orders")
        .update({"status": payload.status})
        .eq("id", str(order_id))
        .execute()
    )
    rows = getattr(res, "data", None) or []
    if not rows:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found or not permitted.")
    return dict(rows[0])
