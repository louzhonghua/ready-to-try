from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")
    app_env: str = "development"
    storage_backend: str = "local"
    avatar_provider: str = "mock"
    tryon_provider: str = "mock"
    public_base_url: str = "http://localhost:8000"
    upload_dir: Path = Path("uploads")
    max_upload_bytes: int = 10 * 1024 * 1024
    supabase_url: str = ""
    supabase_service_role_key: str = ""
    avatar_provider_api_key: str = ""
    avatar_provider_model: str = "latest"
    tryon_provider_api_key: str = ""
    tryon_provider_model: str = "tryon-max"
    provider_poll_interval_seconds: float = 2.0
    provider_poll_attempts: int = 90


settings = Settings()
