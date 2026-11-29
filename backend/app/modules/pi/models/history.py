"""Versioned history of free-text information fields."""

from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.infrastructure.sql.base import Base

INFO_FIELD_CURRENT_INFO = "current_info"
INFO_FIELD_VOLUNTEER_INFO = "volunteer_info"


class InfoHistoryEntry(Base):
    """Previous value of a beneficiary or assignment information field.

    Append-only at the application level. Assignment history is keyed by the
    (beneficiary_id, volunteer_id) pair because assignment ids are recreated
    whenever a group is saved.
    """

    __tablename__ = "pi_info_history_entries"

    id: Mapped[int] = mapped_column(primary_key=True)
    field: Mapped[str] = mapped_column(String(30))
    beneficiary_id: Mapped[int] = mapped_column(
        ForeignKey("beneficiaries.id", ondelete="CASCADE"), index=True
    )
    volunteer_id: Mapped[int | None] = mapped_column(
        ForeignKey("volunteers.id", ondelete="CASCADE"), nullable=True
    )
    previous_value: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    author_id: Mapped[str | None] = mapped_column(String(50), nullable=True)
    author_display_name: Mapped[str | None] = mapped_column(
        String(255), nullable=True
    )

    def __repr__(self) -> str:
        return f"<InfoHistoryEntry {self.field} beneficiary={self.beneficiary_id}>"
