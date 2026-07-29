from app.config import Settings
from app.providers.factory import (
    UnconfiguredAvatarProvider,
    UnconfiguredTryOnProvider,
    create_avatar_provider,
    create_tryon_provider,
)
from app.providers.real import FashnTryOnProvider, MeshyAvatarProvider, OpenAITryOnProvider, TripoAvatarProvider


def settings(**values: object) -> Settings:
    return Settings(_env_file=None, **values)


def test_avatar_provider_factory_supports_meshy_and_tripo() -> None:
    meshy = create_avatar_provider(settings(avatar_provider="meshy", avatar_provider_api_key="secret"))
    tripo = create_avatar_provider(settings(
        avatar_provider="tripo",
        avatar_provider_api_key="secret",
        avatar_provider_model="v3.1-20260211",
    ))
    assert isinstance(meshy, MeshyAvatarProvider)
    assert isinstance(tripo, TripoAvatarProvider)


def test_tryon_provider_factory_supports_fashn_and_openai() -> None:
    fashn = create_tryon_provider(settings(tryon_provider="fashn", tryon_provider_api_key="secret"))
    openai = create_tryon_provider(settings(
        tryon_provider="openai",
        tryon_provider_api_key="secret",
        tryon_provider_model="gpt-image-1.5",
    ))
    assert isinstance(fashn, FashnTryOnProvider)
    assert isinstance(openai, OpenAITryOnProvider)


def test_missing_provider_keys_are_reported_as_unconfigured() -> None:
    assert isinstance(
        create_avatar_provider(settings(avatar_provider="meshy")),
        UnconfiguredAvatarProvider,
    )
    assert isinstance(
        create_tryon_provider(settings(tryon_provider="fashn")),
        UnconfiguredTryOnProvider,
    )
