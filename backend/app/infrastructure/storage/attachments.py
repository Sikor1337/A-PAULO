"""Storage contract for file attachments."""

from collections.abc import Iterator
from dataclasses import dataclass
from typing import Protocol


@dataclass(frozen=True)
class StoredFile:
    """Result of persisting a file in a storage backend."""

    storage_backend: str
    storage_key: str


class StorageStream(Protocol):
    """Readable object content; the caller closes it."""

    def read(self, size: int = -1) -> bytes:
        """Read up to `size` bytes, or everything when `size` is negative."""

    def close(self) -> None:
        """Release the underlying connection."""

    def __iter__(self) -> Iterator[bytes]:
        """Iterate over the content in chunks."""


class AttachmentStorage(Protocol):
    """Storage contract used by attachment services."""

    def save(self, content: bytes, filename: str, context: str) -> StoredFile:
        """Persist bytes and return an opaque storage key."""

    def delete(self, storage_key: str) -> None:
        """Delete bytes for the given storage key."""

    def read(self, storage_key: str) -> bytes:
        """Read bytes for backup or integrity operations."""

    def open(self, storage_key: str) -> StorageStream:
        """Open the object for streaming; the caller must close the stream."""

    def restore(self, storage_key: str, content: bytes) -> None:
        """Restore bytes under an existing opaque storage key."""
