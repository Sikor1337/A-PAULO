"""Department schemas."""

from datetime import date, datetime
from typing import Self

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.modules.departments.catalog import DEPARTMENT_ICON_IDS, DEPARTMENT_TOOL_KEYS


def _validate_icon(value: str | None) -> str | None:
    if value is None or value == "" or value in DEPARTMENT_ICON_IDS:
        return value
    raise ValueError("Nieznany identyfikator ikony")


def _validate_tools(value: list[str] | None) -> list[str] | None:
    if value is None:
        return None
    unknown = [key for key in value if key not in DEPARTMENT_TOOL_KEYS]
    if unknown:
        raise ValueError(f"Nieznane narzędzie: {unknown[0]}")
    return list(dict.fromkeys(value))


class DepartmentToolResponse(BaseModel):
    """A tool a department can enable."""

    key: str
    label: str


class DepartmentCreateRequest(BaseModel):
    """Department creation request."""

    name: str = Field(..., min_length=1, max_length=200)
    icon: str = Field(default="", max_length=16)
    description: str = Field(default="")
    tools: list[str] = Field(
        default_factory=list, max_length=len(DEPARTMENT_TOOL_KEYS)
    )

    @field_validator("icon")
    @classmethod
    def icon_must_be_in_catalog(cls, value: str) -> str:
        return _validate_icon(value) or ""

    @field_validator("tools")
    @classmethod
    def tools_must_be_in_catalog(cls, value: list[str]) -> list[str]:
        return _validate_tools(value) or []


class DepartmentUpdateRequest(BaseModel):
    """Department update request; is_archived toggles archiving."""

    name: str | None = Field(None, min_length=1, max_length=200)
    icon: str | None = Field(None, max_length=16)
    description: str | None = None
    is_archived: bool | None = None
    tools: list[str] | None = Field(
        default=None, max_length=len(DEPARTMENT_TOOL_KEYS)
    )

    @field_validator("icon")
    @classmethod
    def icon_must_be_in_catalog(cls, value: str | None) -> str | None:
        return _validate_icon(value)

    @field_validator("tools")
    @classmethod
    def tools_must_be_in_catalog(cls, value: list[str] | None) -> list[str] | None:
        return _validate_tools(value)


class DepartmentListItem(BaseModel):
    """Department list row with member count."""

    id: int
    name: str
    icon: str
    description: str
    is_archived: bool
    member_count: int
    tools: list[str] = Field(default_factory=list)

    model_config = ConfigDict(from_attributes=True)


class DepartmentMemberResponse(BaseModel):
    """A volunteer belonging to a department.
    """

    id: int
    volunteer_id: int
    full_name: str
    email: str
    status: str
    membership_status: str
    created_at: datetime


class DepartmentInventoryItemInput(BaseModel):
    """Create or replace one warehouse item."""

    name: str = Field(..., min_length=1, max_length=200)
    location: str = Field(..., min_length=1, max_length=300)
    borrowed_by_volunteer_id: int | None = Field(default=None, ge=1)
    borrowed_at: date | None = None

    @field_validator("name", "location", mode="before")
    @classmethod
    def strip_required_text(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value

    @model_validator(mode="after")
    def borrower_and_date_must_be_set_together(self) -> Self:
        if (self.borrowed_by_volunteer_id is None) != (self.borrowed_at is None):
            raise ValueError("Wolontariusz i data pobrania muszą być ustawione razem")
        return self


class DepartmentInventoryItemResponse(BaseModel):
    id: int
    department_id: int
    name: str
    location: str
    borrowed_by_volunteer_id: int | None
    borrowed_by_volunteer_name: str | None
    borrowed_at: date | None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class DepartmentDetailResponse(BaseModel):
    """Department detail with the member list."""

    id: int
    name: str
    icon: str
    description: str
    is_archived: bool
    created_at: datetime
    updated_at: datetime
    members: list[DepartmentMemberResponse]
    tools: list[str] = Field(default_factory=list)


class MemberAddRequest(BaseModel):
    """Add a volunteer to a department."""

    volunteer_id: int
