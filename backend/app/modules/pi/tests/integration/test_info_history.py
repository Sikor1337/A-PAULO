"""API tests for versioned information history, masking and permissions."""

import pytest
from sqlalchemy.orm import Session

from app.modules.core_data.models import User
from app.modules.pi.constants import GROUP_COLOR_PALETTE
from app.modules.pi.models.history import InfoHistoryEntry
from app.modules.security.dependencies import get_current_user
from app.modules.security.models import Permission, UserGroup, security_user_groups
from app.modules.security.models.constants import (
    CAN_MANAGE_BENEFICIARIES,
    CAN_MANAGE_PI_GROUPS,
    CAN_VIEW_BENEFICIARIES,
    CAN_VIEW_PI_GROUPS,
)

API = "/api/v1"


def _login_as(api_client, db_session: Session, name: str, codes: list[str]) -> User:
    user = User(
        username=name,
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


@pytest.fixture
def admin_login(api_client, admin_user):
    def restore() -> None:
        api_client.app.dependency_overrides[get_current_user] = lambda: admin_user

    yield restore
    restore()


def _make_beneficiary(api_client, **extra) -> dict:
    payload = {"full_name": "Jan Podopieczny", "address": "ul. Prosta 1", **extra}
    response = api_client.post(f"{API}/beneficiaries", json=payload)
    assert response.status_code == 200, response.text
    return response.json()


def _make_volunteer(api_client, email: str = "anna@example.com") -> dict:
    response = api_client.post(
        f"{API}/volunteers",
        json={
            "full_name": "Anna Wolontariusz",
            "email": email,
            "join_date": "2026-01-01T00:00:00",
        },
    )
    assert response.status_code == 200, response.text
    return response.json()


def _group_payload(beneficiary_id, volunteer_id, current_info=None, info="x"):
    row = {
        "beneficiary": beneficiary_id,
        "volunteers": [{"id": volunteer_id, "volunteer_info": info}],
        "main_volunteer": volunteer_id,
    }
    if current_info is not None:
        row["current_info"] = current_info
    return row


def test_patch_beneficiary_current_info_creates_history_entry(api_client) -> None:
    beneficiary = _make_beneficiary(api_client, current_info="a")

    for value in ("b", "c"):
        assert (
            api_client.patch(
                f"{API}/beneficiaries/{beneficiary['id']}",
                json={"current_info": value},
            ).status_code
            == 200
        )

    entries = api_client.get(
        f"{API}/beneficiaries/{beneficiary['id']}/info-history"
    ).json()
    assert [entry["previous_value"] for entry in entries] == ["b", "a"]
    assert all(entry["field"] == "current_info" for entry in entries)
    assert entries[0]["author_display_name"] == "admin@example.com"
    assert "author_id" not in entries[0]


def test_no_history_entry_when_value_unchanged_or_previously_empty(
    api_client, db_session
) -> None:
    beneficiary = _make_beneficiary(api_client)
    url = f"{API}/beneficiaries/{beneficiary['id']}"

    api_client.patch(url, json={"current_info": "pierwsza"})
    api_client.patch(url, json={"current_info": "pierwsza"})

    assert api_client.get(f"{url}/info-history").json() == []
    assert db_session.query(InfoHistoryEntry).count() == 0


def test_beneficiary_info_history_endpoint_filters_field_and_validates(
    api_client, db_session
) -> None:
    beneficiary = _make_beneficiary(api_client, current_info="a")
    volunteer = _make_volunteer(api_client)
    db_session.add(
        InfoHistoryEntry(
            field="volunteer_info",
            beneficiary_id=beneficiary["id"],
            volunteer_id=volunteer["id"],
            previous_value="obce",
        )
    )
    db_session.commit()
    api_client.patch(
        f"{API}/beneficiaries/{beneficiary['id']}", json={"current_info": "b"}
    )

    url = f"{API}/beneficiaries/{beneficiary['id']}/info-history"
    entries = api_client.get(url).json()
    assert [entry["previous_value"] for entry in entries] == ["a"]
    assert api_client.get(url, params={"limit": 0}).status_code == 422
    assert api_client.get(f"{API}/beneficiaries/9999/info-history").status_code == 404


def test_group_current_info_and_volunteer_info_history(api_client) -> None:
    beneficiary = _make_beneficiary(api_client, current_info="stara")
    volunteer = _make_volunteer(api_client)

    created = api_client.post(
        f"{API}/groups",
        json={
            "name": "Grupa",
            "assignments": [
                _group_payload(beneficiary["id"], volunteer["id"], "stara", "v1")
            ],
        },
    ).json()
    assert created["beneficiaries"][0]["current_info"] == "stara"

    updated = api_client.patch(
        f"{API}/groups/{created['id']}",
        json={
            "assignments": [
                _group_payload(beneficiary["id"], volunteer["id"], "nowa", "v2")
            ]
        },
    )
    assert updated.status_code == 200
    assert updated.json()["beneficiaries"][0]["current_info"] == "nowa"

    current = api_client.get(
        f"{API}/beneficiaries/{beneficiary['id']}/info-history"
    ).json()
    assert [entry["previous_value"] for entry in current] == ["stara"]
    pair = api_client.get(
        f"{API}/assignments/info-history",
        params={"beneficiary": beneficiary["id"], "volunteer": volunteer["id"]},
    ).json()
    assert [entry["previous_value"] for entry in pair] == ["v1"]
    assert pair[0]["field"] == "volunteer_info"

    # The group PATCH recreates assignments with new ids; pair history survives.
    api_client.patch(
        f"{API}/groups/{created['id']}",
        json={
            "assignments": [
                _group_payload(beneficiary["id"], volunteer["id"], None, "v3")
            ]
        },
    )
    pair = api_client.get(
        f"{API}/assignments/info-history",
        params={"beneficiary": beneficiary["id"], "volunteer": volunteer["id"]},
    ).json()
    assert [entry["previous_value"] for entry in pair] == ["v2", "v1"]


def test_assignment_patch_volunteer_info_creates_history_entry(api_client) -> None:
    beneficiary = _make_beneficiary(api_client)
    volunteer = _make_volunteer(api_client)
    assignment = api_client.post(
        f"{API}/assignments",
        json={
            "beneficiary": beneficiary["id"],
            "volunteer": volunteer["id"],
            "additional_info": "start",
        },
    ).json()
    assert assignment["volunteer_info"] == "start"

    patched = api_client.patch(
        f"{API}/assignments/{assignment['id']}", json={"volunteer_info": "zmiana"}
    )
    assert patched.status_code == 200
    entries = api_client.get(
        f"{API}/assignments/info-history",
        params={"beneficiary": beneficiary["id"], "volunteer": volunteer["id"]},
    ).json()
    assert [entry["previous_value"] for entry in entries] == ["start"]


def test_assignment_info_history_endpoint_requires_both_params(api_client) -> None:
    beneficiary = _make_beneficiary(api_client)
    volunteer = _make_volunteer(api_client)
    url = f"{API}/assignments/info-history"

    assert api_client.get(url, params={"beneficiary": beneficiary["id"]}).status_code == 422
    assert (
        api_client.get(url, params={"beneficiary": 0, "volunteer": 1}).status_code == 422
    )
    assert (
        api_client.get(url, params={"beneficiary": 9999, "volunteer": volunteer["id"]})
        .status_code
        == 404
    )
    assert (
        api_client.get(url, params={"beneficiary": beneficiary["id"], "volunteer": 9999})
        .status_code
        == 404
    )


def test_group_color_roundtrip_and_palette_validation(api_client) -> None:
    color = GROUP_COLOR_PALETTE[0]
    group = api_client.post(f"{API}/groups", json={"name": "Kolor", "color": color})
    assert group.status_code == 200
    group_id = group.json()["id"]
    assert group.json()["color"] == color
    assert api_client.get(f"{API}/groups/{group_id}").json()["color"] == color
    listed = api_client.get(f"{API}/groups").json()
    assert listed[0]["color"] == color

    beneficiary = _make_beneficiary(api_client, group=group_id)
    assert beneficiary["group_color"] == color
    fetched = api_client.get(f"{API}/beneficiaries/{beneficiary['id']}").json()
    assert fetched["group_color"] == color

    assert (
        api_client.patch(f"{API}/groups/{group_id}", json={"color": None}).json()["color"]
        is None
    )
    assert (
        api_client.patch(f"{API}/groups/{group_id}", json={"color": "#123456"}).status_code
        == 422
    )
    assert api_client.patch(f"{API}/groups/{group_id}", json={"color": "red"}).status_code == 422


def test_info_history_endpoints_return_403_without_view(
    api_client, db_session, admin_login
) -> None:
    beneficiary = _make_beneficiary(api_client)
    volunteer = _make_volunteer(api_client)
    _login_as(api_client, db_session, "nobody", [])

    assert (
        api_client.get(
            f"{API}/beneficiaries/{beneficiary['id']}/info-history"
        ).status_code
        == 403
    )
    assert (
        api_client.get(
            f"{API}/assignments/info-history",
            params={"beneficiary": beneficiary["id"], "volunteer": volunteer["id"]},
        ).status_code
        == 403
    )


def test_group_detail_masks_current_info_without_view(
    api_client, db_session, admin_login
) -> None:
    beneficiary = _make_beneficiary(api_client, current_info="poufne")
    volunteer = _make_volunteer(api_client)
    group = api_client.post(
        f"{API}/groups",
        json={
            "name": "Maska",
            "assignments": [_group_payload(beneficiary["id"], volunteer["id"])],
        },
    ).json()

    assert group["beneficiaries"][0]["current_info"] == "poufne"
    _login_as(api_client, db_session, "viewer", [CAN_VIEW_PI_GROUPS])
    masked = api_client.get(f"{API}/groups/{group['id']}").json()
    assert masked["beneficiaries"][0]["current_info"] is None
    assert masked["beneficiaries"][0]["volunteers"][0]["volunteer_info"] == "x"


def test_group_current_info_ignored_without_manage_beneficiaries(
    api_client, db_session, admin_login
) -> None:
    beneficiary = _make_beneficiary(api_client, current_info="stara")
    volunteer = _make_volunteer(api_client)
    group = api_client.post(
        f"{API}/groups",
        json={
            "name": "Zakres",
            "assignments": [_group_payload(beneficiary["id"], volunteer["id"])],
        },
    ).json()
    _login_as(
        api_client,
        db_session,
        "groupmanager",
        [CAN_VIEW_PI_GROUPS, CAN_MANAGE_PI_GROUPS, CAN_VIEW_BENEFICIARIES],
    )

    response = api_client.patch(
        f"{API}/groups/{group['id']}",
        json={
            "assignments": [
                _group_payload(beneficiary["id"], volunteer["id"], "ukryta", "v2")
            ]
        },
    )

    assert response.status_code == 200
    assert response.json()["beneficiaries"][0]["current_info"] == "stara"
    assert db_session.query(InfoHistoryEntry).filter_by(field="current_info").count() == 0
    assert db_session.query(InfoHistoryEntry).filter_by(field="volunteer_info").count() == 1


def test_group_patch_current_info_by_manage_without_view_writes_audit_and_history(
    api_client, db_session, admin_login
) -> None:
    beneficiary = _make_beneficiary(api_client, current_info="stara")
    volunteer = _make_volunteer(api_client)
    group = api_client.post(
        f"{API}/groups",
        json={
            "name": "Audyt",
            "assignments": [_group_payload(beneficiary["id"], volunteer["id"])],
        },
    ).json()
    _login_as(
        api_client,
        db_session,
        "managenoview",
        [CAN_VIEW_PI_GROUPS, CAN_MANAGE_PI_GROUPS, CAN_MANAGE_BENEFICIARIES],
    )

    response = api_client.patch(
        f"{API}/groups/{group['id']}",
        json={
            "assignments": [_group_payload(beneficiary["id"], volunteer["id"], "nowa")]
        },
    )

    assert response.status_code == 200
    assert response.json()["beneficiaries"][0]["current_info"] is None
    history = db_session.query(InfoHistoryEntry).filter_by(field="current_info").all()
    assert [entry.previous_value for entry in history] == ["stara"]
    admin_login()
    events = api_client.get(f"{API}/groups/{group['id']}/audit").json()
    changed = [
        key
        for event in events
        for key in event["changes"]
        if key.startswith("informacje o podopiecznym (") or key == "current_info"
    ]
    assert changed


def test_group_audit_hides_current_info_without_view_both_shapes(
    api_client, db_session, admin_login
) -> None:
    beneficiary = _make_beneficiary(api_client, current_info="stara")
    volunteer = _make_volunteer(api_client)
    group = api_client.post(
        f"{API}/groups",
        json={
            "name": "Filtr",
            "assignments": [
                _group_payload(beneficiary["id"], volunteer["id"], None, "v1")
            ],
        },
    ).json()
    api_client.patch(
        f"{API}/groups/{group['id']}",
        json={
            "assignments": [
                _group_payload(beneficiary["id"], volunteer["id"], "nowa", "v1")
            ]
        },
    )

    full = api_client.get(f"{API}/groups/{group['id']}/audit").json()
    full_keys = {key for event in full for key in event["changes"]}
    assert "current_info" in full_keys
    assert any(key.startswith("informacje o podopiecznym (") for key in full_keys)

    _login_as(api_client, db_session, "auditor", [CAN_VIEW_PI_GROUPS])
    events = api_client.get(f"{API}/groups/{group['id']}/audit").json()
    keys = {key for event in events for key in event["changes"]}
    assert "current_info" not in keys
    assert not any(key.startswith("informacje o podopiecznym (") for key in keys)
    assert "address" not in keys  # untouched; other fields stay as before
    assert len(events) == len(full)

    stored = db_session.query(InfoHistoryEntry).count()
    assert stored == 1  # filtering does not mutate stored audit or history


def test_create_group_with_existing_beneficiary_creates_history_entry(
    api_client, db_session, admin_login
) -> None:
    beneficiary = _make_beneficiary(api_client, current_info="przed")
    volunteer = _make_volunteer(api_client)

    api_client.post(
        f"{API}/groups",
        json={
            "name": "Nowa",
            "assignments": [_group_payload(beneficiary["id"], volunteer["id"], "po")],
        },
    )
    entries = api_client.get(
        f"{API}/beneficiaries/{beneficiary['id']}/info-history"
    ).json()
    assert [entry["previous_value"] for entry in entries] == ["przed"]


def test_volunteer_readiness_patch_and_validation(api_client) -> None:
    volunteer = _make_volunteer(api_client)
    assert volunteer["readiness"] == "BRAK"
    assert volunteer["status"] == "Nowy"
    url = f"{API}/volunteers/{volunteer['id']}"

    for value in ("GOTOWY", "NIE_CHCE", "BRAK"):
        response = api_client.patch(url, json={"readiness": value})
        assert response.status_code == 200
        assert response.json()["readiness"] == value
    assert api_client.patch(url, json={"readiness": "MOZE"}).status_code == 422


def test_volunteer_assigned_beneficiaries_projection(api_client) -> None:
    volunteer = _make_volunteer(api_client)
    first = _make_beneficiary(api_client, full_name="Adam Pierwszy")
    second = _make_beneficiary(api_client, full_name="Barbara Druga")
    assert api_client.get(f"{API}/volunteers/{volunteer['id']}").json()[
        "assigned_beneficiaries"
    ] == []
    for beneficiary, is_main in ((first, True), (second, False)):
        api_client.post(
            f"{API}/assignments",
            json={
                "beneficiary": beneficiary["id"],
                "volunteer": volunteer["id"],
                "is_main": is_main,
            },
        )

    fetched = api_client.get(f"{API}/volunteers/{volunteer['id']}").json()
    assert fetched["assigned_beneficiaries"] == ["Adam Pierwszy", "Barbara Druga"]
    assert fetched["main_for_beneficiaries"] == ["Adam Pierwszy"]


def test_volunteer_create_defaults_to_nowy(api_client) -> None:
    created = _make_volunteer(api_client, "default@example.com")
    assert created["status"] == "Nowy"

    explicit = api_client.post(
        f"{API}/volunteers",
        json={
            "full_name": "Jawny Status",
            "email": "explicit@example.com",
            "join_date": "2026-01-01T00:00:00",
            "status": "Aktywny",
        },
    ).json()
    assert explicit["status"] == "Aktywny"


def test_info_fields_reject_values_over_max_length(api_client) -> None:
    beneficiary = _make_beneficiary(api_client)
    volunteer = _make_volunteer(api_client)
    too_long = "x" * 5001

    patched = api_client.patch(
        f"{API}/beneficiaries/{beneficiary['id']}", json={"current_info": too_long}
    )
    group = api_client.post(
        f"{API}/groups",
        json={
            "name": "Limit",
            "assignments": [
                _group_payload(beneficiary["id"], volunteer["id"], info=too_long)
            ],
        },
    )

    assert patched.status_code == 422
    assert group.status_code == 422


def test_group_current_info_change_with_same_named_beneficiaries_is_audited(
    api_client,
) -> None:
    first = _make_beneficiary(api_client, current_info="x")
    second = _make_beneficiary(api_client, current_info="y")
    volunteer = _make_volunteer(api_client)
    group = api_client.post(
        f"{API}/groups",
        json={
            "name": "Duplikaty",
            "assignments": [
                _group_payload(first["id"], volunteer["id"], None),
                {"beneficiary": second["id"], "volunteers": []},
            ],
        },
    ).json()

    response = api_client.patch(
        f"{API}/groups/{group['id']}",
        json={
            "assignments": [
                _group_payload(first["id"], volunteer["id"], "z"),
                {"beneficiary": second["id"], "volunteers": []},
            ]
        },
    )

    assert response.status_code == 200
    entries = api_client.get(
        f"{API}/beneficiaries/{first['id']}/info-history"
    ).json()
    assert [entry["previous_value"] for entry in entries] == ["x"]
    audit_keys = {
        key
        for event in api_client.get(f"{API}/groups/{group['id']}/audit").json()
        for key in event["changes"]
    }
    assert f"informacje o podopiecznym (Jan Podopieczny #{first['id']})" in audit_keys
