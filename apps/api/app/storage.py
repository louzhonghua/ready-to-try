from abc import ABC, abstractmethod
from pathlib import Path
from .config import Settings


class Storage(ABC):
    @abstractmethod
    def save(self, filename: str, payload: bytes, content_type: str) -> str: ...


class LocalStorage(Storage):
    def __init__(self, settings: Settings) -> None:
        self.directory = settings.upload_dir
        self.base_url = settings.public_base_url
        self.directory.mkdir(parents=True, exist_ok=True)

    def save(self, filename: str, payload: bytes, content_type: str) -> str:
        (self.directory / filename).write_bytes(payload)
        return f"{self.base_url}/files/{filename}"


class SupabaseStorage(Storage):
    """Private object storage; only API code receives the service-role key."""
    def __init__(self, settings: Settings) -> None:
        if not settings.supabase_url or not settings.supabase_service_role_key:
            raise RuntimeError("Supabase storage requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.")
        from supabase import create_client
        self.client = create_client(settings.supabase_url, settings.supabase_service_role_key)
        self.bucket = "ready-to-try-private"

    def save(self, filename: str, payload: bytes, content_type: str) -> str:
        self.client.storage.from_(self.bucket).upload(filename, payload, {"content-type": content_type, "upsert": "false"})
        signed = self.client.storage.from_(self.bucket).create_signed_url(filename, 60 * 10)
        return signed["signedURL"]


def create_storage(settings: Settings) -> Storage:
    return SupabaseStorage(settings) if settings.storage_backend == "supabase" else LocalStorage(settings)
