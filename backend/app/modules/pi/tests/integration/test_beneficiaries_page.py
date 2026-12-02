"""Server-side paginated beneficiary list (`GET /beneficiaries/page`)."""

import pytest

from app.modules.core_data.models import User
from app.modules.security.dependencies import get_current_user
from app.modules.security.models import Permission, UserGroup, security_user_groups
from app.modules.security.models.constants import CAN_MANAGE_BENEFICIARIES

API = "/api/v1"
PAGE = f"{API}/beneficiaries/page"


MARK = "Zqxmark"


def _create(api_client, name: str, **extra) -> dict:
    payload = {"full_name": name, "address": f"ul. {MARK} 1", "phone": "100", **extra}
    response = api_client.post(f"{API}/beneficiaries", json=payload)
    assert response.status_code == 200, response.text
    return response.json()


def _group(api_client, name: str) -> dict:
    response = api_client.post(f"{API}/groups", json={"name": name})
    assert response.status_code == 200, response.text
    return response.json()


def _names(response) -> list[str]:
    assert response.status_code == 200, response.text
    return [item["full_name"] for item in response.json()["items"]]


def _marked(api_client, **params) -> list[str]:
    return _names(api_client.get(PAGE, params={"search": MARK, **params}))


def test_page_returns_total_and_items(api_client) -> None:
    for index in range(25):
        _create(api_client, f"Jan Numer{index:02d}")

    body = api_client.get(PAGE, params={"limit": 10, "search": MARK}).json()

    assert body["total"] == 25
    assert body["skip"] == 0
    assert body["limit"] == 10
    assert len(body["items"]) == 10
    assert {"id", "full_name", "group", "group_name", "status"} <= set(body["items"][0])


def test_page_without_matches_returns_zero_total(api_client) -> None:
    body = api_client.get(PAGE, params={"search": "NoSuchBeneficiaryXyz"}).json()

    assert body["items"] == []
    assert body["total"] == 0


def test_page_pagination_and_stable_order(api_client) -> None:
    for _ in range(7):
        _create(api_client, "Jan Taki Sam")

    seen: list[int] = []
    for skip in (0, 3, 6):
        params = {"skip": skip, "limit": 3, "search": MARK}
        seen.extend(
            item["id"] for item in api_client.get(PAGE, params=params).json()["items"]
        )

    assert len(seen) == 7
    assert len(set(seen)) == 7
    beyond = api_client.get(PAGE, params={"skip": 100, "limit": 3, "search": MARK})
    assert beyond.json()["items"] == []
    assert beyond.json()["total"] == 7


def test_page_sort_status_then_surname(api_client) -> None:
    _create(api_client, "Anna Zielińska", status="ZMARŁY")
    _create(api_client, "Jan Nowak")
    _create(api_client, "Ewa Kowalska")
    _create(api_client, "Madonna")

    asc = _marked(api_client)
    desc = _marked(api_client, sort_dir="desc")

    assert asc == ["Ewa Kowalska", "Madonna", "Jan Nowak", "Anna Zielińska"]
    assert desc == list(reversed(asc))


def test_page_sort_by_group_name_puts_missing_last(api_client) -> None:
    alpha = _group(api_client, "Alfa Zqx")
    beta = _group(api_client, "Beta Zqx")
    _create(api_client, "Bez Grupy A")
    _create(api_client, "W Becie", group=beta["id"])
    _create(api_client, "W Alfie", group=alpha["id"])

    assert _marked(api_client, sort_by="group_name") == [
        "W Alfie",
        "W Becie",
        "Bez Grupy A",
    ]


def test_page_search_escapes_wildcards_and_matches_status(api_client) -> None:
    _create(api_client, "Jan Procent", address="ul. Zqxperc 100% Dobra")
    _create(api_client, "Jan Tysiąc", address="ul. Zqxperc 1000 Dobra")
    _create(api_client, "Anna Podkreślnik", address="ul. Zqxund A_B")
    _create(api_client, "Anna Kreska", address="ul. Zqxund AxB")
    _create(api_client, "Zofia Zwykła", address="ul. Prosta", phone="7770001")
    _create(api_client, "Piotr Zmarły", status="ZMARŁY", address="ul. Zqxdead")

    def found(term: str) -> list[str]:
        return sorted(_names(api_client.get(PAGE, params={"search": term})))

    assert found("Zqxperc 100%") == ["Jan Procent"]
    assert found("Zqxund A_B") == ["Anna Podkreślnik"]
    assert found("ZWYKŁ") == ["Zofia Zwykła"]
    assert found("7770001") == ["Zofia Zwykła"]
    assert found("PROSTA") == ["Zofia Zwykła"]
    assert "Piotr Zmarły" not in found("obec")
    assert "Zofia Zwykła" in found("obec")
    assert "Piotr Zmarły" in found("zmar")
    assert _names(api_client.get(PAGE, params={"search": ""}))
    assert api_client.get(PAGE, params={"search": "x" * 101}).status_code == 422


def test_page_filters_group_bo_status(api_client) -> None:
    group = _group(api_client, "Filtr Zqx")
    _create(api_client, "A W Grupie", group=group["id"], bo_enrolled=True)
    _create(api_client, "B Bez Grupy")
    _create(api_client, "C Były", status="BYŁY")

    assert _marked(api_client, group=group["id"]) == ["A W Grupie"]
    assert _marked(api_client, bo_enrolled=True) == ["A W Grupie"]
    assert _marked(api_client, status="BYŁY") == ["C Były"]
    assert _marked(api_client, exclude_status="OBECNY") == ["C Były"]
    conflict = api_client.get(
        PAGE, params={"status": "OBECNY", "exclude_status": "OBECNY"}
    ).json()
    assert conflict["items"] == []
    assert conflict["total"] == 0
    assert api_client.get(PAGE, params={"group": 99999}).json()["items"] == []


@pytest.mark.parametrize(
    "params",
    [
        {"limit": 0},
        {"limit": 1001},
        {"skip": -1},
        {"sort_by": "unknown"},
        {"sort_dir": "sideways"},
    ],
)
def test_page_validation_limits(api_client, params) -> None:
    assert api_client.get(PAGE, params=params).status_code == 422


@pytest.mark.parametrize("limit", [1, 1000])
def test_page_accepts_limit_bounds(api_client, limit) -> None:
    assert api_client.get(PAGE, params={"limit": limit}).status_code == 200


def test_list_beneficiaries_still_returns_plain_array(api_client) -> None:
    _create(api_client, "Jan Tablica")

    for url in (f"{API}/beneficiaries", f"{API}/beneficiaries?limit=1000"):
        body = api_client.get(url).json()
        assert isinstance(body, list)
        assert "Jan Tablica" in {item["full_name"] for item in body}
    filtered = api_client.get(f"{API}/beneficiaries", params={"full_name": "tablica"})
    assert len(filtered.json()) == 1


def test_page_requires_view_permission(api_client, db_session) -> None:
    user = User(
        email="page.nobody@example.com",
        hashed_password="not-used",
        status="regular",
        is_active=True,
    )
    db_session.add(user)
    db_session.flush()
    permissions = (
        db_session.query(Permission)
        .filter(Permission.code.in_([CAN_MANAGE_BENEFICIARIES]))
        .all()
    )
    group = UserGroup(name="page-none", description="t", permissions=permissions)
    db_session.add(group)
    db_session.flush()
    db_session.execute(
        security_user_groups.insert(), {"user_id": user.id, "group_id": group.id}
    )
    db_session.commit()
    api_client.app.dependency_overrides[get_current_user] = lambda: user
    assert api_client.get(PAGE).status_code == 403

    api_client.app.dependency_overrides.pop(get_current_user)
    assert api_client.get(PAGE).status_code == 401
