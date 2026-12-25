from functools import lru_cache
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables / backend/.env."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = Field(default="Earnifier 2.0 API")
    app_env: str = Field(default="development")
    allowed_origins: str = Field(
        default="http://localhost:5173,http://127.0.0.1:5173"
    )

    supabase_url: str = Field(default="")
    supabase_anon_key: str = Field(default="")

    # Backend-only AI chatbot API settings (NEVER expose to frontend)
    ai_api_key: str = Field(default="")
    ai_api_base_url: str = Field(default="https://api.openai.com/v1")
    ai_model: str = Field(default="gpt-4o-mini")

    # Security limit on JSON request payload size (bytes) for JSON endpoints
    max_json_body_bytes: int = Field(default=6 * 1024 * 1024)

    @property
    def cors_origins(self) -> list[str]:
        origins = [o.strip() for o in self.allowed_origins.split(",") if o.strip()]
        return origins or ["http://localhost:5173"]

    @property
    def supabase_configured(self) -> bool:
        return bool(
            self.supabase_url.strip()
            and self.supabase_anon_key.strip()
            and "your-project-id" not in self.supabase_url
            and "your-supabase" not in self.supabase_anon_key
        )


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
