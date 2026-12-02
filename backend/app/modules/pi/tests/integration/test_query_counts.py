"""Statement-count guards for list endpoints and group saves."""

from collections.abc import Callable, Generator
from contextlib import contextmanager
from datetime import timedelta

import pytest
from sqlalchemy import event
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.modules.core_data.models import User
from app.modules.security.dependencies import get_current_user
from app.modules.security.services.token import TokenService

API = "/api/v1"
_IGNORED_PREFIXES = (
    "SET LOCAL",
    "SAVEPOINT",
    "RELEASE SAVEPOINT",
    "ROLLBACK TO SAVEPOINT",
)


@contextmanager
def count_statements(db_session: Session) -> Generator[list[str], None, None]:
    """Collect statements sent by the application (savepoints and SET LOCAL ignored)."""
    connection = db_session.connection()
    statements: list[str] = []

    def collect(conn, cursor, statement, parameters, context, executemany) -> None:
        if not statement.lstrip().startswith(_IGNORED_PREFIXES):
            statements.append(statement)

    event.listen(connection, "before_cursor_execute", collect)
    try:
        yield statements
    finally:
        event.remove(connection, "before_cursor_execute", collect)


def _volunteer(api_client, index: int) -> dict:
    response = api_client.post(
        f"{API}/volunteers",
        json={
            "full_name": f"Licznik {index}",
            "email": f"count.vol{index}@example.com",
            "join_date": "2026-01-01T00:00:00",
        },
    )
    assert response.status_code == 200, response.text
    return response.json()


def _beneficiary(api_client, index: int, group_id: int | None = None) -> dict:
    payload = {"full_name": f"Podopieczny {index}", "address": "ul. 1", "phone": "1"}
    if group_id is not None:
        payload["group_id"] = group_id
    response = api_client.post(f"{API}/beneficiaries", json=payload)
    assert response.status_code == 200, response.text
    return response.json()


def _group(api_client, name: str) -> dict:
    response = api_client.post(f"{API}/groups", json={"name": name})
    assert response.status_code == 200, response.text
    return response.json()


def _statements_for(db_session: Session, call: Callable[[], object]) -> int:
    with count_statements(db_session) as statements:
        call()
    return len(statements)


def test_query_count_beneficiary_list_is_constant(
    api_client, db_session: Session
) -> None:
    groups = [_group(api_client, f"Grupa {i}") for i in range(3)]
    for index in range(5):
        _beneficiary(api_client, index, groups[index % 3]["id"])
    small = _statements_for(db_session, lambda: api_client.get(f"{API}/beneficiaries"))
    for index in range(5, 30):
        _beneficiary(api_client, index, groups[index % 3]["id"])
    large = _statements_for(db_session, lambda: api_client.get(f"{API}/beneficiaries"))
    assert large == small


def test_query_count_volunteer_list_is_constant(
    api_client, db_session: Session
) -> None:
    for index in range(3):
        _volunteer(api_client, index)
    small = _statements_for(db_session, lambda: api_client.get(f"{API}/volunteers"))
    for index in range(3, 20):
        _volunteer(api_client, index)
    large = _statements_for(db_session, lambda: api_client.get(f"{API}/volunteers"))
    assert large == small


def _assignments(beneficiaries: list[dict], volunteer: dict) -> list[dict]:
    return [
        {
            "beneficiary": beneficiary["id"],
            "volunteers": [{"id": volunteer["id"], "volunteer_info": ""}],
            "main_volunteer": volunteer["id"],
            "current_info": None,
        }
        for beneficiary in beneficiaries
    ]


def test_query_count_replace_assignments_is_constant(
    api_client, db_session: Session
) -> None:
    """Re-saving an unchanged group issues a constant number of reads."""
    volunteer = _volunteer(api_client, 1)
    group = _group(api_client, "Grupa zapisu")
    beneficiaries = [_beneficiary(api_client, index) for index in range(20)]
    url = f"{API}/groups/{group['id']}"

    def selects(count: int) -> int:
        payload = {"assignments": _assignments(beneficiaries[:count], volunteer)}
        assert api_client.patch(url, json=payload).status_code == 200
        with count_statements(db_session) as statements:
            response = api_client.patch(url, json=payload)
        assert response.status_code == 200, response.text
        return len([s for s in statements if s.lstrip().startswith("SELECT")])

    small = selects(3)
    large = selects(20)
    assert large == small


@pytest.fixture
def real_auth_client(api_client, admin_user: User):
    """Client that authenticates through a real Bearer token (no user override)."""
    settings = get_settings()
    api_client.app.dependency_overrides.pop(get_current_user, None)
    token = TokenService(
        secret_key=settings.secret_key,
        algorithm=settings.algorithm,
        access_token_expire_minutes=settings.access_token_expire_minutes,
    ).create_access_token({"sub": str(admin_user.id)}, expires_delta=timedelta(hours=1))
    api_client.headers["Authorization"] = f"Bearer {token}"
    return api_client


def test_require_permission_query_overhead_is_two(
    real_auth_client, db_session: Session
) -> None:
    with count_statements(db_session) as statements:
        response = real_auth_client.get(f"{API}/functions")
    assert response.status_code == 200, response.text
    auth_statements = [s for s in statements if "users" in s or "permission" in s]
    assert len(auth_statements) == 2
