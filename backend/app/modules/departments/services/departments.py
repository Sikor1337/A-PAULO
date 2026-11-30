"""Department business logic."""

from app.core.errors import (
    ConflictError,
    NotFoundError,
    PermissionError,
    ValidationException,
)
from app.modules.core_data.models import User
from app.modules.departments.catalog import DEPARTMENT_TOOL_INVENTORY, DEPARTMENT_TOOLS
from app.modules.departments.models.departments import Department, MembershipStatus
from app.modules.departments.repositories.departments import DepartmentRepository
from app.modules.departments.schemas.departments import (
    DepartmentCreateRequest,
    DepartmentDetailResponse,
    DepartmentInventoryItemInput,
    DepartmentInventoryItemResponse,
    DepartmentListItem,
    DepartmentToolResponse,
    DepartmentMemberResponse,
    DepartmentUpdateRequest,
)
from app.modules.pi.models.volunteer import Volunteer


class DepartmentService:
    """Departments: archive instead of delete, unique names, member roster."""

    def __init__(self, repo: DepartmentRepository):
        self.repo = repo

    def get_department(self, department_id: int) -> Department:
        department = self.repo.get_by_id(department_id)
        if not department:
            raise NotFoundError("Dział nie istnieje")
        return department

    def require_tool(self, department_id: int, tool_key: str) -> None:
        """404 for an unknown department, then 403 when the tool is switched off."""
        self.get_department(department_id)
        if not self.repo.is_tool_enabled(department_id, tool_key):
            raise PermissionError("Narzędzie jest wyłączone w tym dziale")

    def list_tools(self) -> list[DepartmentToolResponse]:
        """Catalog of tools a department can enable."""
        return [
            DepartmentToolResponse(key=key, label=label)
            for key, label in DEPARTMENT_TOOLS
        ]

    def list_departments(
        self, include_archived: bool = False
    ) -> list[DepartmentListItem]:
        counts = self.repo.member_counts()
        tools = self.repo.enabled_tools_by_department()
        return [
            DepartmentListItem(
                id=department.id,
                name=department.name,
                icon=department.icon,
                description=department.description,
                is_archived=department.is_archived,
                member_count=counts.get(department.id, 0),
                tools=tools.get(department.id, []),
            )
            for department in self.repo.list_all(include_archived=include_archived)
        ]

    def get_department_detail(self, department_id: int) -> DepartmentDetailResponse:
        department = self.get_department(department_id)
        members = [
            DepartmentMemberResponse(
                id=member.id,
                volunteer_id=volunteer.id,
                full_name=volunteer.full_name,
                email=volunteer.email,
                status=volunteer.status,
                membership_status=member.status,
                created_at=member.created_at,
            )
            for member, volunteer in self.repo.list_members(department.id)
        ]
        return DepartmentDetailResponse(
            id=department.id,
            name=department.name,
            icon=department.icon,
            description=department.description,
            is_archived=department.is_archived,
            created_at=department.created_at,
            updated_at=department.updated_at,
            members=members,
            tools=self.repo.enabled_tools(department.id),
        )

    def create_department(
        self, request: DepartmentCreateRequest
    ) -> DepartmentDetailResponse:
        try:
            if self.repo.get_by_name(request.name):
                raise ConflictError("Dział o tej nazwie już istnieje")
            department = self.repo.create(request)
            self.repo.flush()
            self.repo.set_tools(department.id, request.tools)
            self.repo.refresh(department)
            self.repo.commit(skip_audit=True)
            return self.get_department_detail(department.id)
        except Exception:
            self.repo.rollback()
            raise

    def update_department(
        self, department_id: int, request: DepartmentUpdateRequest
    ) -> DepartmentDetailResponse:
        try:
            department = self.get_department(department_id)
            new_name = request.name
            if new_name and new_name.lower() != department.name.lower():
                duplicate = self.repo.get_by_name(new_name)
                if duplicate and duplicate.id != department.id:
                    raise ConflictError("Dział o tej nazwie już istnieje")
            self.repo.update(department, request)
            if request.tools is not None:
                self.repo.set_tools(department.id, request.tools)
            self.repo.flush()
            self.repo.refresh(department)
            self.repo.commit(skip_audit=True)
            return self.get_department_detail(department.id)
        except Exception:
            self.repo.rollback()
            raise

    def add_member(
        self, department_id: int, volunteer_id: int
    ) -> DepartmentDetailResponse:
        try:
            department = self.get_department(department_id)
            if department.is_archived:
                raise ValidationException(
                    "Nie można dodawać członków do zarchiwizowanego działu"
                )
            if not self.repo.volunteer_exists(volunteer_id):
                raise NotFoundError("Wolontariusz nie istnieje")
            if self.repo.get_member(department_id, volunteer_id):
                raise ConflictError("Wolontariusz już należy do tego działu")
            self.repo.add_member(
                department_id, volunteer_id, status=MembershipStatus.ACTIVE.value
            )
            self.repo.commit(skip_audit=True)
            return self.get_department_detail(department.id)
        except Exception:
            self.repo.rollback()
            raise

    def request_membership(
        self, department_id: int, user: User
    ) -> DepartmentDetailResponse:
        """Create a pending membership request for the current volunteer."""
        try:
            department = self.get_department(department_id)
            if department.is_archived:
                raise ValidationException(
                    "Nie można dołączyć do zarchiwizowanego działu"
                )
            volunteer = self._volunteer_for_user(user)
            if self.repo.get_member(department_id, volunteer.id):
                raise ConflictError(
                    "Masz już członkostwo lub oczekującą prośbę w tym dziale"
                )
            self.repo.add_member(
                department_id, volunteer.id, status=MembershipStatus.PENDING.value
            )
            self.repo.commit(skip_audit=True)
            return self.get_department_detail(department.id)
        except Exception:
            self.repo.rollback()
            raise

    def approve_member(
        self, department_id: int, volunteer_id: int
    ) -> DepartmentDetailResponse:
        """Turn a pending request into an active membership."""
        try:
            department = self.get_department(department_id)
            member = self.repo.get_member(department_id, volunteer_id)
            if not member:
                raise NotFoundError("Brak prośby o dołączenie do tego działu")
            if member.status == MembershipStatus.ACTIVE.value:
                raise ConflictError("Wolontariusz jest już aktywnym członkiem")
            member.status = MembershipStatus.ACTIVE.value
            self.repo.commit(skip_audit=True)
            return self.get_department_detail(department.id)
        except Exception:
            self.repo.rollback()
            raise

    def leave_department(
        self, department_id: int, user: User
    ) -> DepartmentDetailResponse:
        """Remove the current volunteer's own membership."""
        try:
            department = self.get_department(department_id)
            volunteer = self._volunteer_for_user(user)
            member = self.repo.get_member(department_id, volunteer.id)
            if not member:
                raise NotFoundError("Nie należysz do tego działu")
            self.repo.remove_member(member)
            self.repo.commit(skip_audit=True)
            return self.get_department_detail(department.id)
        except Exception:
            self.repo.rollback()
            raise

    def remove_member(
        self, department_id: int, volunteer_id: int
    ) -> DepartmentDetailResponse:
        try:
            department = self.get_department(department_id)
            member = self.repo.get_member(department_id, volunteer_id)
            if not member:
                raise NotFoundError("Wolontariusz nie należy do tego działu")
            self.repo.remove_member(member)
            self.repo.commit(skip_audit=True)
            return self.get_department_detail(department.id)
        except Exception:
            self.repo.rollback()
            raise

    def list_inventory(
        self, department_id: int
    ) -> list[DepartmentInventoryItemResponse]:
        self.require_tool(department_id, DEPARTMENT_TOOL_INVENTORY)
        return [
            DepartmentInventoryItemResponse.model_validate(item)
            for item in self.repo.list_inventory(department_id)
        ]

    def create_inventory_item(
        self, department_id: int, request: DepartmentInventoryItemInput
    ) -> DepartmentInventoryItemResponse:
        try:
            self.require_tool(department_id, DEPARTMENT_TOOL_INVENTORY)
            department = self.get_department(department_id)
            if department.is_archived:
                raise ValidationException(
                    "Nie można dodawać przedmiotów do zarchiwizowanego działu"
                )
            self._validate_inventory_volunteer(request.borrowed_by_volunteer_id)
            item = self.repo.create_inventory_item(department_id, request)
            self.repo.flush()
            self.repo.commit(skip_audit=True)
            return DepartmentInventoryItemResponse.model_validate(item)
        except Exception:
            self.repo.rollback()
            raise

    def update_inventory_item(
        self,
        department_id: int,
        item_id: int,
        request: DepartmentInventoryItemInput,
    ) -> DepartmentInventoryItemResponse:
        try:
            self.require_tool(department_id, DEPARTMENT_TOOL_INVENTORY)
            department = self.get_department(department_id)
            if department.is_archived:
                raise ValidationException(
                    "Nie można edytować magazynu zarchiwizowanego działu"
                )
            item = self.repo.get_inventory_item(department_id, item_id)
            if not item:
                raise NotFoundError("Przedmiot nie istnieje w magazynie działu")
            self._validate_inventory_volunteer(request.borrowed_by_volunteer_id)
            self.repo.update_inventory_item(item, request)
            self.repo.flush()
            self.repo.commit(skip_audit=True)
            return DepartmentInventoryItemResponse.model_validate(item)
        except Exception:
            self.repo.rollback()
            raise

    def delete_inventory_item(self, department_id: int, item_id: int) -> None:
        try:
            self.require_tool(department_id, DEPARTMENT_TOOL_INVENTORY)
            item = self.repo.get_inventory_item(department_id, item_id)
            if not item:
                raise NotFoundError("Przedmiot nie istnieje w magazynie działu")
            self.repo.delete_inventory_item(item)
            self.repo.commit(skip_audit=True)
        except Exception:
            self.repo.rollback()
            raise

    def _validate_inventory_volunteer(self, volunteer_id: int | None) -> None:
        if volunteer_id is not None and not self.repo.volunteer_exists(volunteer_id):
            raise NotFoundError("Wolontariusz nie istnieje")

    def _volunteer_for_user(self, user: User) -> Volunteer:
        email = getattr(user, "email", None)
        volunteer = self.repo.get_volunteer_by_email(email) if email else None
        if not volunteer:
            raise NotFoundError(
                "Twoje konto nie jest powiązane z profilem wolontariusza"
            )
        return volunteer
