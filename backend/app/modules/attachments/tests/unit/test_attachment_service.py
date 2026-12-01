import io
import logging
from tempfile import SpooledTemporaryFile
from types import SimpleNamespace
from unittest.mock import MagicMock
from zipfile import ZipFile

import pytest

from app.core.errors import (
    NotFoundError,
    StorageUnavailableError,
    ValidationException,
)
from app.infrastructure.storage import StoredFile
from app.modules.attachments.services import attachments as service_module
from app.modules.attachments.services.attachments import AttachmentService


class TrackedStream(io.BytesIO):
    """In-memory object body that remembers whether it was closed."""


class FakeStorage:
    def __init__(self) -> None:
        self.saved: list[tuple[bytes, str, str]] = []
        self.deleted: list[str] = []
        self.files: dict[str, bytes] = {}
        self.opened: list[TrackedStream] = []

    def save(self, content: bytes, filename: str, context: str) -> StoredFile:
        self.saved.append((content, filename, context))
        self.files["fake/key.pdf"] = content
        return StoredFile(storage_backend="neon", storage_key="fake/key.pdf")

    def delete(self, storage_key: str) -> None:
        self.deleted.append(storage_key)
        self.files.pop(storage_key, None)

    def read(self, storage_key: str) -> bytes:
        try:
            return self.files[storage_key]
        except KeyError as exc:
            raise NotFoundError("Attachment file not found") from exc

    def open(self, storage_key: str) -> TrackedStream:
        stream = TrackedStream(self.read(storage_key))
        self.opened.append(stream)
        return stream

    def restore(self, storage_key: str, content: bytes) -> None:
        self.files[storage_key] = content


def build_service(repo: MagicMock, storage: FakeStorage) -> AttachmentService:
    service = AttachmentService.__new__(AttachmentService)
    transaction = MagicMock()
    repo.commit = transaction.commit
    repo.rollback = transaction.rollback
    repo.refresh = transaction.refresh
    service.session = transaction
    service.storage = storage
    service.max_size_bytes = 10
    service.repo = repo
    return service


def test_create_bo_card_rejects_unsupported_file_type() -> None:
    repo = MagicMock()
    storage = FakeStorage()
    service = build_service(repo, storage)

    with pytest.raises(ValidationException):
        service.create_bo_card(
            group_id=1,
            beneficiary_id=2,
            volunteer_id=3,
            period="2026-06",
            filename="karta.txt",
            content_type="text/plain",
            content=b"abc",
            actor=SimpleNamespace(id=7),
        )

    repo.create.assert_not_called()
    assert storage.saved == []


def test_create_bo_card_saves_file_and_metadata(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    repo = MagicMock()
    storage = FakeStorage()
    service = build_service(repo, storage)
    attachment = SimpleNamespace(id=1)
    repo.create.return_value = attachment
    validate_scope = MagicMock()
    monkeypatch.setattr(service, "_validate_bo_card_scope", validate_scope)

    result = service.create_bo_card(
        group_id=1,
        beneficiary_id=2,
        volunteer_id=3,
        period="2026-6",
        filename="karta.pdf",
        content_type="application/pdf",
        content=b"%PDF-1.4",
        actor=SimpleNamespace(id=7),
        display_name="Czerwiec",
    )

    assert result is attachment
    validate_scope.assert_called_once_with(1, 2, 3)
    assert storage.saved == [(b"%PDF-1.4", "karta.pdf", "bo_card")]
    repo.create.assert_called_once()
    payload = repo.create.call_args.kwargs
    assert payload["context"] == "bo_card"
    assert payload["period"] == "2026-06"
    assert payload["display_name"] == "Czerwiec"
    assert payload["created_by_id"] == 7
    assert "updated_by_username" not in payload
    service.session.commit.assert_called_once()


def test_validate_bo_card_scope_ignores_bo_enrolled() -> None:
    service = build_service(MagicMock(), FakeStorage())
    service.group_repo = MagicMock()
    service.beneficiary_repo = MagicMock()
    service.volunteer_repo = MagicMock()
    service.assignment_repo = MagicMock()
    service.group_repo.get_by_id.return_value = SimpleNamespace(id=1)
    service.beneficiary_repo.get_by_id.return_value = SimpleNamespace(
        id=2, group_id=1, bo_enrolled=False
    )
    service.volunteer_repo.get_by_id.return_value = SimpleNamespace(id=3)
    service.assignment_repo.get_by_beneficiary_volunteer.return_value = SimpleNamespace(
        id=4
    )

    service._validate_bo_card_scope(1, 2, 3)

    service.beneficiary_repo.get_by_id.return_value = SimpleNamespace(
        id=2, group_id=9, bo_enrolled=False
    )
    with pytest.raises(ValidationException):
        service._validate_bo_card_scope(1, 2, 3)


def test_scope_validation_uses_domain_repositories() -> None:
    service = build_service(MagicMock(), FakeStorage())
    service.group_repo = MagicMock()
    service.beneficiary_repo = MagicMock()
    service.volunteer_repo = MagicMock()
    service.assignment_repo = MagicMock()
    service.group_repo.get_by_id.return_value = SimpleNamespace(id=1)
    service.beneficiary_repo.get_by_id.return_value = SimpleNamespace(
        id=2,
        group_id=1,
    )
    service.volunteer_repo.get_by_id.return_value = SimpleNamespace(id=3)
    service.assignment_repo.get_by_beneficiary_volunteer.return_value = SimpleNamespace(
        id=4
    )

    service._validate_bo_card_scope(1, 2, 3)

    service.group_repo.get_by_id.assert_called_once_with(1)
    service.beneficiary_repo.get_by_id.assert_called_once_with(2)
    service.volunteer_repo.get_by_id.assert_called_once_with(3)
    service.assignment_repo.get_by_beneficiary_volunteer.assert_called_once_with(2, 3)
    service.session.query.assert_not_called()


def test_delete_attachment_removes_file_before_committing_metadata() -> None:
    repo = MagicMock()
    storage = FakeStorage()
    storage.files["fake/key.pdf"] = b"pdf"
    repo.get_by_id.return_value = SimpleNamespace(storage_key="fake/key.pdf")
    service = build_service(repo, storage)

    service.delete_attachment(1)

    assert storage.deleted == ["fake/key.pdf"]
    assert storage.files == {}
    repo.delete.assert_called_once_with(repo.get_by_id.return_value)
    service.session.commit.assert_called_once()


def test_delete_attachment_restores_file_when_commit_fails() -> None:
    repo = MagicMock()
    storage = FakeStorage()
    storage.files["fake/key.pdf"] = b"pdf"
    repo.get_by_id.return_value = SimpleNamespace(storage_key="fake/key.pdf")
    service = build_service(repo, storage)
    service.session.commit.side_effect = RuntimeError("database unavailable")

    with pytest.raises(RuntimeError, match="database unavailable"):
        service.delete_attachment(1)

    assert storage.files["fake/key.pdf"] == b"pdf"
    service.session.rollback.assert_called_once()


def test_delete_attachment_removes_metadata_when_file_is_already_missing() -> None:
    repo = MagicMock()
    storage = FakeStorage()
    repo.get_by_id.return_value = SimpleNamespace(storage_key="missing.pdf")
    service = build_service(repo, storage)

    service.delete_attachment(1)

    repo.delete.assert_called_once_with(repo.get_by_id.return_value)
    service.session.commit.assert_called_once()


def _archive_row(key: str, name: str = "Karta.pdf", size: int = 3):
    attachment = SimpleNamespace(
        storage_key=key,
        size_bytes=size,
        period="2026-06",
        display_name=name,
        original_filename=name,
    )
    return (attachment, "Grupa", "Jan", "Anna")


def test_archive_skips_missing_files_and_returns_seeked_stream() -> None:
    storage = FakeStorage()
    storage.files["existing.pdf"] = b"pdf"
    service = build_service(MagicMock(), storage)

    archive_file, included_count = service._create_bo_cards_archive(
        [_archive_row("missing.pdf"), _archive_row("existing.pdf")]
    )
    try:
        assert included_count == 1
        assert archive_file.tell() == 0
        with ZipFile(archive_file) as archive:
            assert len(archive.namelist()) == 1
            assert archive.read(archive.namelist()[0]) == b"pdf"
    finally:
        archive_file.close()
    assert all(stream.closed for stream in storage.opened)


def test_archive_missing_file_does_not_count_towards_file_limit(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(service_module, "BO_CARD_ARCHIVE_MAX_FILES", 1)
    storage = FakeStorage()
    storage.files["a.pdf"] = b"pdf"
    service = build_service(MagicMock(), storage)

    archive_file, included_count = service._create_bo_cards_archive(
        [_archive_row("a.pdf", "A.pdf"), _archive_row("missing.pdf", "B.pdf")]
    )
    archive_file.close()

    assert included_count == 1


def test_archive_rejects_selection_over_file_limit_and_closes_stream(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(service_module, "BO_CARD_ARCHIVE_MAX_FILES", 1)
    storage = FakeStorage()
    storage.files["a.pdf"] = b"pdf"
    storage.files["b.pdf"] = b"pdf"
    service = build_service(MagicMock(), storage)

    with pytest.raises(ValidationException):
        service._create_bo_cards_archive(
            [_archive_row("a.pdf", "A.pdf"), _archive_row("b.pdf", "B.pdf")]
        )

    assert all(stream.closed for stream in storage.opened)


def test_archive_contains_all_selected_files_with_unique_names() -> None:
    storage = FakeStorage()
    storage.files["a.pdf"] = b"first"
    storage.files["b.pdf"] = b"second"
    service = build_service(MagicMock(), storage)

    archive_file, included_count = service._create_bo_cards_archive(
        [_archive_row("a.pdf"), _archive_row("b.pdf")]
    )
    with ZipFile(archive_file) as archive:
        contents = {name: archive.read(name) for name in archive.namelist()}
    archive_file.close()

    assert included_count == 2
    assert sorted(contents.values()) == [b"first", b"second"]
    assert len(contents) == 2


def test_archive_time_budget_raises_storage_unavailable(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    created: list[SpooledTemporaryFile] = []

    class RecordingSpooledFile(SpooledTemporaryFile):
        def __init__(self, *args, **kwargs) -> None:
            super().__init__(*args, **kwargs)
            created.append(self)

    clock = iter([0.0, 121.0, 122.0])
    monkeypatch.setattr(service_module, "monotonic", lambda: next(clock))
    monkeypatch.setattr(service_module, "SpooledTemporaryFile", RecordingSpooledFile)
    storage = FakeStorage()
    storage.files["a.pdf"] = b"pdf"
    service = build_service(MagicMock(), storage)

    with pytest.raises(StorageUnavailableError) as error:
        service._create_bo_cards_archive([_archive_row("a.pdf")])

    assert error.value.status_code == 503
    assert created and created[0].closed
    assert storage.opened == []


def test_open_content_returns_metadata_and_stream() -> None:
    repo = MagicMock()
    storage = FakeStorage()
    storage.files["fake/key.pdf"] = b"pdf"
    attachment = SimpleNamespace(storage_key="fake/key.pdf")
    repo.get_by_id.return_value = attachment
    service = build_service(repo, storage)

    result, stream = service.open_content(1)

    assert result is attachment
    assert stream.read() == b"pdf"


def test_open_content_missing_attachment_raises_not_found() -> None:
    repo = MagicMock()
    repo.get_by_id.return_value = None
    service = build_service(repo, FakeStorage())

    with pytest.raises(NotFoundError):
        service.open_content(1)


def test_open_content_missing_object_raises_not_found() -> None:
    repo = MagicMock()
    repo.get_by_id.return_value = SimpleNamespace(storage_key="gone/key.pdf")
    service = build_service(repo, FakeStorage())

    with pytest.raises(NotFoundError, match="Attachment file not found"):
        service.open_content(1)


def test_create_bo_card_deletes_object_when_metadata_fails(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    repo = MagicMock()
    repo.create.side_effect = RuntimeError("database unavailable")
    storage = FakeStorage()
    service = build_service(repo, storage)
    monkeypatch.setattr(service, "_validate_bo_card_scope", MagicMock())

    with pytest.raises(RuntimeError, match="database unavailable"):
        service.create_bo_card(
            group_id=1,
            beneficiary_id=2,
            volunteer_id=3,
            period="2026-06",
            filename="karta.pdf",
            content_type="application/pdf",
            content=b"%PDF-1.4",
            actor=SimpleNamespace(id=7),
        )

    service.session.rollback.assert_called_once()
    assert storage.deleted == ["fake/key.pdf"]
    assert storage.files == {}


def test_create_bo_card_keeps_original_error_when_cleanup_fails(
    monkeypatch: pytest.MonkeyPatch, caplog: pytest.LogCaptureFixture
) -> None:
    repo = MagicMock()
    repo.create.side_effect = RuntimeError("database unavailable")
    storage = FakeStorage()
    storage.delete = MagicMock(side_effect=StorageUnavailableError())  # type: ignore[method-assign]
    service = build_service(repo, storage)
    monkeypatch.setattr(service, "_validate_bo_card_scope", MagicMock())

    with (
        caplog.at_level(logging.ERROR),
        pytest.raises(RuntimeError, match="database unavailable"),
    ):
        service.create_bo_card(
            group_id=1,
            beneficiary_id=2,
            volunteer_id=3,
            period="2026-06",
            filename="karta.pdf",
            content_type="application/pdf",
            content=b"%PDF-1.4",
            actor=SimpleNamespace(id=7),
        )

    assert "Failed to clean up attachment" in caplog.text


def test_delete_attachment_keeps_original_error_when_restore_fails(
    caplog: pytest.LogCaptureFixture,
) -> None:
    repo = MagicMock()
    storage = FakeStorage()
    storage.files["fake/key.pdf"] = b"pdf"
    storage.restore = MagicMock(side_effect=StorageUnavailableError())  # type: ignore[method-assign]
    repo.get_by_id.return_value = SimpleNamespace(storage_key="fake/key.pdf")
    service = build_service(repo, storage)
    service.session.commit.side_effect = RuntimeError("database unavailable")

    with (
        caplog.at_level(logging.ERROR),
        pytest.raises(RuntimeError, match="database unavailable"),
    ):
        service.delete_attachment(1)

    assert "Failed to restore attachment" in caplog.text


def test_iter_file_closes_stream_when_exhausted_and_when_abandoned() -> None:
    from app.modules.attachments.api.attachments import _iter_file

    exhausted = TrackedStream(b"abcdef")
    assert b"".join(_iter_file(exhausted, chunk_size=4)) == b"abcdef"
    assert exhausted.closed

    abandoned = TrackedStream(b"abcdef")
    generator = _iter_file(abandoned, chunk_size=2)
    next(generator)
    generator.close()
    assert abandoned.closed
