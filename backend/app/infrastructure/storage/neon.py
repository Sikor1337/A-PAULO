"""Neon Object Storage (S3-compatible) adapter for attachments."""

import logging
import re
from collections.abc import Callable, Iterator
from pathlib import Path
from typing import Any, TypeVar
from uuid import uuid4

import boto3
from botocore.config import Config
from botocore.exceptions import BotoCoreError, ClientError
from urllib3.exceptions import HTTPError

from app.core.config import NeonStorageConfig
from app.core.constants import ATTACHMENT_MAX_SIZE_BYTES
from app.core.errors import (
    NotFoundError,
    StorageAccessError,
    StorageUnavailableError,
    ValidationException,
)
from app.infrastructure.storage.attachments import StoredFile

logger = logging.getLogger(__name__)

T = TypeVar("T")

CONNECT_TIMEOUT_SECONDS = 5
READ_TIMEOUT_SECONDS = 30
MAX_POOL_CONNECTIONS = 20
TOTAL_MAX_ATTEMPTS = 3
STREAM_CHUNK_BYTES = 64 * 1024

_KEY_PATTERN = re.compile(r"[A-Za-z0-9_-]+/[0-9a-f]{32}(\.[a-z0-9]{1,16})?")
_EXTENSION_PATTERN = re.compile(r"\.[a-z0-9]{1,16}")
_UNSAFE_CONTEXT_CHARS = re.compile(r"[^A-Za-z0-9_-]+")

_NOT_FOUND_CODES = frozenset({"NoSuchKey", "NotFound", "404"})
_MISSING_BUCKET_CODE = "NoSuchBucket"
_BUCKET_EXISTS_CODES = frozenset({"BucketAlreadyOwnedByYou", "BucketAlreadyExists"})
_ACCESS_CODES = frozenset(
    {"InvalidAccessKeyId", "SignatureDoesNotMatch", "AccessDenied"}
)
_STREAM_ERRORS = (BotoCoreError, HTTPError, OSError)


def validate_storage_key(storage_key: str) -> str:
    """Return the key when it has the shape this adapter generates."""
    if not _KEY_PATTERN.fullmatch(storage_key):
        raise NotFoundError("Attachment file not found")
    return storage_key


def build_client(config: NeonStorageConfig) -> Any:
    """Build an S3 client for Neon (path-style addressing, SigV4, bounded retry)."""
    return boto3.client(
        "s3",
        endpoint_url=config.endpoint_url,
        region_name=config.region,
        aws_access_key_id=config.access_key_id,
        aws_secret_access_key=config.secret_access_key,
        config=Config(
            signature_version="s3v4",
            s3={"addressing_style": "path"},
            retries={"mode": "standard", "total_max_attempts": TOTAL_MAX_ATTEMPTS},
            connect_timeout=CONNECT_TIMEOUT_SECONDS,
            read_timeout=READ_TIMEOUT_SECONDS,
            max_pool_connections=MAX_POOL_CONNECTIONS,
        ),
    )


class _MissingBucketError(Exception):
    """The configured bucket does not exist yet."""


class _BucketAlreadyExistsError(Exception):
    """Bucket creation lost a race with another creator."""


class _StorageStream:
    """Object body that reports transport failures as domain errors."""

    def __init__(self, body: Any, storage_key: str):
        self._body = body
        self._storage_key = storage_key
        self._closed = False

    def read(self, size: int = -1) -> bytes:
        try:
            return bytes(self._body.read(None if size < 0 else size))
        except _STREAM_ERRORS as error:
            raise self._unavailable(error) from None

    def __iter__(self) -> Iterator[bytes]:
        while chunk := self.read(STREAM_CHUNK_BYTES):
            yield chunk

    def close(self) -> None:
        if self._closed:
            return
        self._closed = True
        try:
            self._body.close()
        except _STREAM_ERRORS:
            logger.warning("Closing storage stream failed: key=%s", self._storage_key)

    def _unavailable(self, error: Exception) -> StorageUnavailableError:
        logger.error(
            "Storage stream read failed: error=%s key=%s",
            type(error).__name__,
            self._storage_key,
        )
        return StorageUnavailableError()


class NeonAttachmentStorage:
    """Attachment storage backed by a Neon Object Storage bucket."""

    backend_name = "neon"

    def __init__(
        self,
        config: NeonStorageConfig,
        *,
        client: Any = None,
        max_read_bytes: int = ATTACHMENT_MAX_SIZE_BYTES,
    ):
        self._bucket = config.bucket
        self._client = client if client is not None else build_client(config)
        self._max_read_bytes = max_read_bytes

    def save(self, content: bytes, filename: str, context: str) -> StoredFile:
        suffix = Path(filename).suffix.lower()
        if suffix and not _EXTENSION_PATTERN.fullmatch(suffix):
            raise ValidationException("Unsupported file extension")
        safe_context = _UNSAFE_CONTEXT_CHARS.sub("_", context).strip("_")
        storage_key = f"{safe_context or 'attachments'}/{uuid4().hex}{suffix}"
        self._put(storage_key, content)
        return StoredFile(storage_backend=self.backend_name, storage_key=storage_key)

    def open(self, storage_key: str) -> _StorageStream:
        return _StorageStream(self._get(storage_key)["Body"], storage_key)

    def read(self, storage_key: str) -> bytes:
        response = self._get(storage_key)
        stream = _StorageStream(response["Body"], storage_key)
        try:
            length = response.get("ContentLength")
            if length is not None and length > self._max_read_bytes:
                logger.error(
                    "Storage object exceeds read limit: key=%s size=%s",
                    storage_key,
                    length,
                )
                raise StorageUnavailableError
            data = stream.read(self._max_read_bytes + 1)
            if len(data) > self._max_read_bytes:
                raise StorageUnavailableError
            return data
        finally:
            stream.close()

    def delete(self, storage_key: str) -> None:
        validate_storage_key(storage_key)
        try:
            self._call(
                "DeleteObject",
                storage_key,
                lambda: self._client.delete_object(
                    Bucket=self._bucket, Key=storage_key
                ),
            )
        except _MissingBucketError:
            return

    def restore(self, storage_key: str, content: bytes) -> None:
        self._put(validate_storage_key(storage_key), content)

    def _put(self, storage_key: str, content: bytes) -> None:
        try:
            self._put_once(storage_key, content)
        except _MissingBucketError:
            self._create_bucket(storage_key)
            try:
                self._put_once(storage_key, content)
            except _MissingBucketError:
                logger.error("Bucket still missing after creation: key=%s", storage_key)
                raise StorageUnavailableError from None

    def _put_once(self, storage_key: str, content: bytes) -> None:
        self._call(
            "PutObject",
            storage_key,
            lambda: self._client.put_object(
                Bucket=self._bucket, Key=storage_key, Body=content
            ),
        )

    def _create_bucket(self, storage_key: str) -> None:
        logger.info("Creating missing storage bucket")
        try:
            self._call(
                "CreateBucket",
                storage_key,
                lambda: self._client.create_bucket(Bucket=self._bucket),
            )
        except _BucketAlreadyExistsError:
            return

    def _get(self, storage_key: str) -> dict[str, Any]:
        validate_storage_key(storage_key)
        try:
            response: dict[str, Any] = self._call(
                "GetObject",
                storage_key,
                lambda: self._client.get_object(Bucket=self._bucket, Key=storage_key),
            )
        except _MissingBucketError:
            raise NotFoundError("Attachment file not found") from None
        return response

    def _call(self, operation: str, storage_key: str, action: Callable[[], T]) -> T:
        try:
            return action()
        except ClientError as error:
            raise self._map_client_error(error, operation, storage_key) from None
        except (BotoCoreError, HTTPError) as error:
            logger.error(
                "Storage operation failed: operation=%s error=%s key=%s",
                operation,
                type(error).__name__,
                storage_key,
            )
            raise StorageUnavailableError from None

    @staticmethod
    def _map_client_error(
        error: ClientError, operation: str, storage_key: str
    ) -> Exception:
        details = error.response.get("Error", {})
        code = str(details.get("Code", ""))
        status = error.response.get("ResponseMetadata", {}).get("HTTPStatusCode")
        if code in _NOT_FOUND_CODES:
            return NotFoundError("Attachment file not found")
        if code == _MISSING_BUCKET_CODE:
            return _MissingBucketError()
        if code in _BUCKET_EXISTS_CODES:
            return _BucketAlreadyExistsError()
        logger.error(
            "Storage operation failed: operation=%s code=%s status=%s key=%s",
            operation,
            code,
            status,
            storage_key,
        )
        if code in _ACCESS_CODES or status == 403:
            return StorageAccessError()
        return StorageUnavailableError()
