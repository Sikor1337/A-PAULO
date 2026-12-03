"""Regression tests for the deterministic demo data set.

The data must load in one piece, respect the domain rules the services enforce,
and — most importantly — render through the real API so every screen of the
application has something to show right after loading.
"""

from collections import Counter
from collections.abc import Generator
from datetime import date

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.dependencies import get_attachment_storage, get_db
from app.core.errors import register_error_handlers
from app.modules.attachments.api import router as attachments_router
from app.modules.attachments.models import Attachment
from app.modules.bug_reports.api.bug_reports import router as bug_reports_router
from app.modules.bug_reports.models import BugReport
from app.modules.calendar.api import router as calendar_router
from app.modules.calendar.models import CalendarEvent
from app.modules.core_data.api.users import router as users_router
from app.modules.core_data.models import User
from app.modules.departments.api import router as departments_router
from app.modules.departments.models import (
    Department,
    DepartmentInventoryItem,
    DepartmentMember,
    DepartmentTool,
)
from app.modules.pi.api.beneficiaries import router as beneficiaries_router
from app.modules.pi.api.functions import router as functions_router
from app.modules.pi.api.groups import router as groups_router
from app.modules.pi.api.volunteers import router as volunteers_router
from app.modules.pi.constants import GROUP_COLOR_PALETTE, PHONE_MAX_LENGTH
from app.modules.pi.models.beneficiary import Beneficiary
from app.modules.pi.models.function import Function, volunteer_function
from app.modules.pi.models.group import BeneficiaryAssignment, Group
from app.modules.pi.models.history import InfoHistoryEntry
from app.modules.pi.models.volunteer import Volunteer
from app.modules.recruitment.api import router as recruitment_router
from app.modules.recruitment.models import (
    BeneficiaryRecruitmentField,
    BeneficiaryRecruitmentSubmission,
    RecruitmentField,
    RecruitmentOnboardingMeeting,
    RecruitmentSubmission,
)
from app.modules.security.api import router as security_router
from app.modules.security.dependencies import get_current_user
from app.modules.security.models import UserGroup, security_user_groups
from app.modules.tasks.api import router as tasks_router
from app.modules.tasks.models import Task, TaskStatus
from scripts.seed_required_data import (
    BENEFICIARY_RECRUITMENT_FIELDS,
    VOLUNTEER_RECRUITMENT_FIELDS,
)
from scripts.seed_sample_data import (
    ADMIN_EMAIL,
    BENEFICIARIES,
    COORDINATOR_EMAIL,
    SAMPLE_BENEFICIARY_COUNT,
    SAMPLE_GROUP_COUNT,
    SAMPLE_ONBOARDING_COUNT,
    SAMPLE_VOLUNTEER_COUNT,
    VIEWER_EMAIL,
    VIEWER_GROUP_NAME,
    VOLUNTEERS,
    load_bo_cards,
    load_onboarding_scenarios,
    load_sample_data,
)


def _count(session: Session, model: type) -> int:
    return session.scalar(select(func.count()).select_from(model)) or 0


def _user(session: Session, email: str) -> User:
    return session.scalars(select(User).where(User.email == email)).one()


# --------------------------------------------------------------------------
# Database content
# --------------------------------------------------------------------------


def test_sample_seed_loads_people_groups_and_assignments(db_session: Session) -> None:
    load_sample_data(db_session)

    assert _count(db_session, Volunteer) == SAMPLE_VOLUNTEER_COUNT == len(VOLUNTEERS)
    assert (
        _count(db_session, Beneficiary)
        == SAMPLE_BENEFICIARY_COUNT
        == len(BENEFICIARIES)
    )
    assert _count(db_session, Group) == SAMPLE_GROUP_COUNT
    assert _count(db_session, RecruitmentField) == len(VOLUNTEER_RECRUITMENT_FIELDS)
    assert _count(db_session, BeneficiaryRecruitmentField) == len(
        BENEFICIARY_RECRUITMENT_FIELDS
    )

    groups = db_session.scalars(select(Group)).all()
    assert all(group.leader_id is not None for group in groups)
    assert len({group.leader_id for group in groups}) == len(groups)
    assert all(group.color in GROUP_COLOR_PALETTE for group in groups)
    assert len({group.color for group in groups}) == len(groups)

    # Every state of both status enums is represented.
    assert {v.status for v in db_session.scalars(select(Volunteer))} == {
        "Nowy",
        "Aktywny",
        "Były",
    }
    assert {v.readiness for v in db_session.scalars(select(Volunteer))} == {
        "BRAK",
        "GOTOWY",
        "NIE_CHCE",
    }
    assert {b.status for b in db_session.scalars(select(Beneficiary))} == {
        "OBECNY",
        "ZMARŁY",
        "BYŁY",
        "DPS_ZOL",
    }

    # Present beneficiaries in a group always have exactly one main volunteer
    # from that group; people who passed away or left have none; one present
    # beneficiary (created from an application) is still waiting for a group.
    for beneficiary in db_session.scalars(select(Beneficiary)):
        assignments = db_session.scalars(
            select(BeneficiaryAssignment).where(
                BeneficiaryAssignment.beneficiary_id == beneficiary.id
            )
        ).all()
        mains = [a for a in assignments if a.is_main]
        if beneficiary.status in {"ZMARŁY", "BYŁY"} or beneficiary.group_id is None:
            assert not assignments
        else:
            assert len(mains) == 1
    ungrouped = db_session.scalars(
        select(Beneficiary).where(Beneficiary.group_id.is_(None))
    ).all()
    assert [b.status for b in ungrouped] == ["OBECNY"]
    assert any(
        not a.is_main for a in db_session.scalars(select(BeneficiaryAssignment))
    ), "shared care (a non-main helper) must be visible"
    assert (
        db_session.scalar(
            select(func.count())
            .select_from(Beneficiary)
            .where(Beneficiary.bo_enrolled.is_(True))
        )
        >= 4
    )


def test_sample_seed_respects_input_limits(db_session: Session) -> None:
    load_sample_data(db_session)

    for beneficiary in db_session.scalars(select(Beneficiary)):
        assert len(beneficiary.phone or "") <= PHONE_MAX_LENGTH
        assert len(beneficiary.family_phone or "") <= PHONE_MAX_LENGTH
    for volunteer in db_session.scalars(select(Volunteer)):
        assert len(volunteer.phone or "") <= PHONE_MAX_LENGTH
    emails = [v.email for v in db_session.scalars(select(Volunteer))]
    assert len(emails) == len(set(emails))


def test_sample_seed_populates_functions_and_information_history(
    db_session: Session,
) -> None:
    load_sample_data(db_session)

    assert _count(db_session, Function) == 2 + 5  # system + manual
    assert _count(db_session, volunteer_function) >= 5
    assert (
        db_session.scalar(
            select(func.count())
            .select_from(Function)
            .where(Function.is_active.is_(False))
        )
        == 1
    )

    beneficiaries = db_session.scalars(select(Beneficiary)).all()
    assignments = db_session.scalars(select(BeneficiaryAssignment)).all()
    assert all(item.current_info for item in beneficiaries)
    assert all(item.volunteer_info for item in assignments)

    history = db_session.scalars(select(InfoHistoryEntry)).all()
    assert {entry.field for entry in history} == {"current_info", "volunteer_info"}
    assert all(entry.author_display_name for entry in history)
    assert all(entry.previous_value for entry in history)
    for entry in history:
        if entry.field == "volunteer_info":
            assert entry.volunteer_id is not None


def test_sample_seed_populates_departments_tasks_and_calendar(
    db_session: Session,
) -> None:
    load_sample_data(db_session)

    departments = db_session.scalars(select(Department)).all()
    assert sum(d.is_archived for d in departments) == 1
    assert (
        db_session.scalar(
            select(func.count(func.distinct(DepartmentTool.department_id)))
        )
        >= 4
    )
    assert {m.status for m in db_session.scalars(select(DepartmentMember))} == {
        "ACTIVE",
        "PENDING",
    }
    inventory = db_session.scalars(select(DepartmentInventoryItem)).all()
    assert any(item.borrowed_by_volunteer_id for item in inventory)
    assert any(item.borrowed_by_volunteer_id is None for item in inventory)
    assert all(
        (item.borrowed_at is None) == (item.borrowed_by_volunteer_id is None)
        for item in inventory
    )

    # Tasks only live in departments with the tasks tool enabled.
    enabled_for_tasks = set(
        db_session.scalars(
            select(DepartmentTool.department_id).where(
                DepartmentTool.tool_key == "tasks", DepartmentTool.enabled.is_(True)
            )
        )
    )
    tasks = db_session.scalars(select(Task)).all()
    assert {task.department_id for task in tasks} <= enabled_for_tasks
    assert {task.status for task in tasks} == {s.value for s in TaskStatus}
    today = date.today()
    assert any(
        t.due_date < today and t.status != TaskStatus.ZROBIONE.value for t in tasks
    ), "an overdue open task must exist"
    assert any(t.due_date >= today for t in tasks)
    for task in tasks:
        assert (task.completed_at is not None) == (task.status == "ZROBIONE")
        if task.checklist and not task.status_is_manual:
            all_done = all(item.is_done for item in task.checklist)
            assert (task.status == "ZROBIONE") == all_done
        assert task.assignees
    assert any(task.event_id for task in tasks)

    events = db_session.scalars(select(CalendarEvent)).all()
    assert {e.status for e in events} == {"draft", "published", "cancelled"}
    assert {e.visibility for e in events} == {"organization", "admins"}
    assert any(e.recurrence_rule for e in events)
    assert any(e.is_all_day for e in events)
    assert all(e.ends_at >= e.starts_at for e in events)
    assert len({e.uid for e in events}) == len(events)
    now = db_session.scalar(select(func.now()))
    assert any(e.starts_at > now for e in events if e.status == "published")
    assert any(e.starts_at < now for e in events)

    reports = db_session.scalars(select(BugReport)).all()
    assert {r.status for r in reports} == {
        "NOWY",
        "W_TRAKCIE",
        "ROZWIĄZANY",
        "ODRZUCONY",
    }
    assert all(
        r.resolution_comment for r in reports if r.status in {"ROZWIĄZANY", "ODRZUCONY"}
    )


def test_sample_seed_covers_every_recruitment_stage(db_session: Session) -> None:
    load_sample_data(db_session)

    submissions = db_session.scalars(select(RecruitmentSubmission)).all()
    assert Counter(s.status for s in submissions) == {
        "SUBMITTED": 1,
        "ONBOARDING": SAMPLE_ONBOARDING_COUNT,
        "ACCEPTED": 1,
        "REJECTED": 1,
        "RETURNED": 1,
    }
    field_keys = {f.key for f in db_session.scalars(select(RecruitmentField))}
    for submission in submissions:
        assert {answer["key"] for answer in submission.answers} == field_keys
        assert submission.user.email == submission.email
        if submission.status == "ACCEPTED":
            volunteer = db_session.get(Volunteer, submission.volunteer_id)
            assert volunteer is not None and volunteer.email == submission.email
            assert submission.user.status == "regular"
        else:
            assert submission.volunteer_id is None
            assert submission.user.status == "new_volunteer"
        if submission.status == "RETURNED":
            assert submission.return_reason
        if submission.status == "REJECTED":
            assert submission.decision_comment

    progress = sorted(
        sum(m.attended_at is not None for m in s.onboarding_meetings)
        for s in submissions
        if s.status == "ONBOARDING"
    )
    assert progress == [0, 2, 3, 4]
    assert _count(db_session, RecruitmentOnboardingMeeting) == 16

    applications = db_session.scalars(select(BeneficiaryRecruitmentSubmission)).all()
    assert {a.status for a in applications} == {
        "NEW",
        "BENEFICIARY_CREATED",
        "REJECTED",
        "ARCHIVED",
    }
    beneficiary_keys = {
        f.key for f in db_session.scalars(select(BeneficiaryRecruitmentField))
    }
    for application in applications:
        assert {a["key"] for a in application.answers} == beneficiary_keys
        if application.status == "BENEFICIARY_CREATED":
            assert db_session.get(Beneficiary, application.beneficiary_id) is not None
        else:
            assert application.beneficiary_id is None
        assert (application.status == "ARCHIVED") == (
            application.archived_at is not None
        )


def test_sample_seed_creates_staff_and_view_only_accounts(
    db_session: Session,
) -> None:
    load_sample_data(db_session)

    groups_by_user: dict[str, set[str]] = {
        user.email: set() for user in db_session.scalars(select(User))
    }
    for email, system_key, name in db_session.execute(
        select(User.email, UserGroup.system_key, UserGroup.name)
        .join(security_user_groups, security_user_groups.c.user_id == User.id)
        .join(UserGroup, UserGroup.id == security_user_groups.c.group_id)
    ):
        groups_by_user[email].add(system_key or name)
    assert groups_by_user[ADMIN_EMAIL] == {"admin"}
    assert groups_by_user[COORDINATOR_EMAIL] == {"staff"}
    assert groups_by_user[VIEWER_EMAIL] == {VIEWER_GROUP_NAME}
    assert groups_by_user["demo.candidate@example.com"] == set()

    viewer_group = db_session.scalars(
        select(UserGroup).where(UserGroup.name == VIEWER_GROUP_NAME)
    ).one()
    codes = {p.code for p in viewer_group.permissions}
    assert codes and all(
        code.startswith("CAN_VIEW_") or code == "CAN_SUBMIT_BUG_REPORTS"
        for code in codes
    )


def test_sample_seed_refuses_a_populated_environment(db_session: Session) -> None:
    load_sample_data(db_session)

    with pytest.raises(RuntimeError, match="pustej bazy"):
        load_sample_data(db_session)
    # The additive scenario loader stays idempotent.
    assert load_onboarding_scenarios(db_session) == 0
    assert _count(db_session, RecruitmentSubmission) == 8


def test_sample_seed_does_not_touch_an_environment_with_real_data(
    db_session: Session,
) -> None:
    db_session.add(
        Volunteer(full_name="Realna Osoba", email="real@example.org", status="Aktywny")
    )
    db_session.flush()

    with pytest.raises(RuntimeError, match="pustej bazy"):
        load_sample_data(db_session)


# --------------------------------------------------------------------------
# Presentation through the real API
# --------------------------------------------------------------------------


@pytest.fixture
def demo_app(db_session: Session, in_memory_storage) -> Generator[FastAPI, None, None]:
    load_sample_data(db_session)
    app = FastAPI()
    register_error_handlers(app)
    for router in (
        security_router,
        users_router,
        volunteers_router,
        functions_router,
        beneficiaries_router,
        groups_router,
        attachments_router,
        bug_reports_router,
        departments_router,
        recruitment_router,
        calendar_router,
        tasks_router,
    ):
        app.include_router(
            router, prefix="" if router is security_router else "/api/v1"
        )
    app.dependency_overrides[get_db] = lambda: db_session
    app.dependency_overrides[get_attachment_storage] = lambda: in_memory_storage
    yield app
    app.dependency_overrides.clear()


def _client_as(app: FastAPI, session: Session, email: str) -> TestClient:
    user = _user(session, email)
    app.dependency_overrides[get_current_user] = lambda: user
    return TestClient(app)


ADMIN_PAGES = (
    "/api/v1/volunteers",
    "/api/v1/functions",
    "/api/v1/beneficiaries",
    "/api/v1/groups",
    "/api/v1/assignments",
    "/api/v1/departments",
    "/api/v1/tasks",
    "/api/v1/calendar/events",
    "/api/v1/bug-reports",
    "/api/v1/recruitment/submissions",
    "/api/v1/beneficiary-recruitment/submissions",
    "/api/v1/users",
    "/api/v1/attachments/bo-cards",
)


def test_every_application_page_has_data_for_the_admin(
    demo_app: FastAPI, db_session: Session
) -> None:
    client = _client_as(demo_app, db_session, ADMIN_EMAIL)

    for path in ADMIN_PAGES:
        response = client.get(path)
        assert response.status_code == 200, (path, response.text)
        body = response.json()
        items = body["items"] if isinstance(body, dict) else body
        if path.endswith("/bo-cards"):
            assert items == []  # files are opt-in; see the BO-card test below
        else:
            assert items, f"{path} is empty after loading the demo data"

    volunteers = client.get("/api/v1/volunteers").json()
    by_name = {v["full_name"]: v for v in volunteers}
    jan = by_name["Jan Wolontariusz"]
    assert {"Kierowca", "Przewodnik"} <= set(jan["functions"])
    assert jan["led_group"] == "Grupa A"
    assert by_name["Ewa Wspierająca"]["functions"] == []
    assert any("Lider Podopiecznego" in v["functions"] for v in volunteers)

    beneficiaries = client.get("/api/v1/beneficiaries").json()
    assert all(b["group_color"] for b in beneficiaries if b["group"])
    assert {b["status"] for b in beneficiaries} == {
        "OBECNY",
        "ZMARŁY",
        "BYŁY",
        "DPS_ZOL",
    }

    tasks = client.get("/api/v1/tasks").json()
    assert {t["status"] for t in tasks} == {s.value for s in TaskStatus}

    departments = client.get("/api/v1/departments").json()
    assert any("tasks" in d["tools"] for d in departments)
    assert any("inventory" in d["tools"] for d in departments)


def test_info_history_is_visible_for_seeded_changes(
    demo_app: FastAPI, db_session: Session
) -> None:
    client = _client_as(demo_app, db_session, ADMIN_EMAIL)
    entry = db_session.scalars(
        select(InfoHistoryEntry).where(InfoHistoryEntry.field == "volunteer_info")
    ).first()
    assert entry is not None
    shown = client.get(
        "/api/v1/assignments/info-history",
        params={"beneficiary": entry.beneficiary_id, "volunteer": entry.volunteer_id},
    )
    assert shown.status_code == 200
    assert [item["previous_value"] for item in shown.json()]


def test_coordinator_account_has_a_matching_volunteer_profile(
    demo_app: FastAPI, db_session: Session
) -> None:
    """The profile is linked by e-mail; the admin deliberately has none."""
    admin = _client_as(demo_app, db_session, ADMIN_EMAIL)
    emails = {v["email"] for v in admin.get("/api/v1/volunteers").json()}
    assert COORDINATOR_EMAIL in emails
    assert ADMIN_EMAIL not in emails

    coordinator = _client_as(demo_app, db_session, COORDINATOR_EMAIL)
    assert coordinator.get("/api/v1/calendar/events").status_code == 200
    assert coordinator.get("/api/v1/tasks").status_code == 200


def test_view_only_account_can_read_but_not_manage(
    demo_app: FastAPI, db_session: Session
) -> None:
    viewer = _client_as(demo_app, db_session, VIEWER_EMAIL)

    assert viewer.get("/api/v1/volunteers").status_code == 200
    assert viewer.get("/api/v1/beneficiaries").status_code == 200
    assert viewer.get("/api/v1/tasks").status_code == 200
    assert viewer.get("/api/v1/users").status_code == 403
    assert viewer.get("/api/v1/recruitment/submissions").status_code == 403
    created = viewer.post(
        "/api/v1/volunteers",
        json={"full_name": "Nowy Ktoś", "email": "nowy@example.com"},
    )
    assert created.status_code == 403


def test_demo_calendar_events_are_filtered_by_visibility(
    demo_app: FastAPI, db_session: Session
) -> None:
    admin = _client_as(demo_app, db_session, ADMIN_EMAIL)
    titles = {e["title"] for e in admin.get("/api/v1/calendar/events").json()}
    assert "Zebranie zarządu" in titles  # admin-only
    assert "Warsztaty kulinarne (szkic)" in titles  # draft
    published = admin.get(
        "/api/v1/calendar/events", params={"status": "published"}
    ).json()
    assert published and all(e["status"] == "published" for e in published)


# --------------------------------------------------------------------------
# Optional BO-card files
# --------------------------------------------------------------------------


def test_bo_cards_are_opt_in_and_listed_by_the_api(
    demo_app: FastAPI, db_session: Session, in_memory_storage
) -> None:
    added = load_bo_cards(db_session, in_memory_storage)

    assert added > 0
    assert _count(db_session, Attachment) == added
    assert len(in_memory_storage.objects) == added
    assert all(c.startswith(b"%PDF-") for c in in_memory_storage.objects.values())
    assert load_bo_cards(db_session, in_memory_storage) == 0  # idempotent

    client = _client_as(demo_app, db_session, ADMIN_EMAIL)
    listing = client.get("/api/v1/attachments/bo-cards", params={"limit": 100}).json()
    assert listing["total"] == added
    item = listing["items"][0]
    assert item["group_name"] and item["beneficiary_name"] and item["volunteer_name"]
    # Some enrolled beneficiaries lack the newest card, so gaps are demonstrated.
    enrolled = _count_enrolled_with_group(db_session)
    assert added < enrolled * 3

    download = client.get(f"/api/v1/attachments/{item['id']}/content")
    assert download.status_code == 200
    assert download.content.startswith(b"%PDF-")


def _count_enrolled_with_group(session: Session) -> int:
    return (
        session.scalar(
            select(func.count())
            .select_from(Beneficiary)
            .where(Beneficiary.bo_enrolled.is_(True), Beneficiary.group_id.is_not(None))
        )
        or 0
    )
