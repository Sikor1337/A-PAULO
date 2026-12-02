"""Volunteers API endpoints for PI domain."""

from collections.abc import Iterator

from fastapi import APIRouter, Depends, File, Header, Query, Response, UploadFile
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import StreamingResponse
from starlette.background import BackgroundTask

from app.core.audit import AuditReaderPort, EntityType
from app.core.constants import VOLUNTEER_PHOTO_MAX_BYTES
from app.infrastructure.storage.attachments import StorageStream
from app.modules.audit.dependencies import get_audit_reader
from app.modules.audit.schemas import AuditEventResponse
from app.modules.core_data.models import User
from app.modules.pi.dependencies import get_volunteer_service
from app.modules.pi.schemas.volunteers import (
    VolunteerCreateRequest,
    VolunteerResponse,
    VolunteerSelfCreateRequest,
    VolunteerUpdateRequest,
)
from app.modules.pi.services.volunteers import VolunteerService
from app.modules.security.dependencies import get_current_user, require_permission
from app.modules.security.models.constants import (
    CAN_MANAGE_VOLUNTEERS,
    CAN_VIEW_VOLUNTEERS,
)

router = APIRouter(prefix="/volunteers", tags=["volunteers"])


def _iter_file(file: StorageStream, chunk_size: int = 64 * 1024) -> Iterator[bytes]:
    """Stream a file-like object in bounded chunks and close it afterwards."""
    try:
        while chunk := file.read(chunk_size):
            yield chunk
    finally:
        file.close()


@router.get("", response_model=list[VolunteerResponse])
def list_volunteers(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    full_name: str | None = Query(None),
    email: str | None = Query(None),
    status: str | None = Query(None),
    service: VolunteerService = Depends(get_volunteer_service),
    _user: User = Depends(require_permission(CAN_VIEW_VOLUNTEERS)),
):
    """List all volunteers with optional filters."""
    volunteers, _ = service.list_volunteers(
        skip=skip,
        limit=limit,
        full_name=full_name,
        email=email,
        status=status,
    )
    return volunteers


@router.post("", response_model=VolunteerResponse)
def create_volunteer(
    request: VolunteerCreateRequest,
    service: VolunteerService = Depends(get_volunteer_service),
    user: User = Depends(require_permission(CAN_MANAGE_VOLUNTEERS)),
):
    """Create new volunteer."""
    return service.create_volunteer(actor=user, request=request)


# `/me` routes are declared before `/{volunteer_id}` so the path is not
# parsed as an id. They need only a signed-in account, no volunteer permission.
@router.get("/me", response_model=VolunteerResponse | None)
def get_own_volunteer_profile(
    service: VolunteerService = Depends(get_volunteer_service),
    user: User = Depends(get_current_user),
):
    """Return the volunteer profile matching the account e-mail, or null."""
    return service.get_own_profile(user)


@router.post("/me", response_model=VolunteerResponse, status_code=201)
def create_own_volunteer_profile(
    request: VolunteerSelfCreateRequest,
    service: VolunteerService = Depends(get_volunteer_service),
    user: User = Depends(get_current_user),
):
    """Create the volunteer profile for the signed-in account."""
    return service.create_own_profile(user, request)


@router.get("/{volunteer_id}", response_model=VolunteerResponse)
def get_volunteer(
    volunteer_id: int,
    service: VolunteerService = Depends(get_volunteer_service),
    _user: User = Depends(require_permission(CAN_VIEW_VOLUNTEERS)),
):
    """Get volunteer by ID."""
    return service.get_volunteer_by_id(volunteer_id)


@router.patch("/{volunteer_id}", response_model=VolunteerResponse)
def update_volunteer(
    volunteer_id: int,
    request: VolunteerUpdateRequest,
    service: VolunteerService = Depends(get_volunteer_service),
    user: User = Depends(require_permission(CAN_MANAGE_VOLUNTEERS)),
):
    """Update volunteer."""
    return service.update_volunteer(volunteer_id, actor=user, request=request)


@router.delete("/{volunteer_id}")
def delete_volunteer(
    volunteer_id: int,
    service: VolunteerService = Depends(get_volunteer_service),
    user: User = Depends(require_permission(CAN_MANAGE_VOLUNTEERS)),
):
    """Delete volunteer."""
    service.delete_volunteer(volunteer_id, actor=user)
    return {"message": "Volunteer deleted successfully"}


@router.put("/{volunteer_id}/photo", response_model=VolunteerResponse)
async def upload_volunteer_photo(
    volunteer_id: int,
    file: UploadFile = File(...),
    service: VolunteerService = Depends(get_volunteer_service),
    _user: User = Depends(require_permission(CAN_MANAGE_VOLUNTEERS)),
):
    """Set or replace the volunteer's profile photo (multipart `file`)."""
    # Read one byte over the limit so oversized files are rejected by the service
    # without ever buffering the whole upload.
    content = await file.read(VOLUNTEER_PHOTO_MAX_BYTES + 1)
    await file.close()
    return await run_in_threadpool(
        service.set_photo,
        volunteer_id,
        file.filename or "",
        file.content_type or "",
        content,
    )


PHOTO_CACHE_HEADERS = {"Cache-Control": "private, no-cache", "Vary": "Authorization"}


def _etag_matches(if_none_match: str | None, etag: str) -> bool:
    """Match an If-None-Match header (list, weak prefix and `*` supported)."""
    if not if_none_match:
        return False
    candidates = [part.strip() for part in if_none_match.split(",")]
    if "*" in candidates:
        return True
    return any(part.removeprefix("W/") == etag for part in candidates)


@router.get("/{volunteer_id}/photo")
def get_volunteer_photo(
    volunteer_id: int,
    if_none_match: str | None = Header(None),
    service: VolunteerService = Depends(get_volunteer_service),
    _user: User = Depends(require_permission(CAN_VIEW_VOLUNTEERS)),
):
    """Stream the volunteer's profile photo through the backend (ADR-0009).

    The browser revalidates on every read (`no-cache`); an unchanged photo answers
    304 after authorization and without opening the storage object.
    """
    etag = service.photo_etag(volunteer_id)
    headers = {**PHOTO_CACHE_HEADERS, "ETag": etag}
    if _etag_matches(if_none_match, etag):
        return Response(status_code=304, headers=headers)
    content_type, stream = service.open_photo(volunteer_id)
    return StreamingResponse(
        _iter_file(stream),
        media_type=content_type,
        headers={
            **headers,
            "Content-Disposition": "inline",
            "X-Content-Type-Options": "nosniff",
        },
        background=BackgroundTask(stream.close),
    )


@router.delete("/{volunteer_id}/photo", response_model=VolunteerResponse)
def delete_volunteer_photo(
    volunteer_id: int,
    service: VolunteerService = Depends(get_volunteer_service),
    _user: User = Depends(require_permission(CAN_MANAGE_VOLUNTEERS)),
):
    """Remove the volunteer's profile photo (idempotent)."""
    return service.delete_photo(volunteer_id)


@router.get("/{volunteer_id}/audit", response_model=list[AuditEventResponse])
def volunteer_audit_history(
    volunteer_id: int,
    limit: int = Query(100, ge=1, le=200),
    offset: int = Query(0, ge=0),
    service: VolunteerService = Depends(get_volunteer_service),
    audit: AuditReaderPort = Depends(get_audit_reader),
    _user: User = Depends(require_permission(CAN_VIEW_VOLUNTEERS)),
):
    service.get_volunteer_by_id(volunteer_id)
    return audit.get_logs_for_entity(
        EntityType.PI_VOLUNTEER.value,
        str(volunteer_id),
        limit=limit,
        offset=offset,
    )
