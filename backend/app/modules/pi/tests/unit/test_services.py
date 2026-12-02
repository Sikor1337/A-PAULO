from datetime import datetime
from types import SimpleNamespace
from unittest.mock import MagicMock

import pytest

from app.core.errors import ConflictError, NotFoundError, ValidationException
from app.modules.pi.schemas.beneficiaries import BeneficiaryCreateRequest
from app.modules.pi.schemas.functions import FunctionCreateRequest
from app.modules.pi.schemas.volunteers import VolunteerCreateRequest
from app.modules.pi.services.beneficiaries import BeneficiaryService
from app.modules.pi.services.functions import FunctionService
from app.modules.pi.services.groups import BeneficiaryAssignmentService, GroupService
from app.modules.pi.services.volunteers import VolunteerService


@pytest.fixture
def session() -> MagicMock:
    return MagicMock()


def build_service(service_cls, session: MagicMock, repo: MagicMock):
    service = service_cls.__new__(service_cls)
    service.repo = repo
    service.audit = MagicMock()
    service.storage = MagicMock()
    service.history = MagicMock()
    repo.flush = session.flush
    repo.refresh = session.refresh
    repo.commit = session.commit
    repo.rollback = session.rollback
    return service


def actor():
    return SimpleNamespace(id=99, email="admin@example.com")


def test_function_create_trims_name_and_commits(session: MagicMock) -> None:
    repo = MagicMock()
    service = build_service(FunctionService, session, repo)
    function = SimpleNamespace(id=1, name="Koordynator")
    repo.get_by_name.return_value = None
    repo.create.return_value = function

    result = service.create_function(FunctionCreateRequest(name="  Koordynator  "))

    assert result is function
    repo.get_by_name.assert_called_once_with("Koordynator")
    repo.create.assert_called_once_with(name="Koordynator")
    session.flush.assert_called_once()
    session.refresh.assert_called_once_with(function)
    session.commit.assert_called_once()


def test_function_create_rejects_blank_name_and_rolls_back(
    session: MagicMock,
) -> None:
    repo = MagicMock()
    service = build_service(FunctionService, session, repo)

    with pytest.raises(ValidationException):
        service.create_function(FunctionCreateRequest(name="   "))

    repo.create.assert_not_called()
    session.rollback.assert_called_once()


def test_function_delete_rejects_system_function(session: MagicMock) -> None:
    repo = MagicMock()
    service = build_service(FunctionService, session, repo)
    repo.get_by_id.return_value = SimpleNamespace(id=1, is_system=True)

    with pytest.raises(ConflictError):
        service.delete_function(1)

    repo.delete.assert_not_called()
    session.rollback.assert_called_once()


def test_volunteer_create_rejects_duplicate_email(session: MagicMock) -> None:
    repo = MagicMock()
    service = build_service(VolunteerService, session, repo)
    repo.exists.return_value = True

    with pytest.raises(ConflictError):
        service.create_volunteer(
            actor=actor(),
            request=VolunteerCreateRequest(
                full_name="Zajęty Wolontariusz",
                email="taken@example.com",
                join_date=datetime(2026, 1, 1),
            ),
        )

    repo.create.assert_not_called()
    session.rollback.assert_called_once()


def test_volunteer_create_syncs_functions_and_enriches(
    session: MagicMock,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    repo = MagicMock()
    service = build_service(VolunteerService, session, repo)
    volunteer = SimpleNamespace(
        id=5,
        full_name="Nowy Wolontariusz",
        email="new@example.com",
        phone=None,
        social_link=None,
        status="Nowy",
        readiness="BRAK",
        join_date=None,
        notes="",
        function_ids=[1, 2],
    )
    repo.exists.return_value = False
    repo.create.return_value = volunteer
    sync_functions = MagicMock()
    monkeypatch.setattr(service, "_sync_functions", sync_functions)
    monkeypatch.setattr(service, "_enrich_volunteer", lambda item: item)

    result = service.create_volunteer(
        actor=actor(),
        request=VolunteerCreateRequest(
            full_name="Nowy Wolontariusz",
            email="new@example.com",
            join_date=datetime(2026, 1, 1),
            function_ids=[1, 2],
        ),
    )

    assert result is volunteer
    repo.create.assert_called_once_with(
        VolunteerCreateRequest(
            full_name="Nowy Wolontariusz",
            email="new@example.com",
            join_date=datetime(2026, 1, 1),
            function_ids=[1, 2],
        )
    )
    sync_functions.assert_called_once_with(5, [1, 2])
    session.commit.assert_called_once()


def test_beneficiary_get_by_id_raises_not_found(session: MagicMock) -> None:
    repo = MagicMock()
    service = build_service(BeneficiaryService, session, repo)
    repo.get_by_id.return_value = None

    with pytest.raises(NotFoundError):
        service.get_beneficiary_by_id(404)


def test_beneficiary_create_commits_and_enriches(
    session: MagicMock,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    repo = MagicMock()
    service = build_service(BeneficiaryService, session, repo)
    beneficiary = SimpleNamespace(
        id=1,
        full_name="Podopieczny",
        address="Adres",
        phone=None,
        family_phone=None,
        description="",
        group_id=None,
        status="OBECNY",
        bo_enrolled=False,
        current_info="",
        group_name=None,
    )
    repo.create.return_value = beneficiary
    enrich = MagicMock(return_value=beneficiary)
    monkeypatch.setattr(service, "_enrich_beneficiary", enrich)

    result = service.create_beneficiary(
        actor=actor(),
        request=BeneficiaryCreateRequest(full_name="Podopieczny", address="Adres"),
    )

    assert result is beneficiary
    repo.create.assert_called_once_with(
        BeneficiaryCreateRequest(full_name="Podopieczny", address="Adres")
    )
    session.refresh.assert_called_once_with(beneficiary)
    session.commit.assert_called_once()
    enrich.assert_called_once_with(beneficiary)


def test_group_create_passes_assignments_to_replacement(
    session: MagicMock,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    repo = MagicMock()
    service = build_service(GroupService, session, repo)
    group = SimpleNamespace(id=3, name="Grupa")
    assignments = [{"beneficiary": 7, "volunteers": [{"id": 11}]}]
    repo.create.return_value = group
    repo.get_beneficiary.return_value = None
    replace_assignments = MagicMock()
    monkeypatch.setattr(service, "_replace_group_assignments", replace_assignments)
    monkeypatch.setattr(
        service,
        "get_group_detail",
        lambda group_id: {
            "id": group_id,
            "name": "Grupa",
            "leader_id": None,
            "beneficiaries": [],
        },
    )

    result = service.create_group(
        actor=actor(),
        can_manage_beneficiaries=True,
        name="Grupa",
        assignments=assignments,
    )

    assert result == {
        "id": 3,
        "name": "Grupa",
        "leader_id": None,
        "beneficiaries": [],
    }
    repo.create.assert_called_once_with(name="Grupa")
    replace_assignments.assert_called_once_with(3, assignments)
    session.commit.assert_called_once()


def test_assignment_create_rejects_duplicate_pair(session: MagicMock) -> None:
    repo = MagicMock()
    service = build_service(BeneficiaryAssignmentService, session, repo)
    repo.get_by_beneficiary_volunteer.return_value = SimpleNamespace(id=1)

    with pytest.raises(ConflictError):
        service.create_assignment(beneficiary_id=1, volunteer_id=2, actor=actor())

    repo.create.assert_not_called()
    session.rollback.assert_called_once()


def test_assignment_create_commits_new_assignment(session: MagicMock) -> None:
    repo = MagicMock()
    service = build_service(BeneficiaryAssignmentService, session, repo)
    assignment = SimpleNamespace(
        id=1,
        beneficiary_id=1,
        volunteer_id=2,
        is_main=True,
        volunteer_info="",
    )
    repo.get_by_beneficiary_volunteer.return_value = None
    repo.create.return_value = assignment

    result = service.create_assignment(
        beneficiary_id=1,
        volunteer_id=2,
        actor=actor(),
        is_main=True,
    )

    assert result is assignment
    repo.create.assert_called_once_with(
        beneficiary_id=1,
        volunteer_id=2,
        is_main=True,
    )
    session.refresh.assert_called_once_with(assignment)
    session.commit.assert_called_once()


# ---------------------------------------------------------------------------
# Volunteer profile photo: storage consistency (AC-05, AC-06)
# ---------------------------------------------------------------------------

_PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 16


def _photo_service(session: MagicMock, storage, photo_key: str | None = None):
    repo = MagicMock()
    volunteer = SimpleNamespace(
        id=7,
        photo_key=photo_key,
        photo_updated_at=None,
        full_name="Anna",
        email="a@example.com",
        phone=None,
        social_link=None,
        status="Nowy",
        readiness="BRAK",
        join_date=None,
        notes="",
    )

    def set_photo(item, key, updated_at):
        item.photo_key = key
        item.photo_updated_at = updated_at
        return item

    repo.get_by_id_for_update.return_value = volunteer
    repo.get_by_id.return_value = volunteer
    repo.enrich.side_effect = lambda item: item
    repo.set_photo.side_effect = set_photo
    service = build_service(VolunteerService, session, repo)
    service.storage = storage
    return service, repo, volunteer


def test_photo_replace_deletes_old_object_after_commit(
    session: MagicMock, in_memory_storage
) -> None:
    old = in_memory_storage.save(_PNG, "x.png", "volunteer_photos").storage_key
    service, _repo, volunteer = _photo_service(session, in_memory_storage, old)
    order: list[str] = []
    session.commit.side_effect = lambda **_: order.append(
        f"commit:{old in in_memory_storage.objects}"
    )

    result = service.set_photo(7, "new.png", "image/png", _PNG)

    assert result is volunteer
    assert order == ["commit:True"]  # old object still present at commit time
    assert old not in in_memory_storage.objects
    assert list(in_memory_storage.objects) == [volunteer.photo_key]
    assert volunteer.photo_updated_at is not None
    session.commit.assert_called_once_with(skip_audit=True)


def test_photo_db_error_removes_new_object_and_keeps_old(
    session: MagicMock, in_memory_storage
) -> None:
    old = in_memory_storage.save(_PNG, "x.png", "volunteer_photos").storage_key
    service, _repo, _volunteer = _photo_service(session, in_memory_storage, old)
    session.commit.side_effect = RuntimeError("db down")

    with pytest.raises(RuntimeError):
        service.set_photo(7, "new.png", "image/png", _PNG)

    session.rollback.assert_called_once()
    assert list(in_memory_storage.objects) == [old]


def test_photo_invalid_file_touches_neither_db_nor_storage(
    session: MagicMock, in_memory_storage
) -> None:
    service, repo, _volunteer = _photo_service(session, in_memory_storage)

    with pytest.raises(ValidationException):
        service.set_photo(7, "doc.pdf", "application/pdf", b"%PDF-1.7")

    repo.get_by_id_for_update.assert_not_called()
    assert in_memory_storage.objects == {}


def test_photo_delete_clears_field_and_object(
    session: MagicMock, in_memory_storage
) -> None:
    key = in_memory_storage.save(_PNG, "x.png", "volunteer_photos").storage_key
    service, _repo, volunteer = _photo_service(session, in_memory_storage, key)

    service.delete_photo(7)

    assert volunteer.photo_key is None
    assert volunteer.photo_updated_at is None
    assert in_memory_storage.objects == {}
    session.commit.assert_called_once_with(skip_audit=True)


def test_photo_delete_object_failure_is_only_logged(
    session: MagicMock, in_memory_storage, monkeypatch: pytest.MonkeyPatch
) -> None:
    key = in_memory_storage.save(_PNG, "x.png", "volunteer_photos").storage_key
    service, _repo, volunteer = _photo_service(session, in_memory_storage, key)
    monkeypatch.setattr(
        in_memory_storage, "delete", MagicMock(side_effect=RuntimeError("s3 down"))
    )

    service.delete_photo(7)

    assert volunteer.photo_key is None
    session.rollback.assert_not_called()


def test_volunteer_delete_removes_photo_after_commit(
    session: MagicMock, in_memory_storage
) -> None:
    key = in_memory_storage.save(_PNG, "x.png", "volunteer_photos").storage_key
    service, repo, _volunteer = _photo_service(session, in_memory_storage, key)

    service.delete_volunteer(7, actor=actor())

    repo.delete.assert_called_once()
    session.commit.assert_called_once()
    assert in_memory_storage.objects == {}


def test_volunteer_delete_survives_storage_failure(
    session: MagicMock, in_memory_storage, monkeypatch: pytest.MonkeyPatch
) -> None:
    key = in_memory_storage.save(_PNG, "x.png", "volunteer_photos").storage_key
    service, repo, _volunteer = _photo_service(session, in_memory_storage, key)
    monkeypatch.setattr(
        in_memory_storage, "delete", MagicMock(side_effect=RuntimeError("s3 down"))
    )

    service.delete_volunteer(7, actor=actor())

    repo.delete.assert_called_once()
    session.commit.assert_called_once()
    session.rollback.assert_not_called()


def test_volunteer_delete_failed_commit_keeps_photo_object(
    session: MagicMock, in_memory_storage
) -> None:
    key = in_memory_storage.save(_PNG, "x.png", "volunteer_photos").storage_key
    service, _repo, _volunteer = _photo_service(session, in_memory_storage, key)
    session.commit.side_effect = RuntimeError("db down")

    with pytest.raises(RuntimeError):
        service.delete_volunteer(7, actor=actor())

    session.rollback.assert_called_once()
    assert list(in_memory_storage.objects) == [key]


def test_open_photo_without_photo_raises_not_found(
    session: MagicMock, in_memory_storage
) -> None:
    service, _repo, _volunteer = _photo_service(session, in_memory_storage)

    with pytest.raises(NotFoundError):
        service.open_photo(7)
