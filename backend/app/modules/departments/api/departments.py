"""Departments API endpoints."""

from fastapi import APIRouter, Depends, Query, status

from app.modules.core_data.models import User
from app.modules.departments.dependencies import get_department_service
from app.modules.departments.schemas.departments import (
    DepartmentCreateRequest,
    DepartmentDetailResponse,
    DepartmentInventoryItemInput,
    DepartmentInventoryItemResponse,
    DepartmentListItem,
    DepartmentToolResponse,
    DepartmentUpdateRequest,
    MemberAddRequest,
)
from app.modules.departments.services.departments import DepartmentService
from app.modules.security.dependencies import get_current_user, require_permission
from app.modules.security.models.constants import (
    CAN_MANAGE_DEPARTMENTS,
    CAN_VIEW_DEPARTMENTS,
)

router = APIRouter(prefix="/departments", tags=["departments"])


@router.get("", response_model=list[DepartmentListItem])
def list_departments(
    include_archived: bool = Query(False),
    service: DepartmentService = Depends(get_department_service),
    _user: User = Depends(require_permission(CAN_VIEW_DEPARTMENTS)),
):
    """List departments with member counts."""
    return service.list_departments(include_archived=include_archived)


@router.get("/tools", response_model=list[DepartmentToolResponse])
def list_department_tools(
    service: DepartmentService = Depends(get_department_service),
    _user: User = Depends(require_permission(CAN_VIEW_DEPARTMENTS)),
):
    """List the tools a department can enable (declared before ``/{department_id}``)."""
    return service.list_tools()


@router.post("", response_model=DepartmentDetailResponse)
def create_department(
    request: DepartmentCreateRequest,
    service: DepartmentService = Depends(get_department_service),
    _user: User = Depends(require_permission(CAN_MANAGE_DEPARTMENTS)),
):
    """Create a new department."""
    return service.create_department(request)


@router.get("/{department_id}", response_model=DepartmentDetailResponse)
def get_department(
    department_id: int,
    service: DepartmentService = Depends(get_department_service),
    _user: User = Depends(require_permission(CAN_VIEW_DEPARTMENTS)),
):
    """Get department detail with members."""
    return service.get_department_detail(department_id)


@router.patch("/{department_id}", response_model=DepartmentDetailResponse)
def update_department(
    department_id: int,
    request: DepartmentUpdateRequest,
    service: DepartmentService = Depends(get_department_service),
    _user: User = Depends(require_permission(CAN_MANAGE_DEPARTMENTS)),
):
    """Update a department; set is_archived to archive/restore (no hard delete)."""
    return service.update_department(department_id, request)


@router.post("/{department_id}/members", response_model=DepartmentDetailResponse)
def add_member(
    department_id: int,
    request: MemberAddRequest,
    service: DepartmentService = Depends(get_department_service),
    _user: User = Depends(require_permission(CAN_MANAGE_DEPARTMENTS)),
):
    """Add a volunteer to the department."""
    return service.add_member(department_id, request.volunteer_id)


@router.post("/{department_id}/join", response_model=DepartmentDetailResponse)
def request_membership(
    department_id: int,
    service: DepartmentService = Depends(get_department_service),
    user: User = Depends(require_permission(CAN_VIEW_DEPARTMENTS)),
):
    """Ask to join a department; the request awaits approval (PAP-91)."""
    return service.request_membership(department_id, user)


@router.delete("/{department_id}/members/me", response_model=DepartmentDetailResponse)
def leave_department(
    department_id: int,
    service: DepartmentService = Depends(get_department_service),
    user: User = Depends(get_current_user),
):
    """Leave a department you belong to (PAP-91)."""
    return service.leave_department(department_id, user)


@router.post(
    "/{department_id}/members/{volunteer_id}/approve",
    response_model=DepartmentDetailResponse,
)
def approve_member(
    department_id: int,
    volunteer_id: int,
    service: DepartmentService = Depends(get_department_service),
    _user: User = Depends(require_permission(CAN_MANAGE_DEPARTMENTS)),
):
    """Approve a pending join request (PAP-91)."""
    return service.approve_member(department_id, volunteer_id)


@router.delete(
    "/{department_id}/members/{volunteer_id}",
    response_model=DepartmentDetailResponse,
)
def remove_member(
    department_id: int,
    volunteer_id: int,
    service: DepartmentService = Depends(get_department_service),
    _user: User = Depends(require_permission(CAN_MANAGE_DEPARTMENTS)),
):
    """Remove a volunteer from the department."""
    return service.remove_member(department_id, volunteer_id)


@router.get(
    "/{department_id}/inventory",
    response_model=list[DepartmentInventoryItemResponse],
)
def list_inventory(
    department_id: int,
    service: DepartmentService = Depends(get_department_service),
    _user: User = Depends(require_permission(CAN_VIEW_DEPARTMENTS)),
):
    return service.list_inventory(department_id)


@router.post(
    "/{department_id}/inventory",
    response_model=DepartmentInventoryItemResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_inventory_item(
    department_id: int,
    request: DepartmentInventoryItemInput,
    service: DepartmentService = Depends(get_department_service),
    _user: User = Depends(require_permission(CAN_VIEW_DEPARTMENTS)),
):
    return service.create_inventory_item(department_id, request)


@router.put(
    "/{department_id}/inventory/{item_id}",
    response_model=DepartmentInventoryItemResponse,
)
def update_inventory_item(
    department_id: int,
    item_id: int,
    request: DepartmentInventoryItemInput,
    service: DepartmentService = Depends(get_department_service),
    _user: User = Depends(require_permission(CAN_VIEW_DEPARTMENTS)),
):
    return service.update_inventory_item(department_id, item_id, request)


@router.delete(
    "/{department_id}/inventory/{item_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_inventory_item(
    department_id: int,
    item_id: int,
    service: DepartmentService = Depends(get_department_service),
    _user: User = Depends(require_permission(CAN_MANAGE_DEPARTMENTS)),
):
    service.delete_inventory_item(department_id, item_id)
