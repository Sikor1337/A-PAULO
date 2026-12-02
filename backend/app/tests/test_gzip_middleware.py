"""Response compression on the real application (the shared test client has none)."""

from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.dependencies import get_attachment_storage, get_db
from app.main import app
from app.modules.core_data.models import User
from app.modules.security.dependencies import get_current_user

API = "/api/v1"
PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 1200


@pytest.fixture
def gzip_client(
    db_session: Session, admin_user: User, in_memory_storage
) -> Generator[TestClient, None, None]:
    def override_get_db() -> Generator[Session, None, None]:
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_attachment_storage] = lambda: in_memory_storage
    app.dependency_overrides[get_current_user] = lambda: admin_user
    try:
        with TestClient(app) as client:
            yield client
    finally:
        app.dependency_overrides.clear()


def _create_functions(client: TestClient, count: int) -> None:
    for index in range(count):
        response = client.post(
            f"{API}/functions", json={"name": f"Funkcja kompresji {index:03d}"}
        )
        assert response.status_code == 200, response.text


def test_gzip_compresses_large_json(gzip_client: TestClient) -> None:
    _create_functions(gzip_client, 60)

    plain = gzip_client.get(f"{API}/functions", headers={"Accept-Encoding": "identity"})
    packed = gzip_client.get(f"{API}/functions", headers={"Accept-Encoding": "gzip"})

    assert len(plain.content) > 1024
    assert "content-encoding" not in plain.headers
    assert packed.headers["content-encoding"] == "gzip"
    # The client already inflates the body; equal JSON proves a lossless round trip.
    assert packed.json() == plain.json()


def test_gzip_skips_small_json(gzip_client: TestClient) -> None:
    response = gzip_client.get(f"{API}/functions", headers={"Accept-Encoding": "gzip"})

    assert len(response.content) < 1024
    assert "content-encoding" not in response.headers


def test_gzip_skips_image_responses(gzip_client: TestClient) -> None:
    created = gzip_client.post(
        f"{API}/volunteers",
        json={
            "full_name": "Anna Obraz",
            "email": "gzip.photo@example.com",
            "join_date": "2026-01-01T00:00:00",
        },
    ).json()
    url = f"{API}/volunteers/{created['id']}/photo"
    gzip_client.put(url, files={"file": ("a.png", PNG, "image/png")})

    response = gzip_client.get(url, headers={"Accept-Encoding": "gzip"})

    assert response.status_code == 200
    assert response.headers["content-type"] == "image/png"
    assert "content-encoding" not in response.headers
