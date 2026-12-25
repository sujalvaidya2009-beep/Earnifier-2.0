from supabase import Client, ClientOptions, create_client

from app.config import Settings


class SupabaseNotConfiguredError(RuntimeError):
    """Raised when Supabase URL or anon key is missing from backend config."""


def create_anon_client(settings: Settings) -> Client:
    """Create a Supabase client using only the public anon/publishable key."""
    if not settings.supabase_configured:
        raise SupabaseNotConfiguredError(
            "Supabase is not configured. Set SUPABASE_URL and SUPABASE_ANON_KEY in backend/.env."
        )
    return create_client(settings.supabase_url, settings.supabase_anon_key)


def create_user_scoped_client(settings: Settings, access_token: str) -> Client:
    """Create a Supabase client scoped to the caller's JWT so RLS applies."""
    if not settings.supabase_configured:
        raise SupabaseNotConfiguredError(
            "Supabase is not configured. Set SUPABASE_URL and SUPABASE_ANON_KEY in backend/.env."
        )
    options = ClientOptions(headers={"Authorization": f"Bearer {access_token}"})
    return create_client(settings.supabase_url, settings.supabase_anon_key, options=options)
