from .base import AvatarProvider, TryOnProvider
from .mock import MockAvatarProvider, MockTryOnProvider


class UnconfiguredAvatarProvider(AvatarProvider):
    def __init__(self, name: str) -> None: self.name = name
    async def generate(self, source_url: str) -> str | None:
        raise RuntimeError(f"Avatar provider '{self.name}' is not configured. Implement its adapter and API key before production use.")


class UnconfiguredTryOnProvider(TryOnProvider):
    def __init__(self, name: str) -> None: self.name = name
    async def generate(self, person_url: str, garment_image_url: str) -> str:
        raise RuntimeError(f"Try-on provider '{self.name}' is not configured. Implement its adapter and API key before production use.")


def create_avatar_provider(name: str) -> AvatarProvider:
    return MockAvatarProvider() if name == "mock" else UnconfiguredAvatarProvider(name)


def create_tryon_provider(name: str) -> TryOnProvider:
    return MockTryOnProvider() if name == "mock" else UnconfiguredTryOnProvider(name)
