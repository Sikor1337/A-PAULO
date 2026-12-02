"""Characterization of the audit and info-history payload written by group saves."""

from sqlalchemy.orm import Session

from app.modules.audit.models.audit import AuditEvent
from app.modules.pi.models.history import InfoHistoryEntry

API = "/api/v1"


def _beneficiary(api_client, name: str) -> dict:
    response = api_client.post(
        f"{API}/beneficiaries",
        json={
            "full_name": name,
            "address": "ul. Testowa 1",
            "phone": "+48 600 000 000",
        },
    )
    assert response.status_code == 200, response.text
    return response.json()


def _volunteer(api_client, index: int) -> dict:
    response = api_client.post(
        f"{API}/volunteers",
        json={
            "full_name": f"Wolontariusz {index}",
            "email": f"audit.vol{index}@example.com",
            "join_date": "2026-01-01T00:00:00",
        },
    )
    assert response.status_code == 200, response.text
    return response.json()


def _group(api_client) -> dict:
    response = api_client.post(f"{API}/groups", json={"name": "Grupa audytowa"})
    assert response.status_code == 200, response.text
    return response.json()


def _assignment(beneficiary: dict, volunteer: dict, info: str | None) -> dict:
    return {
        "beneficiary": beneficiary["id"],
        "volunteers": [{"id": volunteer["id"], "volunteer_info": "info"}],
        "main_volunteer": volunteer["id"],
        "current_info": info,
    }


def _events(db_session: Session, group_id: int) -> list[tuple]:
    rows = (
        db_session.query(AuditEvent)
        .filter(
            (AuditEvent.context_id == str(group_id))
            | (
                (AuditEvent.entity_type == "pi_group")
                & (AuditEvent.entity_id == str(group_id))
            )
        )
        .order_by(AuditEvent.id)
        .all()
    )
    return [
        (row.entity_type, row.entity_id, row.action, row.context_type, row.changes)
        for row in rows
    ]


def _history(db_session: Session) -> list[tuple]:
    return [
        (row.field, row.beneficiary_id, row.volunteer_id, row.previous_value)
        for row in db_session.query(InfoHistoryEntry).order_by(InfoHistoryEntry.id)
    ]


def test_group_assignments_audit_payload_unchanged(
    api_client, db_session: Session
) -> None:
    first = _beneficiary(api_client, "Pierwszy Podopieczny")
    second = _beneficiary(api_client, "Drugi Podopieczny")
    volunteer = _volunteer(api_client, 1)
    group = _group(api_client)
    url = f"{API}/groups/{group['id']}"

    added = api_client.patch(
        url,
        json={
            "assignments": [
                _assignment(first, volunteer, "pierwsza informacja"),
                _assignment(second, volunteer, "druga informacja"),
            ]
        },
    )
    assert added.status_code == 200, added.text
    after_add = _events(db_session, group["id"])
    assert [event[2] for event in after_add].count("GROUP_ASSIGNMENT_UPDATE") == 2
    beneficiary_event = next(
        event
        for event in after_add
        if event[0] == "pi_beneficiary" and event[1] == str(first["id"])
    )
    assert beneficiary_event[3] == "pi_group"
    assert beneficiary_event[4]

    changed = api_client.patch(
        url,
        json={"assignments": [_assignment(first, volunteer, "zmieniona informacja")]},
    )
    assert changed.status_code == 200, changed.text
    after_change = _events(db_session, group["id"])
    new_events = after_change[len(after_add) :]
    removed_event = next(
        event
        for event in new_events
        if event[0] == "pi_beneficiary" and event[1] == str(second["id"])
    )
    assert removed_event[2] == "GROUP_ASSIGNMENT_UPDATE"
    assert removed_event[4]
    assert (
        "current_info",
        first["id"],
        None,
        "pierwsza informacja",
    ) in _history(db_session)


def test_group_without_changes_records_no_audit(
    api_client, db_session: Session
) -> None:
    beneficiary = _beneficiary(api_client, "Bez Zmian")
    volunteer = _volunteer(api_client, 2)
    group = _group(api_client)
    url = f"{API}/groups/{group['id']}"
    payload = {"assignments": [_assignment(beneficiary, volunteer, "stała informacja")]}
    assert api_client.patch(url, json=payload).status_code == 200
    before = _events(db_session, group["id"])
    history = _history(db_session)

    assert api_client.patch(url, json=payload).status_code == 200

    assert _events(db_session, group["id"]) == before
    assert _history(db_session) == history
