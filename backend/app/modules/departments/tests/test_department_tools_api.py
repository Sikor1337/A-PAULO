"""Department tools: defaults, validation, permissions and enforcement."""

from app.modules.core_data.models import User
from app.modules.departments.models import Department
from app.modules.security.dependencies import get_current_user
from app.modules.security.models import Permission, UserGroup, security_user_groups
from app.modules.security.models.constants import (
    CAN_MANAGE_TASKS,
    CAN_VIEW_DEPARTMENTS,
    CAN_VIEW_TASKS,
)

DEPARTMENTS = "/api/v1/departments"
TASKS = "/api/v1/tasks"


def _department(api_client, name: str = "Remonty", **extra) -> dict:
    response = api_client.post(DEPARTMENTS, json={"name": name, **extra})
    assert response.status_code == 200, response.text
    return response.json()


def _set_tools(api_client, department_id: int, tools: list[str]) -> dict:
    response = api_client.patch(f"{DEPARTMENTS}/{department_id}", json={"tools": tools})
    assert response.status_code == 200, response.text
    return response.json()


def _create_task(api_client, department_id: int, title: str = "Zadanie", **extra):
    return api_client.post(
        TASKS, json={"title": title, "department_id": department_id, **extra}
    )


def _act_as_user_with(db_session, api_client, email: str, *codes: str) -> None:
    user = User(
        email=email, hashed_password="not-used", status="regular", is_active=True
    )
    db_session.add(user)
    db_session.flush()
    permissions = db_session.query(Permission).filter(Permission.code.in_(codes)).all()
    group = UserGroup(name=f"Grupa {email}", description="", permissions=permissions)
    db_session.add(group)
    db_session.flush()
    db_session.execute(
        security_user_groups.insert(), {"user_id": user.id, "group_id": group.id}
    )
    db_session.commit()
    api_client.app.dependency_overrides[get_current_user] = lambda: user


def test_create_department_tools_default_disabled(api_client) -> None:
    created = _department(api_client)
    assert created["tools"] == []
    assert api_client.get(f"{DEPARTMENTS}/{created['id']}").json()["tools"] == []

    with_tasks = _department(api_client, name="Media", tools=["tasks"])
    assert with_tasks["tools"] == ["tasks"]


def test_update_department_tools_roundtrip(api_client) -> None:
    department = _department(api_client)
    both = _set_tools(api_client, department["id"], ["tasks", "inventory"])
    assert sorted(both["tools"]) == ["inventory", "tasks"]

    only_inventory = _set_tools(api_client, department["id"], ["inventory"])
    assert only_inventory["tools"] == ["inventory"]

    untouched = api_client.patch(
        f"{DEPARTMENTS}/{department['id']}", json={"description": "Opis"}
    ).json()
    assert untouched["tools"] == ["inventory"]

    assert _set_tools(api_client, department["id"], [])["tools"] == []


def test_list_departments_returns_tools_per_department(api_client) -> None:
    first = _department(api_client, name="Alfa", tools=["tasks"])
    second = _department(api_client, name="Beta")
    rows = {row["id"]: row for row in api_client.get(DEPARTMENTS).json()}
    assert rows[first["id"]]["tools"] == ["tasks"]
    assert rows[second["id"]]["tools"] == []


def test_inventory_blocked_when_tool_disabled(api_client) -> None:
    department = _department(api_client)
    path = f"{DEPARTMENTS}/{department['id']}/inventory"
    payload = {"name": "Młotek", "location": "Szafa"}

    assert api_client.get(path).status_code == 403
    assert api_client.post(path, json=payload).status_code == 403
    assert api_client.put(f"{path}/1", json=payload).status_code == 403
    assert api_client.delete(f"{path}/1").status_code == 403

    _set_tools(api_client, department["id"], ["inventory"])
    assert api_client.get(path).json() == []


def test_unknown_department_returns_404_before_tool_check(api_client) -> None:
    assert api_client.get(f"{DEPARTMENTS}/999999/inventory").status_code == 404
    assert api_client.get(f"{TASKS}?department_id=999999").status_code == 404
    assert _create_task(api_client, 999999).status_code == 404


def test_tasks_blocked_when_tool_disabled(api_client) -> None:
    enabled = _department(api_client, name="Z narzędziem", tools=["tasks"])
    disabled = _department(api_client, name="Bez narzędzia")
    task = _create_task(api_client, enabled["id"]).json()

    assert api_client.get(f"{TASKS}?department_id={disabled['id']}").status_code == 403
    assert _create_task(api_client, disabled["id"], "X").status_code == 403
    move = api_client.patch(
        f"{TASKS}/{task['id']}", json={"department_id": disabled["id"]}
    )
    assert move.status_code == 403
    assert api_client.get(f"{TASKS}/{task['id']}").status_code == 200

    _set_tools(api_client, enabled["id"], [])
    assert api_client.get(f"{TASKS}/{task['id']}").status_code == 403
    update = api_client.patch(f"{TASKS}/{task['id']}", json={"title": "Nowy"})
    assert update.status_code == 403


def test_task_checklist_blocked_when_tool_disabled(api_client) -> None:
    department = _department(api_client, tools=["tasks"])
    task = _create_task(api_client, department["id"], checklist=["Punkt"]).json()
    item_id = task["checklist"][0]["id"]
    base = f"{TASKS}/{task['id']}"

    _set_tools(api_client, department["id"], [])
    assert api_client.post(f"{base}/checklist", json={"label": "N"}).status_code == 403
    update = api_client.patch(f"{base}/checklist/{item_id}", json={"label": "Z"})
    assert update.status_code == 403
    assert api_client.delete(f"{base}/checklist/{item_id}").status_code == 403
    assert api_client.delete(base).status_code == 403

    _set_tools(api_client, department["id"], ["tasks"])
    assert api_client.get(base).json()["checklist"][0]["label"] == "Punkt"
    assert api_client.delete(base).status_code in (200, 204)


def test_tool_reenable_restores_data(api_client) -> None:
    department = _department(api_client, tools=["tasks", "inventory"])
    inventory = f"{DEPARTMENTS}/{department['id']}/inventory"
    api_client.post(inventory, json={"name": "Młotek", "location": "Szafa"})
    _create_task(api_client, department["id"], checklist=["A"])

    _set_tools(api_client, department["id"], [])
    assert api_client.get(inventory).status_code == 403

    _set_tools(api_client, department["id"], ["tasks", "inventory"])
    assert [item["name"] for item in api_client.get(inventory).json()] == ["Młotek"]
    tasks = api_client.get(f"{TASKS}?department_id={department['id']}").json()
    assert [task["title"] for task in tasks] == ["Zadanie"]
    assert len(tasks[0]["checklist"]) == 1


def test_global_task_list_hides_disabled_departments(api_client) -> None:
    on = _department(api_client, name="On", tools=["tasks"])
    off = _department(api_client, name="Off", tools=["tasks"])
    _create_task(api_client, on["id"], "On")
    _create_task(api_client, off["id"], "Off")

    _set_tools(api_client, off["id"], [])
    assert [task["title"] for task in api_client.get(TASKS).json()] == ["On"]

    _set_tools(api_client, on["id"], [])
    assert api_client.get(TASKS).json() == []


def test_update_tools_requires_manage_permission(
    api_client, db_session, admin_user
) -> None:
    department = _department(api_client)
    _act_as_user_with(db_session, api_client, "viewer@example.com", CAN_VIEW_DEPARTMENTS)
    try:
        patch = api_client.patch(
            f"{DEPARTMENTS}/{department['id']}", json={"tools": ["tasks"]}
        )
        create = api_client.post(DEPARTMENTS, json={"name": "Nowy", "tools": ["tasks"]})
    finally:
        api_client.app.dependency_overrides[get_current_user] = lambda: admin_user
    assert patch.status_code == 403
    assert create.status_code == 403
    assert api_client.get(f"{DEPARTMENTS}/{department['id']}").json()["tools"] == []


def test_task_read_requires_view_departments(
    api_client, db_session, admin_user
) -> None:
    department = _department(api_client, tools=["tasks"])
    task = _create_task(api_client, department["id"]).json()
    _act_as_user_with(db_session, api_client, "tasks-only@example.com", CAN_VIEW_TASKS)
    try:
        listing = api_client.get(TASKS)
        detail = api_client.get(f"{TASKS}/{task['id']}")
    finally:
        api_client.app.dependency_overrides[get_current_user] = lambda: admin_user
    assert listing.status_code == 403
    assert detail.status_code == 403


def test_task_write_keeps_manage_tasks_permission(
    api_client, db_session, admin_user
) -> None:
    department = _department(api_client, tools=["tasks"])
    _act_as_user_with(db_session, api_client, "manager@example.com", CAN_MANAGE_TASKS)
    try:
        response = _create_task(api_client, department["id"])
    finally:
        api_client.app.dependency_overrides[get_current_user] = lambda: admin_user
    assert response.status_code == 200


def test_icon_outside_list_rejected(api_client) -> None:
    for icon in ("🔨", "nie-ma"):
        response = api_client.post(DEPARTMENTS, json={"name": "A", "icon": icon})
        assert response.status_code == 422
    department = _department(api_client, name="B", icon="hammer")
    assert department["icon"] == "hammer"
    for icon in ("🔨", "nie-ma"):
        response = api_client.patch(
            f"{DEPARTMENTS}/{department['id']}", json={"icon": icon}
        )
        assert response.status_code == 422
    assert _department(api_client, name="C", icon="")["icon"] == ""


def test_tools_validation_dedup_and_unknown_key(api_client) -> None:
    assert _department(api_client, tools=["tasks", "tasks"])["tools"] == ["tasks"]
    unknown = api_client.post(DEPARTMENTS, json={"name": "X", "tools": ["foo"]})
    assert unknown.status_code == 422
    too_long = api_client.post(
        DEPARTMENTS, json={"name": "Y", "tools": ["tasks", "inventory", "tasks"]}
    )
    assert too_long.status_code == 422


def test_patch_name_only_for_department_with_legacy_icon(
    api_client, db_session
) -> None:
    department = _department(api_client)
    db_session.get(Department, department["id"]).icon = "🔨"
    db_session.commit()

    renamed = api_client.patch(
        f"{DEPARTMENTS}/{department['id']}", json={"name": "Nowa nazwa"}
    )
    assert renamed.status_code == 200
    assert renamed.json()["icon"] == "🔨"

    with_tools = api_client.patch(
        f"{DEPARTMENTS}/{department['id']}", json={"tools": ["tasks"]}
    )
    assert with_tools.status_code == 200
    assert with_tools.json()["icon"] == "🔨"


def test_tool_catalog_is_served_from_backend(api_client) -> None:
    response = api_client.get(f"{DEPARTMENTS}/tools")
    assert response.status_code == 200, response.text
    assert response.json() == [
        {"key": "tasks", "label": "Zadania"},
        {"key": "inventory", "label": "Magazyn"},
    ]
