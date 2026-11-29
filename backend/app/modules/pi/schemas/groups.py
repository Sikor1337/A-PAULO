"""Group and assignment schemas for PI domain."""

from datetime import datetime

from pydantic import (
    AliasChoices,
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
)

from app.modules.pi.constants import GROUP_COLOR_PALETTE, MAX_INFO_LENGTH


def _validate_color(value: str | None) -> str | None:
    if value is not None and value not in GROUP_COLOR_PALETTE:
        raise ValueError("Kolor spoza dozwolonej palety")
    return value

# -------------------------
# payload z frontu
# -------------------------


class GroupVolunteerInput(BaseModel):
    id: int
    volunteer_info: str = Field(
        "",
        max_length=MAX_INFO_LENGTH,
        validation_alias=AliasChoices("volunteer_info", "additional_info"),
    )


class GroupBeneficiaryAssignmentInput(BaseModel):
    beneficiary: int
    volunteers: list[GroupVolunteerInput] = []
    main_volunteer: int | None = None
    current_info: str | None = Field(None, max_length=MAX_INFO_LENGTH)


class GroupCreateRequest(BaseModel):
    """Group creation request."""

    name: str = Field(..., min_length=1, max_length=100)
    leader_id: int | None = Field(default=None, alias="leader")
    color: str | None = None
    assignments: list[GroupBeneficiaryAssignmentInput] = []

    model_config = ConfigDict(populate_by_name=True)

    _check_color = field_validator("color")(_validate_color)


class GroupUpdateRequest(BaseModel):
    """Group update request."""

    name: str | None = Field(None, min_length=1, max_length=100)
    leader_id: int | None = Field(default=None, alias="leader")
    color: str | None = None
    assignments: list[GroupBeneficiaryAssignmentInput] | None = None

    model_config = ConfigDict(populate_by_name=True)

    _check_color = field_validator("color")(_validate_color)


# -------------------------
# list response
# -------------------------


class GroupResponse(BaseModel):
    """Group response DTO."""

    id: int
    name: str
    leader_id: int | None = Field(None, alias="leader")
    color: str | None = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


# -------------------------
# detail response do GroupsPage
# -------------------------


class GroupDetailVolunteerResponse(BaseModel):
    id: int
    assignment_id: int | None = None
    full_name: str
    is_main: bool = False
    volunteer_info: str = ""

    model_config = ConfigDict(from_attributes=True)


class GroupDetailBeneficiaryResponse(BaseModel):
    id: int
    full_name: str
    current_info: str | None = None
    volunteers: list[GroupDetailVolunteerResponse] = []

    model_config = ConfigDict(from_attributes=True)


class GroupDetailResponse(BaseModel):
    id: int
    name: str
    leader_id: int | None = Field(None, alias="leader")
    leader_name: str | None = None
    color: str | None = None
    beneficiaries: list[GroupDetailBeneficiaryResponse] = []
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


# -------------------------
# assignments API (osobne endpointy)
# -------------------------


class BeneficiaryAssignmentCreateRequest(BaseModel):
    """Beneficiary assignment creation request."""

    beneficiary_id: int = Field(alias="beneficiary")
    volunteer_id: int = Field(alias="volunteer")
    is_main: bool = Field(default=False)
    volunteer_info: str = Field(
        default="",
        max_length=MAX_INFO_LENGTH,
        validation_alias=AliasChoices("volunteer_info", "additional_info"),
    )

    model_config = ConfigDict(populate_by_name=True)


class BeneficiaryAssignmentUpdateRequest(BaseModel):
    """Beneficiary assignment update request."""

    is_main: bool | None = None
    volunteer_info: str | None = Field(
        None,
        max_length=MAX_INFO_LENGTH,
        validation_alias=AliasChoices("volunteer_info", "additional_info"),
    )

    model_config = ConfigDict(populate_by_name=True)


class BeneficiaryAssignmentResponse(BaseModel):
    """Beneficiary assignment response DTO."""

    id: int
    beneficiary_id: int
    volunteer_id: int
    is_main: bool
    volunteer_info: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
