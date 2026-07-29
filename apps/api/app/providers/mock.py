import asyncio
from .base import AvatarProvider, TryOnProvider


class MockAvatarProvider(AvatarProvider):
    async def generate(self, source_url: str) -> str | None:
        await asyncio.sleep(0.6)
        # The web viewer renders a mannequin until a production provider returns a GLB URL.
        return None


class MockTryOnProvider(TryOnProvider):
    async def generate(self, person_url: str, garment_image_url: str) -> str:
        await asyncio.sleep(0.6)
        # A deterministic stand-in keeps the full request lifecycle testable without a paid model.
        return person_url
