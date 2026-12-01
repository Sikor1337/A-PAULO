from collections.abc import Generator
from unittest.mock import MagicMock

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.dependencies import get_db
from app.core.errors import register_error_handlers
from app.modules.core_data.repositories import UserRepository
from app.modules.recruitment.access import get_recruitment_access_token
from app.modules.security.api import router
from app.modules.security.models import UserGroup
from app.modules.security.repositories import PermissionRepository
from app.modules.security.services.permissions import PermissionService


def permission_service(session: Session) -> PermissionService:
    return PermissionService(
        PermissionRepository(session), UserRepository(session), MagicMock()
    )


@pytest.fixture
def auth_client(db_session: Session) -> Generator[TestClient, None, None]:
    db_session.add(
        UserGroup(
            name="Staff",
            description="Default application access",
            is_system=True,
            system_key="staff",
        )
    )
    db_session.commit()
    app = FastAPI()
    register_error_handlers(app)
    app.include_router(router)

    def override_get_db() -> Generator[Session, None, None]:
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as client:
        yield client

    app.dependency_overrides.clear()


def test_register_login_refresh_and_current_user(
    auth_client: TestClient,
    db_session: Session,
) -> None:
    register_response = auth_client.post(
        "/auth/register",
        json={
            "email": "NewUser@example.com",
            "password": "StrongPass123",
            "first_name": "Jan",
            "last_name": "Kowalski",
        },
    )
    assert register_response.status_code == 200
    assert "username" not in register_response.json()
    assert register_response.json()["email"] == "newuser@example.com"
    assert register_response.json()["status"] == "regular"
    registered_id = register_response.json()["id"]
    assert len(permission_service(db_session).group_ids_for_user(registered_id)) == 1

    login_response = auth_client.post(
        "/auth/token",
        json={
            "username": "newuser@example.com",
            "password": "StrongPass123",
        },
    )
    assert login_response.status_code == 200
    tokens = login_response.json()
    assert tokens["access"]
    assert tokens["refresh"]

    refresh_response = auth_client.post(
        "/auth/token/refresh",
        json={"refresh": tokens["refresh"]},
    )
    assert refresh_response.status_code == 200
    assert refresh_response.json()["access"]

    current_user_response = auth_client.get(
        "/auth/user",
        headers={"Authorization": f"Bearer {tokens['access']}"},
    )
    assert current_user_response.status_code == 200
    assert current_user_response.json()["email"] == "newuser@example.com"


def test_register_from_recruitment_link_creates_candidate(
    auth_client: TestClient,
    db_session: Session,
) -> None:
    response = auth_client.post(
        "/auth/register",
        json={
            "email": "candidate@example.com",
            "password": "StrongPass123",
            "first_name": "Jan",
            "last_name": "Kowalski",
            "recruitment_token": get_recruitment_access_token(),
        },
    )

    assert response.status_code == 200
    assert response.json()["status"] == "new_volunteer"
    assert (
        permission_service(db_session).group_ids_for_user(response.json()["id"]) == []
    )


def test_register_rejects_invalid_recruitment_link(auth_client: TestClient) -> None:
    response = auth_client.post(
        "/auth/register",
        json={
            "email": "candidate@example.com",
            "password": "StrongPass123",
            "first_name": "Jan",
            "last_name": "Kowalski",
            "recruitment_token": "a" * 64,
        },
    )

    assert response.status_code == 422


def test_register_requires_first_and_last_name(auth_client: TestClient) -> None:
    for payload in (
        {"email": "a@example.com", "password": "StrongPass123"},
        {
            "email": "a@example.com",
            "password": "StrongPass123",
            "first_name": "  ",
            "last_name": "Kowalski",
        },
    ):
        assert auth_client.post("/auth/register", json=payload).status_code == 422


def test_register_rejects_duplicate_email(auth_client: TestClient) -> None:
    payload = {
        "email": "first@example.com",
        "password": "StrongPass123",
        "first_name": "Jan",
        "last_name": "Kowalski",
    }
    assert auth_client.post("/auth/register", json=payload).status_code == 200

    response = auth_client.post("/auth/register", json=payload)

    assert response.status_code == 409


def test_login_rejects_wrong_password(auth_client: TestClient) -> None:
    auth_client.post(
        "/auth/register",
        json={
            "email": "login@example.com",
            "password": "StrongPass123",
            "first_name": "Jan",
            "last_name": "Kowalski",
        },
    )

    response = auth_client.post(
        "/auth/token",
        json={"username": "login@example.com", "password": "wrong-password"},
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid credentials"


def _register_login_user(auth_client: TestClient) -> None:
    response = auth_client.post(
        "/auth/register",
        json={
            "email": "anna@example.com",
            "password": "StrongPass123",
            "first_name": "Anna",
            "last_name": "Nowak",
        },
    )
    assert response.status_code == 200


def test_login_rejects_local_part_of_email(auth_client: TestClient) -> None:
    _register_login_user(auth_client)

    response = auth_client.post(
        "/auth/token",
        json={"username": "anna", "password": "StrongPass123"},
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid credentials"


def test_login_normalizes_email_case(auth_client: TestClient) -> None:
    _register_login_user(auth_client)

    response = auth_client.post(
        "/auth/token",
        json={"username": "  Anna@Example.COM ", "password": "StrongPass123"},
    )

    assert response.status_code == 200


def test_login_error_is_identical_for_wrong_email_and_wrong_password(
    auth_client: TestClient,
) -> None:
    _register_login_user(auth_client)

    wrong_email = auth_client.post(
        "/auth/token",
        json={"username": "nobody@example.com", "password": "StrongPass123"},
    )
    wrong_password = auth_client.post(
        "/auth/token",
        json={"username": "anna@example.com", "password": "bad-password"},
    )

    assert wrong_email.status_code == wrong_password.status_code == 401
    assert wrong_email.json()["detail"] == wrong_password.json()["detail"]


def test_register_claims_migrated_recruitment_account_and_logs_in_by_email(
    auth_client: TestClient, db_session: Session
) -> None:
    from app.modules.recruitment.constants import MIGRATED_RECRUITMENT_PASSWORD

    UserRepository(db_session).create(
        email="migrated@example.com",
        hashed_password=MIGRATED_RECRUITMENT_PASSWORD,
        first_name="Stare",
        is_active=False,
    )
    db_session.commit()

    registered = auth_client.post(
        "/auth/register",
        json={
            "email": "migrated@example.com",
            "password": "StrongPass123",
            "first_name": "Anna",
            "last_name": "Nowak",
        },
    )
    assert registered.status_code == 200
    assert "username" not in registered.json()

    login = auth_client.post(
        "/auth/token",
        json={"username": "migrated@example.com", "password": "StrongPass123"},
    )
    assert login.status_code == 200
