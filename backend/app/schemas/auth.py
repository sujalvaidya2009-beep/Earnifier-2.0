import re
from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

UserRole = Literal["farmer", "buyer", "supplier", "admin"]
PublicRole = Literal["farmer", "buyer", "supplier"]
SupportedLanguage = Literal["en", "hi", "mr"]

_PHONE_PATTERN = re.compile(r"^\+?[0-9][0-9\s\-]{6,18}$")
_PINCODE_PATTERN = re.compile(r"^[1-9][0-9]{5}$")


class ProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: str | None = None
    full_name: str = Field(default="", max_length=120)
    phone: str | None = Field(default=None, max_length=20)
    role: UserRole
    preferred_language: SupportedLanguage = "en"
    state: str | None = Field(default=None, max_length=80)
    district: str | None = Field(default=None, max_length=80)
    village: str | None = Field(default=None, max_length=100)
    is_approved: bool = False
    created_at: datetime | None = None
    updated_at: datetime | None = None


class ProfileUpdateRequest(BaseModel):
    """Fields a user is allowed to update on their own profile.

    Notice: `role`, `is_approved`, and `id` are intentionally excluded AND
    rejected if supplied (`extra="forbid"`).
    """

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    full_name: str | None = Field(default=None, min_length=1, max_length=120)
    phone: str | None = Field(default=None, max_length=20)
    preferred_language: SupportedLanguage | None = None
    state: str | None = Field(default=None, max_length=80)
    district: str | None = Field(default=None, max_length=80)
    village: str | None = Field(default=None, max_length=100)

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, value: str | None) -> str | None:
        if value is None or value == "":
            return None
        if not _PHONE_PATTERN.match(value):
            raise ValueError("Enter a valid phone number (7 to 19 digits).")
        return value


class LocationCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    label: str = Field(min_length=1, max_length=80)
    state: str = Field(min_length=1, max_length=80)
    district: str = Field(min_length=1, max_length=80)
    village: str | None = Field(default=None, max_length=100)
    pincode: str | None = Field(default=None, max_length=6)
    latitude: float | None = Field(default=None, ge=-90.0, le=90.0)
    longitude: float | None = Field(default=None, ge=-180.0, le=180.0)
    is_primary: bool = False

    @field_validator("pincode")
    @classmethod
    def validate_pincode(cls, value: str | None) -> str | None:
        if value is None or value == "":
            return None
        if not _PINCODE_PATTERN.match(value):
            raise ValueError("Enter a valid 6-digit Indian pincode.")
        return value


class LocationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    label: str
    state: str
    district: str
    village: str | None = None
    pincode: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    is_primary: bool = False
    created_at: datetime | None = None
    updated_at: datetime | None = None


class HealthResponse(BaseModel):
    status: Literal["ok"] = "ok"
    app: str
    environment: str
    supabase_configured: bool


class AdminPingResponse(BaseModel):
    status: Literal["ok"] = "ok"
    message: str
    admin_user_id: UUID
