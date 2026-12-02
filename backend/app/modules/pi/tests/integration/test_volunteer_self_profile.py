"""API tests for the own volunteer profile (`/volunteers/me`)."""

from sqlalchemy.orm import Session

from app.modules.core_data.models import User
from app.modules.pi.models.volunteer import Volunteer
from app.modules.security.dependencies import get_current_user

API = "/api/v1/volunteers/me"


def _login_as(api_client, db_session: Session, status: str, email: str) -> User:
    user = User(
        email=email,
        hashed_password="not-used",
        status=status,
        is_active=True,
    )
    db_session.add(user)
    db_session.commit()
    api_client.app.dependency_overrides[get_current_user] = lambda: user
    return user


def test_get_me_returns_null_without_profile(api_client, db_session) -> None:
    _login_as(api_client, db_session, "regular", "koord@example.com")

    response = api_client.get(API)

    assert response.status_code == 200
    assert response.json() is None


def test_create_me_uses_account_email_and_get_returns_it(
    api_client, db_session
) -> None:
    _login_as(api_client, db_session, "regular", "koord@example.com")

    created = api_client.post(
        API,
        json={"full_name": "  Jan Koordynator ", "phone": "+48 123 456 789"},
    )

    assert created.status_code == 201, created.text
    body = created.json()
    assert body["full_name"] == "Jan Koordynator"
    assert body["email"] == "koord@example.com"
    assert body["status"] == "Aktywny"
    assert body["join_date"] is not None
    assert api_client.get(API).json()["id"] == body["id"]


def test_create_me_ignores_email_sent_by_client(api_client, db_session) -> None:
    _login_as(api_client, db_session, "regular", "koord@example.com")

    response = api_client.post(
        API, json={"full_name": "Jan", "email": "inny@example.com"}
    )

    assert response.status_code == 201
    assert response.json()["email"] == "koord@example.com"


def test_create_me_conflicts_when_profile_exists_case_insensitive(
    api_client, db_session
) -> None:
    db_session.add(Volunteer(full_name="Stary", email="Koord@Example.com"))
    db_session.commit()
    _login_as(api_client, db_session, "regular", "koord@example.com")

    assert api_client.get(API).json()["full_name"] == "Stary"
    response = api_client.post(API, json={"full_name": "Jan"})

    assert response.status_code == 409


def test_create_me_forbidden_for_recruitment_candidate(
    api_client, db_session
) -> None:
    _login_as(api_client, db_session, "new_volunteer", "kandydat@example.com")

    response = api_client.post(API, json={"full_name": "Kandydat"})

    assert response.status_code == 403
    assert (
        db_session.query(Volunteer).filter_by(email="kandydat@example.com").count()
        == 0
    )


def test_create_me_rejects_blank_name(api_client, db_session) -> None:
    _login_as(api_client, db_session, "regular", "koord@example.com")

    response = api_client.post(API, json={"full_name": "   "})

    assert response.status_code == 422


def test_me_resolves_before_volunteer_id_route(api_client) -> None:
    response = api_client.get(API)

    assert response.status_code == 200
