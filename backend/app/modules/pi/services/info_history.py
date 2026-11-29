"""Shared helper that records previous values of information fields."""

from app.modules.core_data.models import User
from app.modules.pi.models.history import InfoHistoryEntry
from app.modules.pi.repositories.history import InfoHistoryRepository


def record_previous_value(
    history: InfoHistoryRepository,
    *,
    field: str,
    beneficiary_id: int,
    volunteer_id: int | None,
    previous_value: str,
    new_value: str,
    actor: User,
) -> bool:
    """Add a history entry when the value changed and had content before.

    Only adds to the session; the caller commits together with the audit entry.
    """
    if not previous_value or previous_value == new_value:
        return False
    history.add(
        InfoHistoryEntry(
            field=field,
            beneficiary_id=beneficiary_id,
            volunteer_id=volunteer_id,
            previous_value=previous_value,
            author_id=str(actor.id),
            author_display_name=actor.email,
        )
    )
    return True
