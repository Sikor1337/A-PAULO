"""Application startup validation."""

import asyncio
from collections.abc import Callable
from pathlib import Path

import pytest

from app.core.config import Settings
from app.main import app, lifespan

NEON_VARIABLES = (
    "AWS_ENDPOINT_URL_S3",
    "AWS_REGION",
    "AWS_ACCESS_KEY_ID",
    "AWS_SECRET_ACCESS_KEY",
)


def _settings_factory(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, lines: str
) -> Callable[[], Settings]:
    for name in (*NEON_VARIABLES, "AWS_S3_BUCKET"):
        monkeypatch.delenv(name, raising=False)
    env_file = tmp_path / ".env"
    env_file.write_text(lines, encoding="utf-8")
    return lambda: Settings(_env_file=env_file)  # type: ignore[call-arg]


def test_lifespan_aborts_without_neon_configuration(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    factory = _settings_factory(tmp_path, monkeypatch, "")
    monkeypatch.setattr("app.main.get_settings", factory)

    async def start() -> None:
        async with lifespan(app):
            pytest.fail("startup must not complete without storage configuration")

    with pytest.raises(RuntimeError) as error:
        asyncio.run(start())

    for name in NEON_VARIABLES:
        assert name in str(error.value)


def test_lifespan_starts_with_complete_neon_configuration(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    complete = "".join(f"{name}=dummy-value\n" for name in NEON_VARIABLES)
    factory = _settings_factory(tmp_path, monkeypatch, complete)
    monkeypatch.setattr("app.main.get_settings", factory)

    async def start() -> None:
        async with lifespan(app):
            pass

    asyncio.run(start())
