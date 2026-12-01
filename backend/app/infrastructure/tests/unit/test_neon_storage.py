"""Unit tests for the Neon Object Storage adapter (no network access)."""

import io
import logging
from collections.abc import Iterator
from contextlib import closing
from typing import Any

import pytest
from botocore.exceptions import (
    ConnectTimeoutError,
    EndpointConnectionError,
    IncompleteReadError,
    ReadTimeoutError,
    ResponseStreamingError,
)
from botocore.response import StreamingBody
from botocore.stub import ANY, Stubber

from app.core.config import NeonStorageConfig
from app.core.errors import (
    NotFoundError,
    StorageAccessError,
    StorageUnavailableError,
    ValidationException,
)
from app.infrastructure.storage.neon import (
    NeonAttachmentStorage,
    _StorageStream,
    build_client,
    validate_storage_key,
)

BUCKET = "test-bucket"
ACCESS_KEY = "AKIA-unit-test-access-key"
SECRET_KEY = "unit-test-secret-access-key"
ADAPTER_LOGGER = "app.infrastructure.storage.neon"
VALID_KEY = "bo_card/" + "a" * 32 + ".pdf"


@pytest.fixture
def config() -> NeonStorageConfig:
    return NeonStorageConfig(
        endpoint_url="https://storage.example.test",
        region="test-region-1",
        bucket=BUCKET,
        access_key_id=ACCESS_KEY,
        secret_access_key=SECRET_KEY,
    )


@pytest.fixture
def client(config: NeonStorageConfig) -> Any:
    return build_client(config)


@pytest.fixture
def stubber(client: Any) -> Iterator[Stubber]:
    with Stubber(client) as active:
        yield active
        active.assert_no_pending_responses()


@pytest.fixture
def storage(config: NeonStorageConfig, client: Any) -> NeonAttachmentStorage:
    return NeonAttachmentStorage(config, client=client, max_read_bytes=100)


def _body(data: bytes) -> StreamingBody:
    return StreamingBody(io.BytesIO(data), len(data))


def test_save_puts_object_with_context_key_and_neon_backend(
    storage: NeonAttachmentStorage, stubber: Stubber
) -> None:
    stubber.add_response("put_object", {}, None)

    stored = storage.save(b"x", "Scan.PDF", "bo_card")

    assert stored.storage_backend == "neon"
    assert storage.backend_name == "neon"
    assert stored.storage_key.startswith("bo_card/")
    assert stored.storage_key.endswith(".pdf")
    assert len(stored.storage_key) == len("bo_card/") + 32 + len(".pdf")
    validate_storage_key(stored.storage_key)


def test_save_sends_bucket_key_and_body(
    storage: NeonAttachmentStorage, stubber: Stubber
) -> None:
    stubber.add_response(
        "put_object", {}, {"Bucket": BUCKET, "Key": ANY, "Body": b"payload"}
    )

    storage.save(b"payload", "a.png", "bug_reports")


def test_save_sanitizes_context(
    storage: NeonAttachmentStorage, stubber: Stubber
) -> None:
    stubber.add_response("put_object", {}, None)

    stored = storage.save(b"x", "a.pdf", "../we ird/ctx")

    context, _, name = stored.storage_key.partition("/")
    assert "/" not in name
    assert context.replace("_", "").isalnum()
    validate_storage_key(stored.storage_key)


@pytest.mark.parametrize("filename", ["a.p-d", "a.toolongextension12345", "a.p d"])
def test_save_rejects_unsupported_extension(
    storage: NeonAttachmentStorage, filename: str
) -> None:
    with pytest.raises(ValidationException):
        storage.save(b"x", filename, "bo_card")


def test_save_without_extension_is_allowed(
    storage: NeonAttachmentStorage, stubber: Stubber
) -> None:
    stubber.add_response("put_object", {}, None)

    stored = storage.save(b"x", "README", "bo_card")

    assert "." not in stored.storage_key


def test_open_returns_stream_with_content(
    storage: NeonAttachmentStorage, stubber: Stubber
) -> None:
    stubber.add_response(
        "get_object",
        {"Body": _body(b"hello"), "ContentLength": 5},
        {"Bucket": BUCKET, "Key": VALID_KEY},
    )

    with closing(storage.open(VALID_KEY)) as stream:
        assert stream.read() == b"hello"


def test_open_stream_is_iterable(
    storage: NeonAttachmentStorage, stubber: Stubber
) -> None:
    stubber.add_response("get_object", {"Body": _body(b"abcdef"), "ContentLength": 6})

    with closing(storage.open(VALID_KEY)) as stream:
        assert b"".join(stream) == b"abcdef"


def test_open_missing_key_raises_not_found(
    storage: NeonAttachmentStorage, stubber: Stubber
) -> None:
    stubber.add_client_error("get_object", "NoSuchKey", http_status_code=404)

    with pytest.raises(NotFoundError) as error:
        storage.open(VALID_KEY)

    assert error.value.message == "Attachment file not found"
    assert error.value.status_code == 404


@pytest.mark.parametrize(
    "code", ["InvalidAccessKeyId", "SignatureDoesNotMatch", "AccessDenied"]
)
def test_access_denied_maps_to_storage_access_error(
    storage: NeonAttachmentStorage,
    stubber: Stubber,
    caplog: pytest.LogCaptureFixture,
    code: str,
) -> None:
    stubber.add_client_error("get_object", code, http_status_code=403)

    with (
        caplog.at_level(logging.DEBUG, logger=ADAPTER_LOGGER),
        pytest.raises(StorageAccessError) as error,
    ):
        storage.open(VALID_KEY)

    assert error.value.status_code == 502
    for secret in (ACCESS_KEY, SECRET_KEY, "storage.example.test"):
        assert secret not in error.value.message
        assert secret not in caplog.text
    assert code in caplog.text
    assert VALID_KEY in caplog.text


def test_slowdown_client_error_maps_to_storage_unavailable(
    storage: NeonAttachmentStorage, stubber: Stubber
) -> None:
    stubber.add_client_error("put_object", "SlowDown", http_status_code=503)

    with pytest.raises(StorageUnavailableError) as error:
        storage.save(b"x", "a.pdf", "bo_card")

    assert error.value.status_code == 503
    assert error.value.message == "File storage is temporarily unavailable"


def test_unknown_client_error_maps_to_storage_unavailable(
    storage: NeonAttachmentStorage, stubber: Stubber
) -> None:
    stubber.add_client_error("delete_object", "InternalError", http_status_code=500)

    with pytest.raises(StorageUnavailableError):
        storage.delete(VALID_KEY)


@pytest.mark.parametrize(
    ("operation", "call"),
    [
        ("GetObject", lambda s: s.open(VALID_KEY)),
        ("PutObject", lambda s: s.save(b"x", "a.pdf", "bo_card")),
        ("DeleteObject", lambda s: s.delete(VALID_KEY)),
    ],
)
@pytest.mark.parametrize(
    "exception",
    [
        EndpointConnectionError(endpoint_url="https://storage.example.test"),
        ConnectTimeoutError(endpoint_url="https://storage.example.test"),
        ReadTimeoutError(endpoint_url="https://storage.example.test"),
    ],
)
def test_botocore_connection_errors_map_to_storage_unavailable(
    config: NeonStorageConfig, client: Any, operation: str, call: Any, exception: Any
) -> None:
    def fail(**_: Any) -> None:
        raise exception

    client.meta.events.register(f"before-call.s3.{operation}", fail)
    storage = NeonAttachmentStorage(config, client=client)

    with pytest.raises(StorageUnavailableError) as error:
        call(storage)

    assert "storage.example.test" not in error.value.message


def test_client_config_has_retry_sigv4_path_style_timeouts(client: Any) -> None:
    cfg = client.meta.config

    assert cfg.signature_version == "s3v4"
    assert cfg.s3["addressing_style"] == "path"
    assert cfg.retries["mode"] == "standard"
    assert cfg.retries["total_max_attempts"] == 3
    assert cfg.connect_timeout == 5
    assert cfg.read_timeout == 30
    assert cfg.max_pool_connections == 20
    assert client.meta.region_name == "test-region-1"
    assert client.meta.endpoint_url == "https://storage.example.test"


def test_delete_calls_delete_object(
    storage: NeonAttachmentStorage, stubber: Stubber
) -> None:
    stubber.add_response("delete_object", {}, {"Bucket": BUCKET, "Key": VALID_KEY})

    storage.delete(VALID_KEY)


def test_restore_puts_object_under_same_key(
    storage: NeonAttachmentStorage, stubber: Stubber
) -> None:
    stubber.add_response(
        "put_object", {}, {"Bucket": BUCKET, "Key": VALID_KEY, "Body": b"data"}
    )

    storage.restore(VALID_KEY, b"data")


def test_read_returns_whole_object(
    storage: NeonAttachmentStorage, stubber: Stubber
) -> None:
    stubber.add_response("get_object", {"Body": _body(b"hello"), "ContentLength": 5})

    assert storage.read(VALID_KEY) == b"hello"


def test_read_rejects_object_over_max_read_bytes(
    storage: NeonAttachmentStorage, stubber: Stubber
) -> None:
    stubber.add_response("get_object", {"Body": _body(b"x"), "ContentLength": 101})

    with pytest.raises(StorageUnavailableError):
        storage.read(VALID_KEY)


def test_read_accepts_object_exactly_at_limit(
    storage: NeonAttachmentStorage, stubber: Stubber
) -> None:
    data = b"x" * 100
    stubber.add_response("get_object", {"Body": _body(data), "ContentLength": 100})

    assert storage.read(VALID_KEY) == data


class _FailingBody:
    def __init__(self, error: Exception) -> None:
        self._error = error
        self.closed = 0

    def read(self, amt: int | None = None) -> bytes:
        raise self._error

    def close(self) -> None:
        self.closed += 1


@pytest.mark.parametrize(
    "error",
    [
        ReadTimeoutError(endpoint_url="https://storage.example.test"),
        IncompleteReadError(actual_bytes=1, expected_bytes=5),
        ResponseStreamingError(error="boom"),
        ConnectionError("reset"),
    ],
)
def test_stream_read_timeout_maps_to_storage_unavailable(error: Exception) -> None:
    body = _FailingBody(error)
    stream = _StorageStream(body, VALID_KEY)

    with pytest.raises(StorageUnavailableError):
        stream.read(10)
    with pytest.raises(StorageUnavailableError):
        list(stream)


def test_stream_close_is_idempotent() -> None:
    body = _FailingBody(ConnectionError("x"))
    stream = _StorageStream(body, VALID_KEY)

    with closing(stream):
        pass
    stream.close()

    assert body.closed == 1


def test_stream_close_after_read_error_releases_connection() -> None:
    body = _FailingBody(ReadTimeoutError(endpoint_url="https://x.test"))
    stream = _StorageStream(body, VALID_KEY)

    with pytest.raises(StorageUnavailableError):
        stream.read()
    stream.close()

    assert body.closed == 1


@pytest.mark.parametrize(
    "key",
    [
        "",
        "..",
        "../etc/passwd",
        "/bo_card/" + "a" * 32,
        "bo_card\\" + "a" * 32,
        "bo_card/" + "a" * 32 + "\x00",
        "bo_card/" + "a" * 32 + ".pdf\n",
        "bo_card/../" + "a" * 32,
        "bo_card/" + "a" * 32 + ".PDF",
        "bo_card/" + "a" * 32 + "." + "a" * 17,
    ],
)
def test_validate_storage_key_rejects_unsafe_keys(key: str) -> None:
    with pytest.raises(NotFoundError):
        validate_storage_key(key)


def test_validate_storage_key_accepts_generated_shapes() -> None:
    for key in (
        "bo_card/" + "0" * 32 + ".pdf",
        "bug_reports/" + "f" * 32,
        "a-b_C/" + "1" * 32 + ".jpeg",
    ):
        assert validate_storage_key(key) == key


@pytest.mark.parametrize("method", ["open", "read", "delete"])
def test_unsafe_key_never_reaches_s3(
    storage: NeonAttachmentStorage, stubber: Stubber, method: str
) -> None:
    with pytest.raises(NotFoundError):
        getattr(storage, method)("../escape")
    with pytest.raises(NotFoundError):
        storage.restore("../escape", b"x")


def _stub_missing_bucket(stubber: Stubber, *, create_error: str | None = None) -> None:
    stubber.add_client_error("put_object", "NoSuchBucket", http_status_code=404)
    if create_error:
        stubber.add_client_error("create_bucket", create_error, http_status_code=403)
        return
    stubber.add_response("create_bucket", {}, {"Bucket": BUCKET})


def test_save_creates_missing_bucket_and_retries_once(
    storage: NeonAttachmentStorage, stubber: Stubber
) -> None:
    _stub_missing_bucket(stubber)
    stubber.add_response("put_object", {}, None)

    stored = storage.save(b"x", "a.pdf", "bo_card")

    assert stored.storage_key.startswith("bo_card/")


def test_save_does_not_loop_when_bucket_is_still_missing(
    storage: NeonAttachmentStorage, stubber: Stubber
) -> None:
    _stub_missing_bucket(stubber)
    stubber.add_client_error("put_object", "NoSuchBucket", http_status_code=404)

    with pytest.raises(StorageUnavailableError):
        storage.save(b"x", "a.pdf", "bo_card")


def test_save_reports_access_error_when_bucket_cannot_be_created(
    storage: NeonAttachmentStorage, stubber: Stubber
) -> None:
    _stub_missing_bucket(stubber, create_error="AccessDenied")

    with pytest.raises(StorageAccessError):
        storage.save(b"x", "a.pdf", "bo_card")


def test_save_accepts_bucket_that_appeared_concurrently(
    storage: NeonAttachmentStorage, stubber: Stubber
) -> None:
    stubber.add_client_error("put_object", "NoSuchBucket", http_status_code=404)
    stubber.add_client_error(
        "create_bucket", "BucketAlreadyOwnedByYou", http_status_code=409
    )
    stubber.add_response("put_object", {}, None)

    storage.save(b"x", "a.pdf", "bo_card")


def test_open_from_missing_bucket_raises_not_found(
    storage: NeonAttachmentStorage, stubber: Stubber
) -> None:
    stubber.add_client_error("get_object", "NoSuchBucket", http_status_code=404)

    with pytest.raises(NotFoundError):
        storage.open(VALID_KEY)


def test_delete_from_missing_bucket_is_a_no_op(
    storage: NeonAttachmentStorage, stubber: Stubber
) -> None:
    stubber.add_client_error("delete_object", "NoSuchBucket", http_status_code=404)

    storage.delete(VALID_KEY)


def test_restore_creates_missing_bucket(
    storage: NeonAttachmentStorage, stubber: Stubber
) -> None:
    _stub_missing_bucket(stubber)
    stubber.add_response("put_object", {}, None)

    storage.restore(VALID_KEY, b"data")
