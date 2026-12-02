"""Group and assignment services for PI domain."""

from app.core.audit import AuditEntry, AuditPort, EntityType, calculate_delta
from app.core.errors import ConflictError, NotFoundError
from app.modules.core_data.models import User
from app.modules.pi.audit_state import (
    assignment_audit_state,
    beneficiary_audit_state,
    group_audit_state,
)
from app.modules.pi.models.group import BeneficiaryAssignment, Group
from app.modules.pi.models.history import (
    INFO_FIELD_CURRENT_INFO,
    INFO_FIELD_VOLUNTEER_INFO,
    InfoHistoryEntry,
)
from app.modules.pi.repositories.groups import (
    BeneficiaryAssignmentRepository,
    GroupRepository,
)
from app.modules.pi.repositories.history import InfoHistoryRepository
from app.modules.pi.services.info_history import record_previous_value

CURRENT_INFO_AUDIT_KEY = "current_info"
CURRENT_INFO_LABEL_PREFIX = "informacje o podopiecznym ("


def _assignments_state(
    detail: dict, current_info_ids: set[int] | None = None
) -> dict:
    """Flatten group assignments into per-beneficiary audit keys.

    One key per beneficiary (volunteer list) and one per beneficiary/volunteer
    pair (volunteer info), so the audit delta only surfaces what changed.
    ``current_info_ids`` limits which beneficiaries get a current-info key
    (None = all); empty values are never tracked.
    """
    state: dict = {}
    for item in detail.get("beneficiaries", []):
        volunteers = item.get("volunteers", [])
        state[f"wolontariusze ({item['full_name']})"] = [
            vol["full_name"] + (" — główny" if vol["is_main"] else "")
            for vol in volunteers
        ]
        if item.get("current_info") and (
            current_info_ids is None or item["id"] in current_info_ids
        ):
            # The id keeps the key unique when beneficiaries share a name.
            label = f"{item['full_name']} #{item['id']})"
            state[f"{CURRENT_INFO_LABEL_PREFIX}{label}"] = item["current_info"]
        for vol in volunteers:
            # Only track non-empty info; otherwise adding/removing a volunteer
            # produces noise entries like "informacje (...): — → —".
            if vol["volunteer_info"]:
                key = f"informacje ({item['full_name']} / {vol['full_name']})"
                state[key] = vol["volunteer_info"]
    return state


def mask_detail(detail: dict, can_view_beneficiaries: bool) -> dict:
    """Return a copy of a group detail safe for the caller's permissions."""
    if can_view_beneficiaries:
        return detail
    return {
        **detail,
        "beneficiaries": [
            {**item, "current_info": None} for item in detail.get("beneficiaries", [])
        ],
    }


def visible_group_audit_changes(events: list, can_view_beneficiaries: bool) -> list[dict]:
    """Per event, a copy of its changes limited to what the caller may see."""
    return [
        filter_group_audit_changes(dict(event.changes), can_view_beneficiaries)
        for event in events
    ]


def filter_group_audit_changes(changes: dict, can_view_beneficiaries: bool) -> dict:
    """Drop beneficiary current-info keys from audit changes without VIEW."""
    if can_view_beneficiaries:
        return changes
    return {
        key: value
        for key, value in changes.items()
        if key != CURRENT_INFO_AUDIT_KEY
        and not key.startswith(CURRENT_INFO_LABEL_PREFIX)
    }


class GroupService:
    """Service for group operations."""

    def __init__(
        self,
        repo: GroupRepository,
        audit: AuditPort,
        history: InfoHistoryRepository,
    ):
        self.repo = repo
        self.audit = audit
        self.history = history

    def _record(
        self,
        action: str,
        group_id: int,
        actor: User,
        old_state: dict,
        new_state: dict,
    ) -> None:
        self.audit.record(
            AuditEntry(
                entity_type=EntityType.PI_GROUP.value,
                entity_id=str(group_id),
                action=action,
                actor_id=str(actor.id),
                actor_display_name=actor.email,
                changes=calculate_delta(old_state, new_state),
            )
        )

    def _capture_beneficiaries(self, beneficiary_ids: set[int]) -> dict[int, dict]:
        beneficiaries = self.repo.get_beneficiaries(beneficiary_ids)
        return {
            beneficiary_id: beneficiary_audit_state(beneficiary)
            for beneficiary_id, beneficiary in beneficiaries.items()
        }

    def _record_beneficiary_changes(
        self,
        before: dict[int, dict],
        group_id: int,
        actor: User,
    ) -> None:
        beneficiaries = self.repo.get_beneficiaries(set(before))
        for beneficiary_id, old_state in before.items():
            beneficiary = beneficiaries.get(beneficiary_id)
            if not beneficiary:
                continue
            new_state = beneficiary_audit_state(beneficiary)
            changes = calculate_delta(old_state, new_state)
            if not changes:
                continue
            self.audit.record(
                AuditEntry(
                    entity_type=EntityType.PI_BENEFICIARY.value,
                    entity_id=str(beneficiary_id),
                    action="GROUP_ASSIGNMENT_UPDATE",
                    actor_id=str(actor.id),
                    actor_display_name=actor.email,
                    changes=changes,
                    context_type=EntityType.PI_GROUP.value,
                    context_id=str(group_id),
                )
            )

    @staticmethod
    def _strip_current_info(assignments: list[dict]) -> list[dict]:
        return [{**row, "current_info": None} for row in assignments]

    def _record_info_history(
        self,
        actor: User,
        old_current: dict[int, str],
        old_volunteer: dict[tuple[int, int], str],
        detail: dict,
        can_manage_beneficiaries: bool,
    ) -> None:
        """Add history entries for changed info fields (same transaction)."""
        for item in detail.get("beneficiaries", []):
            beneficiary_id = item["id"]
            if can_manage_beneficiaries and beneficiary_id in old_current:
                record_previous_value(
                    self.history,
                    field=INFO_FIELD_CURRENT_INFO,
                    beneficiary_id=beneficiary_id,
                    volunteer_id=None,
                    previous_value=old_current[beneficiary_id],
                    new_value=item["current_info"] or "",
                    actor=actor,
                )
            for vol in item.get("volunteers", []):
                pair = (beneficiary_id, vol["id"])
                if pair not in old_volunteer:
                    continue
                record_previous_value(
                    self.history,
                    field=INFO_FIELD_VOLUNTEER_INFO,
                    beneficiary_id=beneficiary_id,
                    volunteer_id=vol["id"],
                    previous_value=old_volunteer[pair],
                    new_value=vol["volunteer_info"],
                    actor=actor,
                )

    @staticmethod
    def _current_info_ids(
        detail: dict, old_current: dict[int, str], old_ids: set[int]
    ) -> set[int]:
        """Beneficiaries whose current info belongs in the group audit state."""
        return {
            item["id"]
            for item in detail.get("beneficiaries", [])
            if item["id"] in old_ids
            or (item.get("current_info") or "") != old_current.get(item["id"], "")
        }

    def get_group_by_id(self, group_id: int) -> Group:
        """Get group by ID or raise NotFoundError."""
        group = self.repo.get_by_id(group_id)
        if not group:
            raise NotFoundError(f"Group with ID {group_id} not found")
        return group

    def get_group_detail(self, group_id: int) -> dict:
        """Get group detail with leader name, beneficiaries and volunteers."""
        group = self.get_group_by_id(group_id)

        return self.repo.detail(group)

    def list_groups(self, skip: int = 0, limit: int = 100, name: str | None = None):
        """List groups with pagination and filters."""
        groups = self.repo.list_all(skip=skip, limit=limit, name=name)
        count = self.repo.count(name=name)
        return groups, count

    def create_group(
        self, actor: User, *, can_manage_beneficiaries: bool, **kwargs
    ) -> dict:
        """Create new group with optional assignments (returns unmasked detail)."""
        try:
            assignments = kwargs.pop("assignments", [])
            if not can_manage_beneficiaries:
                assignments = self._strip_current_info(assignments)
            beneficiary_ids = {row["beneficiary"] for row in assignments}
            beneficiary_states = self._capture_beneficiaries(beneficiary_ids)
            old_current = {
                key: state["current_info"] for key, state in beneficiary_states.items()
            }
            old_volunteer = self.repo.volunteer_infos_for(beneficiary_ids)
            group = self.repo.create(**kwargs)
            self.repo.flush()
            self.repo.refresh(group)
            self._replace_group_assignments(group.id, assignments)
            self.repo.flush()
            detail = self.get_group_detail(group.id)
            self._record_beneficiary_changes(beneficiary_states, group.id, actor)
            new_state = group_audit_state(group)
            new_state.update(
                _assignments_state(
                    detail, self._current_info_ids(detail, old_current, set())
                )
            )
            self._record("CREATE", group.id, actor, {}, new_state)
            self._record_info_history(
                actor, old_current, old_volunteer, detail, can_manage_beneficiaries
            )
            self.repo.commit()
            return detail
        except Exception:
            self.repo.rollback()
            raise

    def update_group(
        self, group_id: int, actor: User, *, can_manage_beneficiaries: bool, **kwargs
    ) -> dict:
        """Update group with optional assignments (returns unmasked detail)."""
        try:
            assignments = kwargs.pop("assignments", None)
            if assignments is not None and not can_manage_beneficiaries:
                assignments = self._strip_current_info(assignments)
            group = self.get_group_by_id(group_id)
            old_detail = self.get_group_detail(group_id)
            old_state = group_audit_state(group)
            old_state.update(_assignments_state(old_detail))
            old_ids = {item["id"] for item in old_detail.get("beneficiaries", [])}
            affected_beneficiary_ids = set(old_ids)
            if assignments is not None:
                affected_beneficiary_ids.update(
                    row["beneficiary"] for row in assignments
                )
            beneficiary_states = self._capture_beneficiaries(affected_beneficiary_ids)
            old_current = {
                key: state["current_info"] for key, state in beneficiary_states.items()
            }
            old_volunteer = self.repo.volunteer_infos_for(
                {row["beneficiary"] for row in assignments or []}
            )
            updated_group = self.repo.update(group, **kwargs)
            self.repo.flush()
            self.repo.refresh(updated_group)

            if assignments is not None:
                self._replace_group_assignments(updated_group.id, assignments)

            self.repo.flush()
            detail = self.get_group_detail(updated_group.id)
            new_state = group_audit_state(updated_group)
            new_state.update(
                _assignments_state(
                    detail, self._current_info_ids(detail, old_current, old_ids)
                )
            )
            changes = calculate_delta(old_state, new_state)
            if not changes:
                # Genuine no-op: persist (nothing changed) without an audit entry.
                self.repo.commit(skip_audit=True)
                return detail
            self._record("UPDATE", group.id, actor, old_state, new_state)
            self._record_beneficiary_changes(beneficiary_states, group.id, actor)
            if assignments is not None:
                self._record_info_history(
                    actor, old_current, old_volunteer, detail, can_manage_beneficiaries
                )
            self.repo.commit()
            return detail
        except Exception:
            self.repo.rollback()
            raise

    def delete_group(self, group_id: int, actor: User) -> None:
        """Delete group."""
        try:
            group = self.get_group_by_id(group_id)
            old_detail = self.get_group_detail(group_id)
            old_state = group_audit_state(group)
            old_state.update(_assignments_state(old_detail))
            beneficiary_states = self._capture_beneficiaries(
                {item["id"] for item in old_detail.get("beneficiaries", [])}
            )
            self.repo.delete(group)
            self.repo.flush()
            self._record("DELETE", group.id, actor, old_state, {})
            self._record_beneficiary_changes(beneficiary_states, group.id, actor)
            self.repo.commit()
        except Exception:
            self.repo.rollback()
            raise

    def _replace_group_assignments(
        self, group_id: int, assignments: list[dict]
    ) -> None:
        """
        Replace full group assignments:
        - assign beneficiaries to the given group
        - remove beneficiaries removed from the group
        - replace beneficiary-volunteer assignments for affected beneficiaries
        """
        group = self.get_group_by_id(group_id)
        try:
            self.repo.replace_assignments(group, assignments)
        except LookupError as error:
            entity, entity_id = str(error).split(":", 1)
            raise NotFoundError(
                f"{entity.title()} with ID {entity_id} not found"
            ) from error


class BeneficiaryAssignmentService:
    """Service for beneficiary assignment operations."""

    def __init__(
        self,
        repo: BeneficiaryAssignmentRepository,
        audit: AuditPort,
        history: InfoHistoryRepository,
    ):
        self.repo = repo
        self.audit = audit
        self.history = history

    def list_info_history(
        self,
        beneficiary_id: int,
        volunteer_id: int,
        limit: int = 100,
        offset: int = 0,
    ) -> list[InfoHistoryEntry]:
        """List previous volunteer_info values of a pair, newest first."""
        if self.repo.get_beneficiary(beneficiary_id) is None:
            raise NotFoundError(f"Beneficiary with ID {beneficiary_id} not found")
        if self.repo.get_volunteer(volunteer_id) is None:
            raise NotFoundError(f"Volunteer with ID {volunteer_id} not found")
        return self.history.list_for_assignment(
            beneficiary_id, volunteer_id, limit, offset
        )

    def _record(
        self,
        action: str,
        assignment: BeneficiaryAssignment,
        actor: User,
        old_state: dict,
        new_state: dict,
    ) -> None:
        group_id = self.repo.group_id_for_beneficiary(assignment.beneficiary_id)
        self.audit.record(
            AuditEntry(
                entity_type=EntityType.PI_BENEFICIARY_ASSIGNMENT.value,
                entity_id=str(assignment.id),
                action=action,
                actor_id=str(actor.id),
                actor_display_name=actor.email,
                changes=calculate_delta(old_state, new_state),
                context_type=(EntityType.PI_GROUP.value if group_id else None),
                context_id=str(group_id) if group_id else None,
            )
        )

    def get_assignment_by_id(self, assignment_id: int) -> BeneficiaryAssignment:
        """Get assignment by ID or raise NotFoundError."""
        assignment = self.repo.get_by_id(assignment_id)
        if not assignment:
            raise NotFoundError(f"Assignment with ID {assignment_id} not found")
        return assignment

    def list_assignments(self, skip: int = 0, limit: int = 100):
        """List assignments with pagination."""
        return self.repo.list_all(skip=skip, limit=limit)

    def create_assignment(
        self, beneficiary_id: int, volunteer_id: int, actor: User, **kwargs
    ) -> BeneficiaryAssignment:
        """Create new assignment."""
        try:
            existing = self.repo.get_by_beneficiary_volunteer(
                beneficiary_id, volunteer_id
            )
            if existing:
                raise ConflictError(
                    "Assignment for beneficiary "
                    f"{beneficiary_id} and volunteer {volunteer_id} already exists"
                )

            assignment = self.repo.create(
                beneficiary_id=beneficiary_id,
                volunteer_id=volunteer_id,
                **kwargs,
            )
            self.repo.flush()
            self.repo.refresh(assignment)
            self._record(
                "ASSIGNMENT_CREATE",
                assignment,
                actor,
                {},
                assignment_audit_state(assignment),
            )
            self.repo.commit()
            return assignment
        except Exception:
            self.repo.rollback()
            raise

    def update_assignment(
        self, assignment_id: int, actor: User, **kwargs
    ) -> BeneficiaryAssignment:
        """Update assignment."""
        try:
            assignment = self.get_assignment_by_id(assignment_id)
            old_state = assignment_audit_state(assignment)
            old_info = assignment.volunteer_info
            assignment = self.repo.update(assignment, **kwargs)
            self.repo.flush()
            self.repo.refresh(assignment)
            new_state = assignment_audit_state(assignment)
            changes = calculate_delta(old_state, new_state)
            if not changes:
                self.repo.commit(skip_audit=True)
                return assignment
            self._record("ASSIGNMENT_UPDATE", assignment, actor, old_state, new_state)
            record_previous_value(
                self.history,
                field=INFO_FIELD_VOLUNTEER_INFO,
                beneficiary_id=assignment.beneficiary_id,
                volunteer_id=assignment.volunteer_id,
                previous_value=old_info,
                new_value=assignment.volunteer_info,
                actor=actor,
            )
            self.repo.commit()
            return assignment
        except Exception:
            self.repo.rollback()
            raise

    def delete_assignment(self, assignment_id: int, actor: User) -> None:
        """Delete assignment."""
        try:
            assignment = self.get_assignment_by_id(assignment_id)
            old_state = assignment_audit_state(assignment)
            self._record("ASSIGNMENT_DELETE", assignment, actor, old_state, {})
            self.repo.delete(assignment)
            self.repo.commit()
        except Exception:
            self.repo.rollback()
            raise
