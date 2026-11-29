"""Repository for versioned information history entries."""

from sqlalchemy.orm import Session

from app.infrastructure.sql.repository import SQLRepository
from app.modules.pi.models.history import (
    INFO_FIELD_CURRENT_INFO,
    INFO_FIELD_VOLUNTEER_INFO,
    InfoHistoryEntry,
)


class InfoHistoryRepository(SQLRepository):
    """Data access for InfoHistoryEntry; never commits."""

    def __init__(self, session: Session):
        self.session = session

    def add(self, entry: InfoHistoryEntry) -> None:
        self.session.add(entry)

    def list_for_beneficiary(
        self, beneficiary_id: int, limit: int, offset: int
    ) -> list[InfoHistoryEntry]:
        return (
            self.session.query(InfoHistoryEntry)
            .filter(
                InfoHistoryEntry.field == INFO_FIELD_CURRENT_INFO,
                InfoHistoryEntry.beneficiary_id == beneficiary_id,
            )
            .order_by(InfoHistoryEntry.created_at.desc(), InfoHistoryEntry.id.desc())
            .offset(offset)
            .limit(limit)
            .all()
        )

    def list_for_assignment(
        self, beneficiary_id: int, volunteer_id: int, limit: int, offset: int
    ) -> list[InfoHistoryEntry]:
        return (
            self.session.query(InfoHistoryEntry)
            .filter(
                InfoHistoryEntry.field == INFO_FIELD_VOLUNTEER_INFO,
                InfoHistoryEntry.beneficiary_id == beneficiary_id,
                InfoHistoryEntry.volunteer_id == volunteer_id,
            )
            .order_by(InfoHistoryEntry.created_at.desc(), InfoHistoryEntry.id.desc())
            .offset(offset)
            .limit(limit)
            .all()
        )
