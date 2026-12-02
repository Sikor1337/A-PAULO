from datetime import datetime

from app.modules.pi.audit_state import (
    assignment_audit_state,
    beneficiary_audit_state,
    group_audit_state,
    volunteer_audit_state,
)
from app.modules.pi.models.beneficiary import Beneficiary
from app.modules.pi.models.group import BeneficiaryAssignment, Group
from app.modules.pi.models.volunteer import Volunteer


def test_audit_state_contains_new_fields() -> None:
    beneficiary = Beneficiary(
        full_name="Jan", address="ul. A", current_info="info", bo_enrolled=False
    )
    volunteer = Volunteer(
        full_name="Anna",
        email="a@example.com",
        join_date=datetime(2026, 1, 1),
        readiness="GOTOWY",
    )
    group = Group(name="G", color="#1d4ed8")
    assignment = BeneficiaryAssignment(
        beneficiary_id=1, volunteer_id=2, is_main=True, volunteer_info="vi"
    )

    assert beneficiary_audit_state(beneficiary)["current_info"] == "info"
    assert "history" not in beneficiary_audit_state(beneficiary)
    assert volunteer_audit_state(volunteer)["readiness"] == "GOTOWY"
    assert group_audit_state(group)["color"] == "#1d4ed8"
    assert assignment_audit_state(assignment)["volunteer_info"] == "vi"


def test_volunteer_audit_state_excludes_photo_fields() -> None:
    volunteer = Volunteer(
        full_name="Anna",
        email="a@example.com",
        photo_key="volunteer_photos/" + "a" * 32 + ".png",
    )

    state = volunteer_audit_state(volunteer)

    assert not any("photo" in key for key in state)
