"""Unit tests for attachment storage infrastructure."""

from app.core.config import NeonStorageConfig
from app.infrastructure.storage.factory import AttachmentStorageFactory

# Captured at import time, before the autouse guard in conftest.py replaces it.
_REAL_GET_OR_CREATE_NEON = AttachmentStorageFactory.get_or_create_neon_storage


def _neon_config(bucket: str = "bucket-a") -> NeonStorageConfig:
    return NeonStorageConfig(
        endpoint_url="https://storage.example.test",
        region="test-region-1",
        bucket=bucket,
        access_key_id="unit-access-key",
        secret_access_key="unit-secret-key",
    )


def test_factory_caches_neon_storage_per_config() -> None:
    factory = AttachmentStorageFactory()

    first = _REAL_GET_OR_CREATE_NEON(factory, _neon_config())
    second = _REAL_GET_OR_CREATE_NEON(factory, _neon_config())
    other = _REAL_GET_OR_CREATE_NEON(factory, _neon_config("bucket-b"))

    assert first is second
    assert first is not other
    assert first.backend_name == "neon"  # type: ignore[attr-defined]


def test_factory_clear_discards_cached_neon_storage() -> None:
    factory = AttachmentStorageFactory()
    first = _REAL_GET_OR_CREATE_NEON(factory, _neon_config())

    factory.clear()

    assert _REAL_GET_OR_CREATE_NEON(factory, _neon_config()) is not first
