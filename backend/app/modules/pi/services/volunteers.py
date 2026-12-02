"""Volunteer service for PI domain."""

import hashlib
import logging
from datetime import UTC, datetime
from pathlib import Path, PurePosixPath

from app.core.audit import AuditEntry, AuditPort, EntityType, calculate_delta
from app.core.constants import (
    VOLUNTEER_PHOTO_ALLOWED_CONTENT_TYPES,
    VOLUNTEER_PHOTO_CONTENT_TYPES_BY_EXTENSION,
    VOLUNTEER_PHOTO_CONTEXT,
    VOLUNTEER_PHOTO_EMPTY_MESSAGE,
    VOLUNTEER_PHOTO_FALLBACK_CONTENT_TYPE,
    VOLUNTEER_PHOTO_MAX_BYTES,
    VOLUNTEER_PHOTO_SUPPORTED_FILES_MESSAGE,
    VOLUNTEER_PHOTO_TOO_LARGE_MESSAGE,
)
from app.core.errors import (
    ConflictError,
    NotFoundError,
    PermissionError,
    ValidationException,
)
from app.core.filetypes import content_matches_extension
from app.infrastructure.storage.attachments import AttachmentStorage, StorageStream
from app.modules.core_data.models import User
from app.modules.pi.audit_state import volunteer_audit_state
from app.modules.pi.models.enums import VolunteerStatus
from app.modules.pi.models.volunteer import Volunteer
from app.modules.pi.repositories.volunteers import VolunteerRepository
from app.modules.pi.schemas.volunteers import (
    VolunteerCreateRequest,
    VolunteerSelfCreateRequest,
    VolunteerUpdateRequest,
)

SELF_PROFILE_USER_STATUSES = frozenset({"regular", "admin"})

logger = logging.getLogger(__name__)


class VolunteerService:
    """Service for volunteer operations."""

    def __init__(
        self,
        repo: VolunteerRepository,
        audit: AuditPort,
        storage: AttachmentStorage,
    ):
        self.repo = repo
        self.audit = audit
        self.storage = storage

    def _record(
        self,
        action: str,
        volunteer_id: int,
        actor: User,
        old_state: dict,
        new_state: dict,
    ) -> None:
        self.audit.record(
            AuditEntry(
                entity_type=EntityType.PI_VOLUNTEER.value,
                entity_id=str(volunteer_id),
                action=action,
                actor_id=str(actor.id),
                actor_display_name=actor.email,
                changes=calculate_delta(old_state, new_state),
            )
        )

    def _enrich_volunteer(self, volunteer: Volunteer) -> Volunteer:
        """Enrich volunteer with computed fields from database."""
        return self.repo.enrich(volunteer)

    def _sync_functions(self, volunteer_id: int, function_ids: list[int]) -> None:
        """Replace manually assigned functions for a volunteer."""
        try:
            self.repo.replace_functions(volunteer_id, function_ids)
        except ValueError as error:
            raise NotFoundError("One or more functions were not found") from error

    def get_volunteer_by_id(self, volunteer_id: int) -> Volunteer:
        """Get volunteer by ID or raise NotFoundError."""
        volunteer = self.repo.get_by_id(volunteer_id)
        if not volunteer:
            raise NotFoundError(f"Volunteer with ID {volunteer_id} not found")
        return self._enrich_volunteer(volunteer)

    def list_volunteers(
        self,
        skip: int = 0,
        limit: int = 100,
        full_name: str | None = None,
        email: str | None = None,
        status: str | None = None,
    ):
        """List volunteers with pagination and filters."""
        volunteers = self.repo.list_all(
            skip=skip, limit=limit, full_name=full_name, email=email, status=status
        )
        count = self.repo.count(full_name=full_name, email=email, status=status)

        # Enrich each volunteer with computed fields
        volunteers = self.repo.enrich_many(list(volunteers))
        return volunteers, count

    def create_volunteer(
        self, actor: User, request: VolunteerCreateRequest
    ) -> Volunteer:
        """Create new volunteer."""
        try:
            email = str(request.email)
            if self.repo.exists(email):
                raise ConflictError(f"Volunteer with email '{email}' already exists")

            volunteer = self.repo.create(request)
            self.repo.flush()
            self._sync_functions(volunteer.id, request.function_ids)
            self.repo.refresh(volunteer)
            volunteer = self._enrich_volunteer(volunteer)
            self._record(
                "CREATE", volunteer.id, actor, {}, volunteer_audit_state(volunteer)
            )
            self.repo.commit()
            return volunteer
        except Exception:
            self.repo.rollback()
            raise

    def get_own_profile(self, user: User) -> Volunteer | None:
        """Return the volunteer matched to the account e-mail, if any."""
        volunteer = self.repo.get_by_email_ignore_case(user.email)
        return self._enrich_volunteer(volunteer) if volunteer else None

    def create_own_profile(
        self, user: User, request: VolunteerSelfCreateRequest
    ) -> Volunteer:
        """Create the volunteer profile for the signed-in account.

        Used by staff accounts that skipped the recruitment survey. Candidates
        in recruitment (`new_volunteer`) get their profile on acceptance instead.
        """
        try:
            if user.status not in SELF_PROFILE_USER_STATUSES:
                raise PermissionError(
                    "Profil wolontariusza zostanie utworzony po zakończeniu rekrutacji"
                )
            if self.repo.get_by_email_ignore_case(user.email):
                raise ConflictError("Twoje konto ma już profil wolontariusza")

            volunteer = Volunteer(
                full_name=request.full_name,
                email=user.email,
                phone=request.phone or None,
                social_link=request.social_link or None,
                status=VolunteerStatus.AKTYWNY.value,
                join_date=datetime.now(UTC),
                notes="",
            )
            self.repo.add(volunteer)
            self.repo.flush()
            self.repo.refresh(volunteer)
            volunteer = self._enrich_volunteer(volunteer)
            self._record(
                "CREATE", volunteer.id, user, {}, volunteer_audit_state(volunteer)
            )
            self.repo.commit()
            return volunteer
        except Exception:
            self.repo.rollback()
            raise

    def update_volunteer(
        self,
        volunteer_id: int,
        actor: User,
        request: VolunteerUpdateRequest,
    ) -> Volunteer:
        """Update volunteer."""
        try:
            volunteer = self.get_volunteer_by_id(volunteer_id)
            old_state = volunteer_audit_state(volunteer)

            email = str(request.email) if request.email is not None else None
            if (
                "email" in request.model_fields_set
                and email is not None
                and email != volunteer.email
                and self.repo.exists(email)
            ):
                raise ConflictError(f"Volunteer with email '{email}' already exists")

            volunteer = self.repo.update(volunteer, request)
            self.repo.flush()
            if "function_ids" in request.model_fields_set:
                self._sync_functions(volunteer.id, request.function_ids or [])
            self.repo.refresh(volunteer)
            volunteer = self._enrich_volunteer(volunteer)
            new_state = volunteer_audit_state(volunteer)
            changes = calculate_delta(old_state, new_state)
            if not changes:
                # Genuine no-op: persist (nothing changed) without an audit entry.
                self.repo.commit(skip_audit=True)
                return volunteer
            self._record("UPDATE", volunteer.id, actor, old_state, new_state)
            self.repo.commit()
            return volunteer
        except Exception:
            self.repo.rollback()
            raise

    def delete_volunteer(self, volunteer_id: int, actor: User) -> None:
        """Delete volunteer together with their profile photo object."""
        try:
            volunteer = self._get_locked_volunteer(volunteer_id)
            old_state = volunteer_audit_state(volunteer)
            photo_key = volunteer.photo_key
            self.repo.delete(volunteer)
            self._record("DELETE", volunteer.id, actor, old_state, {})
            self.repo.commit()
        except Exception:
            self.repo.rollback()
            raise
        # Only after a successful commit; a failure here must not undo the delete.
        self._remove_photo_object(photo_key)

    # ------------------------------------------------------------------
    # Profile photo. Photo changes are deliberately not audited (DEC-06):
    # they commit with skip_audit=True and stay out of volunteer_audit_state.
    # ------------------------------------------------------------------

    def set_photo(
        self,
        volunteer_id: int,
        filename: str,
        content_type: str,
        content: bytes,
    ) -> Volunteer:
        """Store a new profile photo, replacing the previous one."""
        extension = self._validate_photo(filename, content_type, content)
        stored_key: str | None = None
        old_key: str | None = None
        try:
            volunteer = self._get_locked_volunteer(volunteer_id)
            old_key = volunteer.photo_key
            stored = self.storage.save(
                content, f"photo{extension}", VOLUNTEER_PHOTO_CONTEXT
            )
            stored_key = stored.storage_key
            self.repo.set_photo(volunteer, stored_key, datetime.now(UTC))
            self.repo.flush()
            self.repo.refresh(volunteer)
            volunteer = self._enrich_volunteer(volunteer)
            self.repo.commit(skip_audit=True)
        except Exception:
            self.repo.rollback()
            if stored_key is not None:
                self._remove_photo_object(stored_key)
            raise
        if old_key and old_key != stored_key:
            self._remove_photo_object(old_key)
        return volunteer

    def delete_photo(self, volunteer_id: int) -> Volunteer:
        """Remove the profile photo; a no-op when the volunteer has none."""
        try:
            volunteer = self._get_locked_volunteer(volunteer_id)
            old_key = volunteer.photo_key
            if old_key is not None:
                self.repo.set_photo(volunteer, None, None)
                self.repo.flush()
                self.repo.refresh(volunteer)
                volunteer = self._enrich_volunteer(volunteer)
            self.repo.commit(skip_audit=True)
        except Exception:
            self.repo.rollback()
            raise
        self._remove_photo_object(old_key)
        return volunteer

    def photo_etag(self, volunteer_id: int) -> str:
        """Return a strong ETag for the current photo without opening storage."""
        volunteer = self.repo.get_by_id(volunteer_id)
        if not volunteer:
            raise NotFoundError(f"Volunteer with ID {volunteer_id} not found")
        if volunteer.photo_key is None or volunteer.photo_updated_at is None:
            raise NotFoundError(f"Volunteer with ID {volunteer_id} has no photo")
        version = f"{volunteer.id}:{volunteer.photo_updated_at.isoformat()}"
        return f'"{hashlib.sha256(version.encode()).hexdigest()[:32]}"'

    def open_photo(self, volunteer_id: int) -> tuple[str, StorageStream]:
        """Return the photo Content-Type and an open stream (caller closes it)."""
        volunteer = self.repo.get_by_id(volunteer_id)
        if not volunteer:
            raise NotFoundError(f"Volunteer with ID {volunteer_id} not found")
        if volunteer.photo_key is None:
            raise NotFoundError(f"Volunteer with ID {volunteer_id} has no photo")
        # Content-Type comes from the closed extension map, never from the client.
        content_type = VOLUNTEER_PHOTO_CONTENT_TYPES_BY_EXTENSION.get(
            PurePosixPath(volunteer.photo_key).suffix.lower(),
            VOLUNTEER_PHOTO_FALLBACK_CONTENT_TYPE,
        )
        return content_type, self.storage.open(volunteer.photo_key)

    def _get_locked_volunteer(self, volunteer_id: int) -> Volunteer:
        """Lock the volunteer row and enrich it (audit state needs function_ids)."""
        volunteer = self.repo.get_by_id_for_update(volunteer_id)
        if not volunteer:
            raise NotFoundError(f"Volunteer with ID {volunteer_id} not found")
        return self._enrich_volunteer(volunteer)

    def _remove_photo_object(self, storage_key: str | None) -> None:
        """Best-effort removal of a photo object; failures are only logged."""
        if not storage_key:
            return
        try:
            self.storage.delete(storage_key)
        except Exception:
            logger.exception("Failed to delete volunteer photo object: %s", storage_key)

    @staticmethod
    def _validate_photo(filename: str, content_type: str, content: bytes) -> str:
        """Validate an uploaded photo and return its lower-cased extension."""
        if not content:
            raise ValidationException(VOLUNTEER_PHOTO_EMPTY_MESSAGE)
        if len(content) > VOLUNTEER_PHOTO_MAX_BYTES:
            raise ValidationException(VOLUNTEER_PHOTO_TOO_LARGE_MESSAGE)
        extension = Path(filename or "").suffix.lower()
        if extension not in VOLUNTEER_PHOTO_CONTENT_TYPES_BY_EXTENSION:
            raise ValidationException(VOLUNTEER_PHOTO_SUPPORTED_FILES_MESSAGE)
        normalized_type = (
            (content_type or VOLUNTEER_PHOTO_FALLBACK_CONTENT_TYPE)
            .split(";", 1)[0]
            .strip()
            .lower()
        )
        if (
            normalized_type not in VOLUNTEER_PHOTO_ALLOWED_CONTENT_TYPES
            and normalized_type != VOLUNTEER_PHOTO_FALLBACK_CONTENT_TYPE
        ):
            raise ValidationException(VOLUNTEER_PHOTO_SUPPORTED_FILES_MESSAGE)
        if not content_matches_extension(extension, content):
            raise ValidationException(VOLUNTEER_PHOTO_SUPPORTED_FILES_MESSAGE)
        return extension
