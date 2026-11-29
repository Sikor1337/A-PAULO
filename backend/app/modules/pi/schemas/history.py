"""Schemas for information history entries."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict


class InfoHistoryEntryResponse(BaseModel):
    """Previous value of an information field (author id is not exposed)."""

    id: int
    field: str
    previous_value: str
    created_at: datetime
    author_display_name: str | None = None

    model_config = ConfigDict(from_attributes=True)
