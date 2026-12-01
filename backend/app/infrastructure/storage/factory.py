"""Storage backend factory helpers."""

from app.core.config import NeonStorageConfig
from app.infrastructure.storage.attachments import AttachmentStorage
from app.infrastructure.storage.neon import NeonAttachmentStorage


class AttachmentStorageFactory:
    """Create and cache attachment storage backend instances."""

    def __init__(self) -> None:
        self._neon_storages: dict[NeonStorageConfig, AttachmentStorage] = {}

    def get_or_create_neon_storage(
        self,
        config: NeonStorageConfig,
    ) -> AttachmentStorage:
        """Return one Neon storage (and client) per distinct configuration."""
        storage = self._neon_storages.get(config)
        if storage is None:
            storage = NeonAttachmentStorage(config)
            self._neon_storages[config] = storage
        return storage

    def clear(self) -> None:
        """Clear cached storage instances, primarily for test isolation."""
        self._neon_storages.clear()
