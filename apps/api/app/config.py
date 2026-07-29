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


settings = Settings()
