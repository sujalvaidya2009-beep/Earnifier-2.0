from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status

from app.config import Settings, get_settings
from app.database.supabase_client import create_user_scoped_client
from app.schemas.auth import (
    LocationCreateRequest,
    LocationResponse,
    ProfileResponse,
    ProfileUpdateRequest,
)
from app.services.auth_service import (
    AuthenticatedUser,
    fetch_user_profile_row,
    get_current_user,
)

router = APIRouter(prefix="/api/me", tags=["profile"])


@router.get("", response_model=ProfileResponse)
def get_my_profile(
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> ProfileResponse:
    row = fetch_user_profile_row(user, settings)
    row["email"] = user.email
    return ProfileResponse.model_validate(row)


@router.patch("", response_model=ProfileResponse)
def update_my_profile(
    payload: ProfileUpdateRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> ProfileResponse:
    updates = payload.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No profile fields were provided to update.",
        )

    try:
        scoped = create_user_scoped_client(settings, user.access_token)
        res = (
            scoped.table("profiles")
            .update(updates)
            .eq("id", str(user.id))
            .execute()
        )
        rows = getattr(res, "data", None) or []
        if not rows:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Profile not found.",
            )
        updated = dict(rows[0])
        updated["email"] = user.email
        return ProfileResponse.model_validate(updated)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Could not update profile. Please try again.",
        ) from exc


@router.get("/locations", response_model=list[LocationResponse])
def list_my_locations(
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> list[LocationResponse]:
    try:
        scoped = create_user_scoped_client(settings, user.access_token)
        res = (
            scoped.table("farmer_locations")
            .select("*")
            .eq("user_id", str(user.id))
            .order("created_at", desc=True)
            .execute()
        )
        rows = getattr(res, "data", None) or []
        return [LocationResponse.model_validate(row) for row in rows]
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Could not load saved locations.",
        ) from exc


@router.post(
    "/locations",
    response_model=LocationResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_my_location(
    payload: LocationCreateRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> LocationResponse:
    insert_data = payload.model_dump()
    insert_data["user_id"] = str(user.id)

    try:
        scoped = create_user_scoped_client(settings, user.access_token)
        res = scoped.table("farmer_locations").insert(insert_data).execute()
        rows = getattr(res, "data", None) or []
        if not rows:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Location could not be saved.",
            )
        return LocationResponse.model_validate(rows[0])
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Could not save location. Please try again.",
        ) from exc


@router.delete("/locations/{location_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_my_location(
    location_id: UUID,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> None:
    try:
        scoped = create_user_scoped_client(settings, user.access_token)
        res = (
            scoped.table("farmer_locations")
            .delete()
            .eq("id", str(location_id))
            .eq("user_id", str(user.id))
            .execute()
        )
        rows = getattr(res, "data", None) or []
        if not rows:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Location not found or not owned by you.",
            )
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Could not delete location.",
        ) from exc
