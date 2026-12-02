"""Beneficiary schemas for PI domain."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.modules.pi.constants import MAX_INFO_LENGTH, PHONE_MAX_LENGTH
from app.modules.pi.models.enums import BeneficiaryStatus


class BeneficiaryCreateRequest(BaseModel):
    """Beneficiary creation request."""

    full_name: str = Field(..., min_length=1, max_length=200)
    address: str = Field(..., min_length=1, max_length=500)
    phone: str | None = Field(None, max_length=PHONE_MAX_LENGTH)
    family_phone: str | None = Field(None, max_length=PHONE_MAX_LENGTH)
    description: str = Field(default="")
    group_id: int | None = Field(None, alias="group")
    status: BeneficiaryStatus = BeneficiaryStatus.OBECNY
    bo_enrolled: bool = Field(default=False)
    current_info: str = Field(default="", max_length=MAX_INFO_LENGTH)

    model_config = ConfigDict(populate_by_name=True)


class BeneficiaryUpdateRequest(BaseModel):
    """Beneficiary update request."""

    full_name: str | None = Field(None, min_length=1, max_length=200)
    address: str | None = Field(None, min_length=1, max_length=500)
    phone: str | None = Field(None, max_length=PHONE_MAX_LENGTH)
    family_phone: str | None = Field(None, max_length=PHONE_MAX_LENGTH)
    description: str | None = None
    group_id: int | None = Field(None, alias="group")
    status: BeneficiaryStatus | None = None
    bo_enrolled: bool | None = None
    current_info: str | None = Field(None, max_length=MAX_INFO_LENGTH)

    model_config = ConfigDict(populate_by_name=True)


class BeneficiaryResponse(BaseModel):
    """Beneficiary response DTO."""

    id: int
    full_name: str
    address: str
    phone: str | None
    family_phone: str | None
    description: str
    group_id: int | None = Field(None, alias="group")
    group_name: str | None = None
    status: str
    bo_enrolled: bool
    current_info: str
    group_color: str | None = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class BeneficiaryPageQuery(BaseModel):
    """Query parameters of the paginated beneficiary list."""

    skip: int = Field(0, ge=0)
    limit: int = Field(50, ge=1, le=1000)
    search: str | None = Field(None, max_length=100)
    group: int | None = Field(None, ge=1)
    bo_enrolled: bool | None = None
    status: BeneficiaryStatus | None = None
    exclude_status: BeneficiaryStatus | None = None
    sort_by: Literal[
        "status", "full_name", "address", "phone", "group_name", "bo_enrolled", "id"
    ] = "status"
    sort_dir: Literal["asc", "desc"] = "asc"


class BeneficiaryPageResponse(BaseModel):
    """One page of beneficiaries with the total number of matching rows."""

    items: list[BeneficiaryResponse]
    total: int
    skip: int
    limit: int
