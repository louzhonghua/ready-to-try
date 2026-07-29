from ..config import Settings
from .base import AvatarProvider, TryOnProvider
from .mock import MockAvatarProvider, MockTryOnProvider
from .real import (
    FashnTryOnProvider,
    MeshyAvatarProvider,
    OpenAITryOnProvider,
    PollingOptions,
    TripoAvatarProvider,
)


class UnconfiguredAvatarProvider(AvatarProvider):
    def __init__(self, name: str) -> None: self.name = name
    async def generate(self, source_url: str) -> str | None:
        raise RuntimeError(f"Avatar provider '{self.name}' is not configured. Implement its adapter and API key before production use.")


class UnconfiguredTryOnProvider(TryOnProvider):
    def __init__(self, name: str) -> None: self.name = name
    async def generate(self, person_url: str, garment_image_url: str) -> str:
        raise RuntimeError(f"Try-on provider '{self.name}' is not configured. Implement its adapter and API key before production use.")


def create_avatar_provider(settings: Settings) -> AvatarProvider:
    name = settings.avatar_provider
    if name == "mock":
        return MockAvatarProvider()
    if not settings.avatar_provider_api_key:
        return UnconfiguredAvatarProvider(name)
    polling = PollingOptions(settings.provider_poll_interval_seconds, settings.provider_poll_attempts)
    if name == "meshy":
        return MeshyAvatarProvider(settings.avatar_provider_api_key, settings.avatar_provider_model, polling)
    if name == "tripo":
        return TripoAvatarProvider(settings.avatar_provider_api_key, settings.avatar_provider_model, polling)
    return UnconfiguredAvatarProvider(name)


def create_tryon_provider(settings: Settings) -> TryOnProvider:
    name = settings.tryon_provider
    if name == "mock":
        return MockTryOnProvider()
    if not settings.tryon_provider_api_key:
        return UnconfiguredTryOnProvider(name)
    polling = PollingOptions(settings.provider_poll_interval_seconds, settings.provider_poll_attempts)
    if name == "fashn":
        return FashnTryOnProvider(settings.tryon_provider_api_key, settings.tryon_provider_model, polling)
    if name == "openai":
        return OpenAITryOnProvider(settings.tryon_provider_api_key, settings.tryon_provider_model)
    return UnconfiguredTryOnProvider(name)
