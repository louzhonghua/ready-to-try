from abc import ABC, abstractmethod


class AvatarProvider(ABC):
    @abstractmethod
    async def generate(self, source_url: str) -> str | None:
        """Return a public GLB URL or None when only a placeholder is available."""


class TryOnProvider(ABC):
    @abstractmethod
    async def generate(self, person_url: str, garment_image_url: str) -> str:
        """Return a generated try-on image URL."""
