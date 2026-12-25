from datetime import date, datetime
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

ProductCategory = Literal["seeds", "fertilizers", "equipment", "irrigation", "organic", "tools"]
ProduceUnit = Literal["kg", "quintal", "ton", "crate", "bag"]
OrderStatus = Literal["placed", "accepted", "rejected", "delivered", "cancelled"]
SupportedLang = Literal["en", "hi", "mr"]


# --- Phase 2: Crop Recommendation ---
class CropPredictRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    N: float = Field(ge=0, le=300, description="Nitrogen ratio in soil")
    P: float = Field(ge=0, le=300, description="Phosphorus ratio in soil")
    K: float = Field(ge=0, le=400, description="Potassium ratio in soil")
    temperature: float = Field(ge=-5, le=60, description="Temperature in Celsius")
    humidity: float = Field(ge=0, le=100, description="Relative humidity (%)")
    ph: float = Field(ge=0, le=14, description="Soil pH")
    rainfall: float = Field(ge=0, le=1500, description="Rainfall in mm")


class CropOption(BaseModel):
    crop: str
    score: float
    explanation: str


class CropPredictResponse(BaseModel):
    model_version: str
    top_crops: list[CropOption]
    disclaimer: str
    saved: bool = False
    prediction_id: str | None = None


# --- Phase 3: Disease Detection ---
class DiseaseScanResponse(BaseModel):
    status: Literal[
        "accepted",
        "rejected_blurry",
        "rejected_non_leaf",
        "rejected_invalid",
        "rejected_low_confidence",
        "model_pending",
    ]
    predicted_label: str | None = None
    confidence: float | None = None
    sharpness_score: float
    plant_color_ratio: float
    message: str
    rejection_warning: str = (
        "Automatic blur and non-leaf rejection checks reduce bad uploads, but can still fail."
    )
    saved: bool = False


# --- Phase 5: Price Prediction & Fertilizer ---
class PricePredictRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    crop: str = Field(min_length=2, max_length=80)
    market: str = Field(min_length=2, max_length=120)
    forecast_date: date
    recent_prices: list[float] = Field(min_length=1, max_length=30)


class FertilizerPredictRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    inputs: dict[str, Any] = Field(min_length=1)


# --- Phase 6: Marketplace, Produce, Suppliers, Orders ---
class SupplierRegisterRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    business_name: str = Field(min_length=2, max_length=120)
    description: str = Field(default="", max_length=1000)
    categories: list[ProductCategory] = Field(default_factory=list, max_length=6)
    state: str = Field(min_length=1, max_length=80)
    district: str = Field(min_length=1, max_length=80)
    address: str | None = Field(default=None, max_length=250)
    contact_phone: str | None = Field(default=None, max_length=20)
    contact_email: str | None = Field(default=None, max_length=120)


class ProductCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    name: str = Field(min_length=2, max_length=140)
    category: ProductCategory
    description: str = Field(default="", max_length=2000)
    price_inr: float = Field(gt=0, le=10000000)
    unit: str = Field(min_length=1, max_length=30)
    stock_qty: int = Field(ge=0, le=100000)
    image_url: str | None = Field(default=None, max_length=500)


class ProduceDraftRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    crop_name: str = Field(min_length=2, max_length=80)
    quantity: float = Field(gt=0, le=100000)
    unit: ProduceUnit
    asking_price_inr: float = Field(gt=0, le=10000000)
    district: str = Field(min_length=1, max_length=80)
    state: str = Field(min_length=1, max_length=80)
    harvest_date: date | None = None
    language: SupportedLang = "en"


class ProduceCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    crop_name: str = Field(min_length=2, max_length=80)
    quantity: float = Field(gt=0, le=100000)
    unit: ProduceUnit
    asking_price_inr: float = Field(gt=0, le=10000000)
    state: str = Field(min_length=1, max_length=80)
    district: str = Field(min_length=1, max_length=80)
    harvest_date: date | None = None
    description: str = Field(default="", max_length=2000)
    ai_draft_used: bool = False
    farmer_approved: bool = Field(default=False, description="Farmer must approve before publishing")


class InputOrderCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    product_id: UUID
    quantity: int = Field(ge=1, le=1000)
    delivery_name: str = Field(min_length=1, max_length=120)
    delivery_phone: str = Field(min_length=7, max_length=20)
    delivery_address: str = Field(min_length=5, max_length=400)
    notes: str | None = Field(default=None, max_length=500)


class ProduceOrderCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    produce_listing_id: UUID
    quantity: float = Field(gt=0, le=100000)
    delivery_name: str = Field(min_length=1, max_length=120)
    delivery_phone: str = Field(min_length=7, max_length=20)
    delivery_address: str = Field(min_length=5, max_length=400)
    notes: str | None = Field(default=None, max_length=500)


class OrderStatusUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: OrderStatus


class AdminApprovalRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    is_approved: bool


class AdminModerateListingRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: Literal["active", "paused", "removed"]


# --- Chatbot ---
class ChatRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    message: str = Field(min_length=1, max_length=2000)
    language: SupportedLang = "en"


class ChatResponse(BaseModel):
    reply: str
    language: SupportedLang
    provider_configured: bool
    created_at: datetime
