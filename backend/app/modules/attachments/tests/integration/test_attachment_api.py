import asyncio
import re
from collections.abc import Generator
from datetime import datetime
from io import BytesIO
from unittest.mock import MagicMock
from urllib.parse import unquote
from zipfile import ZipFile

import pytest

from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.dependencies import get_db
from app.core.errors import register_error_handlers
from app.modules.attachments.api import router as attachments_router
from app.modules.attachments.dependencies import get_attachment_service
from app.modules.attachments.models import Attachment
from app.modules.attachments.repositories import AttachmentRepository
from app.modules.attachments.services import AttachmentService
from app.modules.audit.repositories import AuditRepository
from app.modules.audit.services import SqlAuditService
from app.modules.core_data.models import User
from app.modules.pi.repositories import (
    InfoHistoryRepository,
    BeneficiaryAssignmentRepository,
    BeneficiaryRepository,
    FunctionRepository,
    GroupRepository,
    VolunteerRepository,
)
from app.modules.pi.schemas.beneficiaries import BeneficiaryCreateRequest
from app.modules.pi.schemas.functions import FunctionCreateRequest
from app.modules.pi.schemas.volunteers import VolunteerCreateRequest
from app.modules.pi.services.beneficiaries import BeneficiaryService
from app.modules.pi.services.functions import FunctionService
from app.modules.pi.services.groups import GroupService
from app.modules.pi.services.volunteers import VolunteerService
from app.modules.security.dependencies import get_current_user


def _seed_scenario(db_session: Session, admin_user: User):
    """Group with one beneficiary assigned to one volunteer."""
    audit = SqlAuditService(AuditRepository(db_session))
    function = FunctionService(FunctionRepository(db_session)).create_function(
        FunctionCreateRequest(name="Odwiedziny")
    )
    volunteer = VolunteerService(
        VolunteerRepository(db_session), audit, MagicMock()
    ).create_volunteer(
        actor=admin_user,
        request=VolunteerCreateRequest(
            full_name="Anna Wolontariusz",
            email="anna.bo@example.com",
            join_date=datetime(2026, 1, 10, 9, 0),
            function_ids=[function.id],
        ),
    )
    group_service = GroupService(
        GroupRepository(db_session), audit, InfoHistoryRepository(db_session)
    )
    group = group_service.create_group(
        name="Grupa BO", actor=admin_user, can_manage_beneficiaries=True
    )
    beneficiary = BeneficiaryService(
        BeneficiaryRepository(db_session), audit, InfoHistoryRepository(db_session)
    ).create_beneficiary(
        actor=admin_user,
        request=BeneficiaryCreateRequest(
            full_name="Jan BO",
            address="ul. Testowa 1",
            group_id=group["id"],
            bo_enrolled=False,
        ),
    )
    group_service.update_group(
        group["id"],
        actor=admin_user,
        can_manage_beneficiaries=True,
        assignments=[
            {
                "beneficiary": beneficiary.id,
                "volunteers": [{"id": volunteer.id, "volunteer_info": ""}],
                "main_volunteer": volunteer.id,
            }
        ],
    )

    return group, group_service, beneficiary, volunteer


def _build_app(
    db_session: Session,
    user: User,
    storage,
) -> FastAPI:
    app = FastAPI()
    register_error_handlers(app)
    app.include_router(attachments_router, prefix="/api/v1")

    def override_get_db() -> Generator[Session, None, None]:
        yield db_session

    def override_service() -> AttachmentService:
        return AttachmentService(
            repo=AttachmentRepository(db_session),
            group_repo=GroupRepository(db_session),
            beneficiary_repo=BeneficiaryRepository(db_session),
            volunteer_repo=VolunteerRepository(db_session),
            assignment_repo=BeneficiaryAssignmentRepository(db_session),
            storage=storage,
            max_size_bytes=10 * 1024,
        )

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user] = lambda: user
    app.dependency_overrides[get_attachment_service] = override_service
    return app


def _filename_from_disposition(value: str) -> str:
    extended = re.search(r"filename\*=utf-8''(\S+?)(?:;|$)", value)
    if extended:
        return unquote(extended.group(1))
    return re.search(r'filename="([^"]*)"', value).group(1)  # type: ignore[union-attr]


def _upload_card(client: TestClient, group, beneficiary, volunteer) -> dict:
    response = client.post(
        "/api/v1/attachments/bo-cards",
        data={
            "group_id": group["id"],
            "beneficiary_id": beneficiary.id,
            "volunteer_id": volunteer.id,
            "period": "2026-06",
        },
        files={"content": ("karta.pdf", b"%PDF-1.4", "application/pdf")},
    )
    assert response.status_code == 201, response.text
    return response.json()


def test_bo_card_created_for_beneficiary_without_bo_flag(
    db_session: Session,
    admin_user: User,
    in_memory_storage,
) -> None:
    group, group_service, beneficiary, volunteer = _seed_scenario(
        db_session, admin_user
    )
    app = _build_app(db_session, admin_user, in_memory_storage)

    with TestClient(app) as client:
        upload_response = client.post(
            "/api/v1/attachments/bo-cards",
            data={
                "group_id": group["id"],
                "beneficiary_id": beneficiary.id,
                "volunteer_id": volunteer.id,
                "period": "2026-06",
            },
            files={"content": ("karta.pdf", b"%PDF-1.4", "application/pdf")},
        )
        assert upload_response.status_code == 201, upload_response.text
        uploaded = upload_response.json()
        assert uploaded["display_name"] == "karta.pdf"
        assert "created_by_username" not in uploaded
        assert "updated_by_username" not in uploaded
        assert uploaded["size_bytes"] == 8
        assert uploaded["storage_backend"] == "neon"
        assert len(in_memory_storage.objects) == 1
        (stored_key,) = in_memory_storage.objects
        assert re.fullmatch(r"bo_card/[0-9a-f]{32}\.pdf", stored_key)
        assert in_memory_storage.objects[stored_key] == b"%PDF-1.4"

        list_response = client.get(
            "/api/v1/attachments/bo-cards",
            params={"group_id": group["id"]},
        )
        assert list_response.status_code == 200
        listed = list_response.json()
        assert listed["total"] == 1
        assert [item["id"] for item in listed["items"]] == [uploaded["id"]]

        overview_response = client.get(
            "/api/v1/attachments/bo-cards",
            params={"search": "Jan", "limit": 10},
        )
        assert overview_response.status_code == 200
        overview = overview_response.json()
        assert overview["total"] == 1
        assert overview["items"][0]["id"] == uploaded["id"]
        assert overview["items"][0]["group_name"] == "Grupa BO"
        assert overview["items"][0]["beneficiary_name"] == "Jan BO"
        assert overview["items"][0]["volunteer_name"] == "Anna Wolontariusz"

        exact_period_response = client.get(
            "/api/v1/attachments/bo-cards",
            params={"period": "2026-06"},
        )
        assert exact_period_response.status_code == 200
        assert exact_period_response.json()["total"] == 1

        inverted_range_response = client.get(
            "/api/v1/attachments/bo-cards",
            params={"period_from": "2026-07", "period_to": "2026-06"},
        )
        assert inverted_range_response.status_code == 422

        legacy_all_response = client.get("/api/v1/attachments/bo-cards/all")
        assert legacy_all_response.status_code == 404

        patch_response = client.patch(
            f"/api/v1/attachments/{uploaded['id']}",
            json={
                "display_name": "Karta czerwiec.pdf",
                "description": "Sprawdzone przez koordynatora",
            },
        )
        assert patch_response.status_code == 200
        assert patch_response.json()["display_name"] == "Karta czerwiec.pdf"
        assert patch_response.json()["description"] == "Sprawdzone przez koordynatora"

        commented_response = client.get(
            "/api/v1/attachments/bo-cards",
            params={"has_comment": True},
        )
        assert commented_response.status_code == 200
        assert commented_response.json()["total"] == 1

        content_response = client.get(
            f"/api/v1/attachments/{uploaded['id']}/content",
        )
        assert content_response.status_code == 200
        assert content_response.content == b"%PDF-1.4"
        assert content_response.headers["content-type"] == "application/pdf"
        disposition = content_response.headers["content-disposition"]
        assert disposition.startswith("inline;")
        assert _filename_from_disposition(disposition) == "Karta czerwiec.pdf"
        assert content_response.headers["content-length"] == "8"
        assert content_response.headers["x-content-type-options"] == "nosniff"

        archive_response = client.get(
            "/api/v1/attachments/bo-cards/download",
            params={"search": "Jan"},
        )
        assert archive_response.status_code == 200
        assert archive_response.headers["x-bo-cards-included"] == "1"
        with ZipFile(BytesIO(archive_response.content)) as archive:
            names = archive.namelist()
            assert len(names) == 1
            assert names[0].endswith("Karta czerwiec.pdf")
            assert archive.read(names[0]) == b"%PDF-1.4"

        group_service.delete_group(group["id"], actor=admin_user)
        db_session.expire_all()
        retained_response = client.get(f"/api/v1/attachments/{uploaded['id']}")
        assert retained_response.status_code == 200
        assert retained_response.json()["group_id"] is None

        retained_content_response = client.get(
            f"/api/v1/attachments/{uploaded['id']}/content",
        )
        assert retained_content_response.status_code == 200
        assert retained_content_response.content == b"%PDF-1.4"

        delete_response = client.delete(f"/api/v1/attachments/{uploaded['id']}")
        assert delete_response.status_code == 200
        assert in_memory_storage.objects == {}

        empty_list_response = client.get(
            "/api/v1/attachments/bo-cards",
            params={"group_id": group["id"]},
        )
        assert empty_list_response.status_code == 200
        assert empty_list_response.json()["items"] == []
        assert empty_list_response.json()["total"] == 0

        invalid_query_response = client.get(
            "/api/v1/attachments/bo-cards",
            params={"group_id": 0},
        )
        assert invalid_query_response.status_code == 422

        invalid_upload_response = client.post(
            "/api/v1/attachments/bo-cards",
            data={
                "group_id": group["id"],
                "beneficiary_id": beneficiary.id,
                "volunteer_id": volunteer.id,
                "period": "06-2026",
            },
            files={"content": ("karta.txt", b"text", "text/plain")},
        )
        assert invalid_upload_response.status_code == 422

    app.dependency_overrides.clear()


def test_content_without_view_permission_returns_403(
    db_session: Session,
    admin_user: User,
    in_memory_storage,
) -> None:
    group, _, beneficiary, volunteer = _seed_scenario(db_session, admin_user)
    with TestClient(_build_app(db_session, admin_user, in_memory_storage)) as client:
        uploaded = _upload_card(client, group, beneficiary, volunteer)

    outsider = User(
        id=1001,
        email="outsider@example.com",
        first_name="Out",
        last_name="Sider",
        hashed_password="not-used",
        status="regular",
        is_active=True,
    )
    db_session.add(outsider)
    db_session.flush()
    reads: list[str] = []
    original_open = in_memory_storage.open
    in_memory_storage.open = lambda key: reads.append(key) or original_open(key)

    with TestClient(_build_app(db_session, outsider, in_memory_storage)) as client:
        response = client.get(f"/api/v1/attachments/{uploaded['id']}/content")

    assert response.status_code == 403
    assert reads == []


def test_content_for_legacy_local_record_returns_404(
    db_session: Session,
    admin_user: User,
    in_memory_storage,
) -> None:
    group, _, beneficiary, volunteer = _seed_scenario(db_session, admin_user)
    with TestClient(_build_app(db_session, admin_user, in_memory_storage)) as client:
        uploaded = _upload_card(client, group, beneficiary, volunteer)
        record = db_session.get(Attachment, uploaded["id"])
        record.storage_backend = "local"
        record.storage_key = "bo_card/" + "0" * 32 + ".pdf"
        db_session.flush()

        content = client.get(f"/api/v1/attachments/{uploaded['id']}/content")
        archive = client.get("/api/v1/attachments/bo-cards/download")

    assert content.status_code == 404
    assert content.json() == {"detail": "Attachment file not found"}
    assert archive.status_code == 200
    assert archive.headers["x-bo-cards-included"] == "0"


@pytest.mark.parametrize("name", ["zażółć gęślą.pdf", 'a"b\r\nc.pdf'])
def test_content_disposition_survives_unusual_display_names(
    db_session: Session,
    admin_user: User,
    in_memory_storage,
    name: str,
) -> None:
    group, _, beneficiary, volunteer = _seed_scenario(db_session, admin_user)
    with TestClient(_build_app(db_session, admin_user, in_memory_storage)) as client:
        uploaded = _upload_card(client, group, beneficiary, volunteer)
        record = db_session.get(Attachment, uploaded["id"])
        record.display_name = name
        db_session.flush()

        response = client.get(f"/api/v1/attachments/{uploaded['id']}/content")

    assert response.status_code == 200
    value = response.headers["content-disposition"]
    assert "\r" not in value and "\n" not in value
    assert response.content == b"%PDF-1.4"
    if name.startswith("za"):
        assert _filename_from_disposition(value) == name


def test_upload_storage_call_does_not_block_the_event_loop(
    db_session: Session,
    admin_user: User,
    in_memory_storage,
) -> None:
    group, _, beneficiary, volunteer = _seed_scenario(db_session, admin_user)
    ran_off_loop: list[bool] = []
    original_save = in_memory_storage.save

    def save(content: bytes, filename: str, context: str):
        try:
            asyncio.get_running_loop()
            ran_off_loop.append(False)
        except RuntimeError:
            ran_off_loop.append(True)
        return original_save(content, filename, context)

    in_memory_storage.save = save
    with TestClient(_build_app(db_session, admin_user, in_memory_storage)) as client:
        _upload_card(client, group, beneficiary, volunteer)

    assert ran_off_loop == [True]
