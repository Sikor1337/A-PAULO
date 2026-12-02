"""Beneficiary service for PI domain."""

from app.core.audit import AuditEntry, AuditPort, EntityType, calculate_delta
from app.core.errors import NotFoundError
from app.modules.core_data.models import User
from app.modules.pi.audit_state import beneficiary_audit_state
from app.modules.pi.models.beneficiary import Beneficiary
from app.modules.pi.models.enums import BeneficiaryStatus
from app.modules.pi.models.history import INFO_FIELD_CURRENT_INFO, InfoHistoryEntry
from app.modules.pi.repositories.beneficiaries import BeneficiaryRepository
from app.modules.pi.repositories.history import InfoHistoryRepository
from app.modules.pi.schemas.beneficiaries import (
    BeneficiaryCreateRequest,
    BeneficiaryPageQuery,
    BeneficiaryUpdateRequest,
)
from app.modules.pi.services.info_history import record_previous_value

_STATUS_LABELS = {
    BeneficiaryStatus.OBECNY: "Obecny",
    BeneficiaryStatus.ZMARLY: "Zmarły",
    BeneficiaryStatus.BYLY: "Były",
    BeneficiaryStatus.DPS_ZOL: "DPS/ZOL",
}


def _matching_statuses(term: str | None) -> set[str]:
    """Status values whose raw value or label contains the search term."""
    if not term:
        return set()
    needle = term.casefold()
    return {
        status.value
        for status, label in _STATUS_LABELS.items()
        if needle in status.value.casefold() or needle in label.casefold()
    }


class BeneficiaryService:
    """Service for beneficiary operations."""

    def __init__(
        self,
        repo: BeneficiaryRepository,
        audit: AuditPort,
        history: InfoHistoryRepository,
    ):
        self.repo = repo
        self.audit = audit
        self.history = history

    def _record(
        self,
        action: str,
        beneficiary_id: int,
        actor: User,
        old_state: dict,
        new_state: dict,
    ) -> None:
        self.audit.record(
            AuditEntry(
                entity_type=EntityType.PI_BENEFICIARY.value,
                entity_id=str(beneficiary_id),
                action=action,
                actor_id=str(actor.id),
                actor_display_name=actor.email,
                changes=calculate_delta(old_state, new_state),
            )
        )

    def _enrich_beneficiary(self, beneficiary: Beneficiary) -> Beneficiary:
        """Enrich beneficiary with group_name and group_color computed fields."""
        if beneficiary.group_id:
            name, color = self.repo.group_label(beneficiary.group_id)
            beneficiary.group_name = name
            beneficiary.group_color = color
        else:
            beneficiary.group_name = None
            beneficiary.group_color = None
        return beneficiary

    def _enrich_many(self, beneficiaries: list[Beneficiary]) -> list[Beneficiary]:
        """Enrich beneficiaries with group labels using a single group query."""
        labels = self.repo.group_labels(
            {b.group_id for b in beneficiaries if b.group_id}
        )
        for beneficiary in beneficiaries:
            name, color = labels.get(beneficiary.group_id, (None, None))
            beneficiary.group_name = name
            beneficiary.group_color = color
        return beneficiaries

    def _ensure_group_exists(self, group_id: int | None) -> None:
        if group_id is not None and not self.repo.group_exists(group_id):
            raise NotFoundError(f"Group with ID {group_id} not found")

    def list_info_history(
        self, beneficiary_id: int, limit: int = 100, offset: int = 0
    ) -> list[InfoHistoryEntry]:
        """List previous current_info values, newest first."""
        self.get_beneficiary_by_id(beneficiary_id)
        return self.history.list_for_beneficiary(beneficiary_id, limit, offset)

    def list_beneficiaries_page(
        self, query: BeneficiaryPageQuery
    ) -> tuple[list[Beneficiary], int]:
        """Return one page of beneficiaries and the total number of matches."""
        search = query.search.strip() if query.search else None
        filters = {
            "search": search or None,
            "status_matches": _matching_statuses(search),
            "group": query.group,
            "bo_enrolled": query.bo_enrolled,
            "status": query.status.value if query.status else None,
            "exclude_status": (
                query.exclude_status.value if query.exclude_status else None
            ),
        }
        items = self.repo.list_page(
            skip=query.skip,
            limit=query.limit,
            sort_by=query.sort_by,
            sort_dir=query.sort_dir,
            **filters,
        )
        total = self.repo.count_page(**filters)
        return self._enrich_many(items), total

    def get_beneficiary_by_id(self, beneficiary_id: int) -> Beneficiary:
        """Get beneficiary by ID or raise NotFoundError."""
        beneficiary = self.repo.get_by_id(beneficiary_id)
        if not beneficiary:
            raise NotFoundError(f"Beneficiary with ID {beneficiary_id} not found")
        return self._enrich_beneficiary(beneficiary)

    def list_beneficiaries(
        self,
        skip: int = 0,
        limit: int = 100,
        full_name: str | None = None,
        status: str | None = None,
        bo_enrolled: bool | None = None,
    ):
        """List beneficiaries with pagination and filters."""
        beneficiaries = self.repo.list_all(
            skip=skip,
            limit=limit,
            full_name=full_name,
            status=status,
            bo_enrolled=bo_enrolled,
        )
        count = self.repo.count(
            full_name=full_name, status=status, bo_enrolled=bo_enrolled
        )

        beneficiaries = self._enrich_many(list(beneficiaries))
        return beneficiaries, count

    def prepare_beneficiary(
        self, actor: User, request: BeneficiaryCreateRequest
    ) -> Beneficiary:
        """Create and audit a beneficiary without committing the transaction."""
        self._ensure_group_exists(request.group_id)
        beneficiary = self.repo.create(request)
        self.repo.flush()
        self.repo.refresh(beneficiary)
        self._record(
            "CREATE",
            beneficiary.id,
            actor,
            {},
            beneficiary_audit_state(beneficiary),
        )
        return self._enrich_beneficiary(beneficiary)

    def create_beneficiary(
        self, actor: User, request: BeneficiaryCreateRequest
    ) -> Beneficiary:
        """Create new beneficiary."""
        try:
            beneficiary = self.prepare_beneficiary(actor, request)
            self.repo.commit()
            return beneficiary
        except Exception:
            self.repo.rollback()
            raise

    def update_beneficiary(
        self,
        beneficiary_id: int,
        actor: User,
        request: BeneficiaryUpdateRequest,
    ) -> Beneficiary:
        """Update beneficiary."""
        try:
            beneficiary = self.get_beneficiary_by_id(beneficiary_id)
            if "group_id" in request.model_fields_set:
                self._ensure_group_exists(request.group_id)
            old_state = beneficiary_audit_state(beneficiary)
            old_current_info = beneficiary.current_info
            beneficiary = self.repo.update(beneficiary, request)
            self.repo.flush()
            self.repo.refresh(beneficiary)
            new_state = beneficiary_audit_state(beneficiary)
            changes = calculate_delta(old_state, new_state)
            if not changes:
                # Genuine no-op: persist (nothing changed) without an audit entry.
                self.repo.commit(skip_audit=True)
                return self._enrich_beneficiary(beneficiary)
            self._record("UPDATE", beneficiary.id, actor, old_state, new_state)
            record_previous_value(
                self.history,
                field=INFO_FIELD_CURRENT_INFO,
                beneficiary_id=beneficiary.id,
                volunteer_id=None,
                previous_value=old_current_info,
                new_value=beneficiary.current_info,
                actor=actor,
            )
            self.repo.commit()
            return self._enrich_beneficiary(beneficiary)
        except Exception:
            self.repo.rollback()
            raise

    def delete_beneficiary(self, beneficiary_id: int, actor: User) -> None:
        """Delete beneficiary."""
        try:
            beneficiary = self.get_beneficiary_by_id(beneficiary_id)
            old_state = beneficiary_audit_state(beneficiary)
            self.repo.delete(beneficiary)
            self._record("DELETE", beneficiary.id, actor, old_state, {})
            self.repo.commit()
        except Exception:
            self.repo.rollback()
            raise
