"""Authentication schemas."""

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class RegisterRequest(BaseModel):
    """User registration request."""

    model_config = ConfigDict(str_strip_whitespace=True)

    email: EmailStr
    password: str = Field(..., min_length=6)
    first_name: str = Field(..., min_length=1, max_length=150)
    last_name: str = Field(..., min_length=1, max_length=150)
    recruitment_token: str | None = Field(default=None, min_length=32, max_length=128)


class LoginRequest(BaseModel):
    """Login request; the `username` field carries the account email."""

    username: str = Field(...)  # Holds the email address
    password: str = Field(min_length=1)


class Token(BaseModel):
    """Token response."""

    access: str
    refresh: str


class TokenRefresh(BaseModel):
    """Token refresh request."""

    refresh: str


class UserResponse(BaseModel):
    """User response DTO."""

    id: int
    email: str
    first_name: str
    last_name: str
    status: str

    model_config = ConfigDict(from_attributes=True)


class ProfileUpdateRequest(BaseModel):
    """Self-service profile update request (email, name, optional password change)."""

    email: EmailStr | None = None
    first_name: str | None = Field(default=None, max_length=150)
    last_name: str | None = Field(default=None, max_length=150)
    current_password: str | None = None
    new_password: str | None = Field(default=None, min_length=6)
