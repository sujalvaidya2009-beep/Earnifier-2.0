from fastapi import APIRouter, Depends

from app.config import Settings, get_settings
from app.schemas.auth import HealthResponse

router = APIRouter(prefix="/api", tags=["health"])


@router.get("/health", response_model=HealthResponse)
def health_check(settings: Settings = Depends(get_settings)) -> HealthResponse:
    return HealthResponse(
        status="ok",
        app=settings.app_name,
        environment=settings.app_env,
        supabase_configured=settings.supabase_configured,
    )
