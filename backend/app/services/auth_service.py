from dataclasses import dataclass
from typing import Any
from uuid import UUID

from fastapi import Depends, HTTPException, Security, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.config import Settings, get_settings
from app.database.supabase_client import (
    SupabaseNotConfiguredError,
    create_anon_client,
    create_user_scoped_client,
)
from app.schemas.auth import UserRole

_bearer_scheme = HTTPBearer(auto_error=False)


@dataclass(frozen=True)
class AuthenticatedUser:
    id: UUID
    email: str | None
    access_token: str


def get_supabase_client(settings: Settings = Depends(get_settings)) -> Any:
    try:
        return create_anon_client(settings)
    except SupabaseNotConfiguredError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Security(_bearer_scheme),
    settings: Settings = Depends(get_settings),
) -> AuthenticatedUser:
    """Validate Supabase Bearer JWT and return the authenticated user."""
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please sign in.",
        )

    token = credentials.credentials.strip()
    if not token or len(token) > 4096:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token.",
        )

    if not settings.supabase_configured:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication service is not configured on the server yet.",
        )

    try:
        client = create_anon_client(settings)
        response = client.auth.get_user(token)
        user = getattr(response, "user", None)
        if not user or not getattr(user, "id", None):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired session. Please sign in again.",
            )
        return AuthenticatedUser(
            id=UUID(str(user.id)),
            email=getattr(user, "email", None),
            access_token=token,
        )
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired session. Please sign in again.",
        ) from exc


def fetch_user_profile_row(
    user: AuthenticatedUser,
    settings: Settings,
) -> dict[str, Any]:
    """Fetch the authenticated user's own profile using an RLS-scoped client."""
    try:
        scoped = create_user_scoped_client(settings, user.access_token)
        res = (
            scoped.table("profiles")
            .select("*")
            .eq("id", str(user.id))
            .limit(1)
            .execute()
        )
        rows = getattr(res, "data", None) or []
        if not rows:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Profile not found. Make sure the Phase 1 SQL migration has been run.",
            )
        return dict(rows[0])
    except HTTPException:
        raise
    except SupabaseNotConfiguredError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Could not load profile from database.",
        ) from exc


def require_roles(*allowed_roles: UserRole):
    """Dependency factory enforcing role checks on backend endpoints."""

    def _checker(
        user: AuthenticatedUser = Depends(get_current_user),
        settings: Settings = Depends(get_settings),
    ) -> tuple[AuthenticatedUser, dict[str, Any]]:
        profile = fetch_user_profile_row(user, settings)
        role = profile.get("role")
        if role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to access this resource.",
            )
        return user, profile

    return _checker
