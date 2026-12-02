"""API tests for optional volunteer profile photos (upload, read, delete)."""

import pytest
from sqlalchemy import event
from sqlalchemy.orm import Session

from app.core.constants import VOLUNTEER_PHOTO_MAX_BYTES
from app.modules.core_data.models import User
from app.modules.pi.repositories import VolunteerRepository
from app.modules.security.dependencies import get_current_user
from app.modules.security.models import Permission, UserGroup, security_user_groups
from app.modules.security.models.constants import CAN_VIEW_VOLUNTEERS

API = "/api/v1"

PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 32
JPEG = b"\xff\xd8\xff\xe0" + b"\x00" * 32
WEBP = b"RIFF\x00\x00\x00\x00WEBPVP8 " + b"\x00" * 32
HEIC = b"\x00\x00\x00\x18ftypheic" + b"\x00" * 32
PDF = b"%PDF-1.7\n" + b"\x00" * 32
# A valid PNG prefix followed by HTML: magic bytes only look at the prefix.
POLYGLOT = PNG + b"<html><script>alert(1)</script></html>"


def _make_volunteer(api_client, email: str = "photo@example.com") -> dict:
    response = api_client.post(
        f"{API}/volunteers",
        json={
            "full_name": "Anna Zdjęcie",
            "email": email,
            "join_date": "2026-01-01T00:00:00",
        },
    )
    assert response.status_code == 200, response.text
    return response.json()


def _upload(api_client, volunteer_id: int, name: str, content: bytes, mime: str):
    return api_client.put(
        f"{API}/volunteers/{volunteer_id}/photo",
        files={"file": (name, content, mime)},
    )


def _login_as(api_client, db_session: Session, name: str, codes: list[str]) -> User:
    user = User(
        email=f"{name}@example.com",
        hashed_password="not-used",
        status="regular",
        is_active=True,
    )
    db_session.add(user)
    db_session.flush()
    permissions = (
        db_session.query(Permission).filter(Permission.code.in_(codes)).all()
        if codes
        else []
    )
    group = UserGroup(name=f"group-{name}", description="test", permissions=permissions)
    db_session.add(group)
    db_session.flush()
    db_session.execute(
        security_user_groups.insert(), {"user_id": user.id, "group_id": group.id}
    )
    db_session.commit()
    api_client.app.dependency_overrides[get_current_user] = lambda: user
    return user


@pytest.mark.parametrize(
    ("name", "content", "mime"),
    [
        ("a.png", PNG, "image/png"),
        ("a.JPG", JPEG, "image/jpeg"),
        ("a.jpeg", JPEG, "image/jpeg"),
        ("a.webp", WEBP, "image/webp"),
        ("a.png", PNG, "application/octet-stream"),
    ],
)
def test_photo_upload_returns_full_volunteer(
    api_client, in_memory_storage, name, content, mime
) -> None:
    volunteer = _make_volunteer(api_client)
    function = api_client.post(f"{API}/functions", json={"name": "Zdjęcia"}).json()
    api_client.patch(
        f"{API}/volunteers/{volunteer['id']}", json={"function_ids": [function["id"]]}
    )

    response = _upload(api_client, volunteer["id"], name, content, mime)

    assert response.status_code == 200, response.text
    body = response.json()
    assert body["id"] == volunteer["id"]
    assert body["has_photo"] is True
    assert body["photo_updated_at"] is not None
    assert body["function_ids"] == [function["id"]]
    assert "photo_key" not in body
    assert len(in_memory_storage.objects) == 1
    (key,) = in_memory_storage.objects
    assert key.startswith("volunteer_photos/")
    assert in_memory_storage.objects[key] == content


def test_photo_replace_removes_previous_object_and_patch_keeps_photo(
    api_client, in_memory_storage
) -> None:
    volunteer = _make_volunteer(api_client)
    _upload(api_client, volunteer["id"], "a.png", PNG, "image/png")
    (first_key,) = in_memory_storage.objects

    second = _upload(api_client, volunteer["id"], "b.jpg", JPEG, "image/jpeg")

    assert second.status_code == 200
    assert first_key not in in_memory_storage.objects
    assert len(in_memory_storage.objects) == 1

    patched = api_client.patch(
        f"{API}/volunteers/{volunteer['id']}", json={"notes": "zmiana"}
    )
    assert patched.json()["has_photo"] is True
    assert len(in_memory_storage.objects) == 1


@pytest.mark.parametrize(
    ("name", "content", "mime"),
    [
        ("a.pdf", PDF, "application/pdf"),
        ("a.heic", HEIC, "image/heic"),
        ("a.heif", HEIC, "image/heif"),
        ("a.svg", b"<svg></svg>", "image/svg+xml"),
        ("a.png", JPEG, "image/png"),
        ("a.jpg", PNG, "image/jpeg"),
        ("a.png", PNG, "text/html"),
        ("a.png", PNG[:8] + b"\x00" * VOLUNTEER_PHOTO_MAX_BYTES, "image/png"),
        ("a.png", b"", "image/png"),
        ("noextension", PNG, "image/png"),
    ],
)
def test_photo_upload_rejects_invalid_files(
    api_client, in_memory_storage, name, content, mime
) -> None:
    volunteer = _make_volunteer(api_client)

    response = _upload(api_client, volunteer["id"], name, content, mime)

    assert 400 <= response.status_code < 500
    assert response.json()["detail"]
    assert in_memory_storage.objects == {}
    fetched = api_client.get(f"{API}/volunteers/{volunteer['id']}").json()
    assert fetched["has_photo"] is False


def test_photo_upload_accepts_exactly_max_size(api_client, in_memory_storage) -> None:
    volunteer = _make_volunteer(api_client)
    content = PNG + b"\x00" * (VOLUNTEER_PHOTO_MAX_BYTES - len(PNG))

    response = _upload(api_client, volunteer["id"], "a.png", content, "image/png")

    assert response.status_code == 200
    assert len(in_memory_storage.objects) == 1


def test_photo_upload_rejects_one_byte_over_limit_with_polish_message(
    api_client, in_memory_storage
) -> None:
    volunteer = _make_volunteer(api_client)
    content = PNG + b"\x00" * (VOLUNTEER_PHOTO_MAX_BYTES + 1 - len(PNG))

    response = _upload(api_client, volunteer["id"], "a.png", content, "image/png")

    assert response.status_code == 422
    assert "zbyt duże" in response.json()["detail"]
    assert in_memory_storage.objects == {}


def test_photo_upload_without_file_is_rejected(api_client) -> None:
    volunteer = _make_volunteer(api_client)

    response = api_client.put(f"{API}/volunteers/{volunteer['id']}/photo")

    assert response.status_code == 422


def test_photo_upload_for_missing_volunteer_returns_404(
    api_client, in_memory_storage
) -> None:
    response = _upload(api_client, 987654, "a.png", PNG, "image/png")

    assert response.status_code == 404
    assert in_memory_storage.objects == {}


def test_photo_read_returns_content_with_safe_headers(api_client) -> None:
    volunteer = _make_volunteer(api_client)
    _upload(api_client, volunteer["id"], "a.png", PNG, "image/png")

    response = api_client.get(f"{API}/volunteers/{volunteer['id']}/photo")

    assert response.status_code == 200
    assert response.content == PNG
    assert response.headers["content-type"] == "image/png"
    assert response.headers["x-content-type-options"] == "nosniff"
    assert response.headers["content-disposition"] == "inline"


def test_photo_read_polyglot_is_served_as_image_with_nosniff(api_client) -> None:
    volunteer = _make_volunteer(api_client)
    uploaded = _upload(api_client, volunteer["id"], "a.png", POLYGLOT, "image/png")
    assert uploaded.status_code == 200

    response = api_client.get(f"{API}/volunteers/{volunteer['id']}/photo")

    assert response.headers["content-type"] == "image/png"
    assert response.headers["x-content-type-options"] == "nosniff"
    assert response.headers["content-disposition"] == "inline"


def test_photo_read_without_photo_or_volunteer_returns_404(api_client) -> None:
    volunteer = _make_volunteer(api_client)

    own = api_client.get(f"{API}/volunteers/{volunteer['id']}/photo")
    missing = api_client.get(f"{API}/volunteers/987654/photo")

    assert own.status_code == 404
    assert missing.status_code == 404


def test_photo_read_permissions(api_client, db_session) -> None:
    volunteer = _make_volunteer(api_client)
    _upload(api_client, volunteer["id"], "a.png", PNG, "image/png")
    url = f"{API}/volunteers/{volunteer['id']}/photo"

    _login_as(api_client, db_session, "nobody", [])
    assert api_client.get(url).status_code == 403

    _login_as(api_client, db_session, "viewer", [CAN_VIEW_VOLUNTEERS])
    assert api_client.get(url).status_code == 200

    api_client.app.dependency_overrides.pop(get_current_user)
    assert api_client.get(url).status_code == 401


def test_photo_write_requires_manage(api_client, db_session, in_memory_storage) -> None:
    volunteer = _make_volunteer(api_client)
    _upload(api_client, volunteer["id"], "a.png", PNG, "image/png")
    before = dict(in_memory_storage.objects)

    _login_as(api_client, db_session, "viewer", [CAN_VIEW_VOLUNTEERS])
    upload = _upload(api_client, volunteer["id"], "b.png", PNG, "image/png")
    delete = api_client.delete(f"{API}/volunteers/{volunteer['id']}/photo")

    assert upload.status_code == 403
    assert delete.status_code == 403
    assert in_memory_storage.objects == before


def test_photo_delete_clears_field_and_object_and_is_idempotent(
    api_client, in_memory_storage
) -> None:
    volunteer = _make_volunteer(api_client)
    url = f"{API}/volunteers/{volunteer['id']}/photo"

    empty = api_client.delete(url)
    assert empty.status_code == 200
    assert empty.json()["has_photo"] is False

    _upload(api_client, volunteer["id"], "a.png", PNG, "image/png")
    response = api_client.delete(url)

    assert response.status_code == 200
    assert response.json()["has_photo"] is False
    assert response.json()["photo_updated_at"] is None
    assert in_memory_storage.objects == {}
    assert api_client.get(url).status_code == 404


def test_photo_changes_are_not_audited(api_client) -> None:
    volunteer = _make_volunteer(api_client)
    audit_url = f"{API}/volunteers/{volunteer['id']}/audit"
    before = api_client.get(audit_url).json()

    _upload(api_client, volunteer["id"], "a.png", PNG, "image/png")
    _upload(api_client, volunteer["id"], "b.jpg", JPEG, "image/jpeg")
    api_client.delete(f"{API}/volunteers/{volunteer['id']}/photo")

    assert api_client.get(audit_url).json() == before


def test_delete_volunteer_removes_photo_object_and_keeps_audit(
    api_client, in_memory_storage
) -> None:
    function = api_client.post(f"{API}/functions", json={"name": "Audyt"}).json()
    volunteer = _make_volunteer(api_client)
    api_client.patch(
        f"{API}/volunteers/{volunteer['id']}", json={"function_ids": [function["id"]]}
    )
    _upload(api_client, volunteer["id"], "a.png", PNG, "image/png")
    assert len(in_memory_storage.objects) == 1

    response = api_client.delete(f"{API}/volunteers/{volunteer['id']}")

    assert response.status_code == 200
    assert in_memory_storage.objects == {}


def test_delete_volunteer_without_photo_still_works(api_client) -> None:
    volunteer = _make_volunteer(api_client)

    assert api_client.delete(f"{API}/volunteers/{volunteer['id']}").status_code == 200


def test_volunteer_response_defaults_without_photo(api_client) -> None:
    volunteer = _make_volunteer(api_client)

    assert volunteer["has_photo"] is False
    assert volunteer["photo_updated_at"] is None
    listed = api_client.get(f"{API}/volunteers").json()
    assert listed[0]["has_photo"] is False
    assert listed[0]["photo_updated_at"] is None


def test_get_by_id_for_update_locks_row(db_session: Session, api_client) -> None:
    volunteer = _make_volunteer(api_client)
    statements: list[str] = []

    def capture(conn, cursor, statement, parameters, context, executemany) -> None:
        statements.append(statement)

    engine = db_session.get_bind()
    event.listen(engine, "before_cursor_execute", capture)
    try:
        repo = VolunteerRepository(db_session)
        found = repo.get_by_id_for_update(volunteer["id"])
        missing = repo.get_by_id_for_update(987654)
    finally:
        event.remove(engine, "before_cursor_execute", capture)

    assert found is not None and found.id == volunteer["id"]
    assert missing is None
    selects = [s for s in statements if "FROM volunteers" in s]
    assert selects and all("FOR UPDATE" in s for s in selects)


def _photo_url(volunteer: dict) -> str:
    return f"{API}/volunteers/{volunteer['id']}/photo"


def test_photo_has_private_no_cache_headers(api_client) -> None:
    volunteer = _make_volunteer(api_client)
    _upload(api_client, volunteer["id"], "a.png", PNG, "image/png")

    response = api_client.get(_photo_url(volunteer))

    assert response.status_code == 200
    cache_control = response.headers["cache-control"]
    assert cache_control == "private, no-cache"
    assert "public" not in cache_control and "max-age" not in cache_control
    assert response.headers["vary"] == "Authorization"
    assert response.headers["etag"].startswith('"')


def test_photo_etag_304_without_opening_storage(
    api_client, in_memory_storage, monkeypatch
) -> None:
    volunteer = _make_volunteer(api_client)
    _upload(api_client, volunteer["id"], "a.png", PNG, "image/png")
    first = api_client.get(_photo_url(volunteer))
    etag = first.headers["etag"]

    def fail_open(storage_key: str):
        raise AssertionError("storage must not be opened for a 304")

    monkeypatch.setattr(in_memory_storage, "open", fail_open)
    conditional = api_client.get(_photo_url(volunteer), headers={"If-None-Match": etag})

    assert conditional.status_code == 304
    assert conditional.content == b""
    assert conditional.headers["etag"] == etag
    assert conditional.headers["cache-control"] == "private, no-cache"
    assert conditional.headers["vary"] == "Authorization"


def test_photo_mismatched_etag_returns_full_response(api_client) -> None:
    volunteer = _make_volunteer(api_client)
    _upload(api_client, volunteer["id"], "a.png", PNG, "image/png")

    response = api_client.get(
        _photo_url(volunteer), headers={"If-None-Match": '"other"'}
    )

    assert response.status_code == 200
    assert response.content == PNG


def test_photo_304_requires_auth_and_permission(api_client, db_session) -> None:
    volunteer = _make_volunteer(api_client)
    _upload(api_client, volunteer["id"], "a.png", PNG, "image/png")
    etag = api_client.get(_photo_url(volunteer)).headers["etag"]
    headers = {"If-None-Match": etag}

    _login_as(api_client, db_session, "nobody-etag", [])
    assert api_client.get(_photo_url(volunteer), headers=headers).status_code == 403

    api_client.app.dependency_overrides.pop(get_current_user)
    assert api_client.get(_photo_url(volunteer), headers=headers).status_code == 401


def test_photo_404_after_delete_with_old_etag(api_client) -> None:
    volunteer = _make_volunteer(api_client)
    _upload(api_client, volunteer["id"], "a.png", PNG, "image/png")
    etag = api_client.get(_photo_url(volunteer)).headers["etag"]

    assert api_client.delete(_photo_url(volunteer)).status_code == 200
    assert api_client.delete(_photo_url(volunteer)).status_code == 200

    response = api_client.get(_photo_url(volunteer), headers={"If-None-Match": etag})
    assert response.status_code == 404


def test_photo_etag_changes_after_reupload_and_hides_storage_key(
    api_client, in_memory_storage
) -> None:
    volunteer = _make_volunteer(api_client)
    _upload(api_client, volunteer["id"], "a.png", PNG, "image/png")
    first = api_client.get(_photo_url(volunteer))
    _upload(api_client, volunteer["id"], "a.png", PNG, "image/png")
    second = api_client.get(_photo_url(volunteer))

    assert first.headers["etag"] != second.headers["etag"]
    for response in (first, second):
        joined = " ".join(f"{k}={v}" for k, v in response.headers.items())
        assert "volunteer_photos" not in joined
        for key in in_memory_storage.objects:
            assert key not in joined


@pytest.mark.parametrize(
    "header_for",
    [
        lambda etag: f'"a", {etag}',
        lambda etag: f"W/{etag}",
        lambda etag: "*",
    ],
)
def test_if_none_match_accepts_list_weak_and_star(api_client, header_for) -> None:
    volunteer = _make_volunteer(api_client)
    _upload(api_client, volunteer["id"], "a.png", PNG, "image/png")
    etag = api_client.get(_photo_url(volunteer)).headers["etag"]

    response = api_client.get(
        _photo_url(volunteer), headers={"If-None-Match": header_for(etag)}
    )

    assert response.status_code == 304


@pytest.mark.parametrize("header", ["", "no-quotes"])
def test_if_none_match_rejects_empty_or_unquoted_values(api_client, header) -> None:
    volunteer = _make_volunteer(api_client)
    _upload(api_client, volunteer["id"], "a.png", PNG, "image/png")

    response = api_client.get(_photo_url(volunteer), headers={"If-None-Match": header})

    assert response.status_code == 200
