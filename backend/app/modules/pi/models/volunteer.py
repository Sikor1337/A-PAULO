"""Volunteer model for PI domain."""

from datetime import datetime

from sqlalchemy import DateTime, String, func, text
from sqlalchemy.orm import Mapped, mapped_column, validates

from app.infrastructure.sql.base import Base
from app.modules.pi.models.enums import VolunteerReadiness, VolunteerStatus


class Volunteer(Base):
    """Volunteer model."""

    __tablename__ = "volunteers"
    __allow_unmapped__ = True

    function_ids: list[int]
    manual_functions: list[str]
    derived_functions: list[str]
    functions: list[str]
    led_group: str | None
    assigned_groups: str
    main_for_beneficiaries: list[str]
    assigned_beneficiaries: list[str]

    id: Mapped[int] = mapped_column(primary_key=True)
    full_name: Mapped[str] = mapped_column(String(200), index=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    # 30, not 20: recruitment onboarding copies longer candidate phone
    # numbers here; user-facing forms and CSV import cap at PHONE_MAX_LENGTH.
    phone: Mapped[str | None] = mapped_column(String(30), nullable=True)
    social_link: Mapped[str | None] = mapped_column(String(500), nullable=True)
    status: Mapped[str] = mapped_column(
        String(50), default=VolunteerStatus.NOWY.value
    )
    readiness: Mapped[str] = mapped_column(
        String(20),
        default=VolunteerReadiness.BRAK.value,
        server_default=text("'BRAK'"),
    )
    join_date: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    notes: Mapped[str] = mapped_column(default="")
    # Storage key of the optional profile photo (never exposed in the API) and
    # the time of its last change, used by clients as a cache-busting version.
    photo_key: Mapped[str | None] = mapped_column(String(128), nullable=True)
    photo_updated_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    @property
    def has_photo(self) -> bool:
        """Whether a profile photo is stored for this volunteer."""
        return self.photo_key is not None

    @validates("status")
    def _validate_status(self, key: str, value: str) -> str:
        """Enforce the status enum at the ORM layer, not only in schemas."""
        return VolunteerStatus(value).value

    @validates("readiness")
    def _validate_readiness(self, key: str, value: str) -> str:
        """Enforce the readiness enum at the ORM layer, not only in schemas."""
        return VolunteerReadiness(value).value

    def __repr__(self) -> str:
        return f"<Volunteer {self.full_name}>"
