from dataclasses import dataclass, field
from functools import lru_cache

from pydantic import SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

DEFAULT_STORAGE_BUCKET = "a-paulo-attachments"


@dataclass(frozen=True)
class NeonStorageConfig:
    """Validated connection settings for Neon Object Storage."""

    endpoint_url: str
    region: str
    bucket: str
    access_key_id: str = field(repr=False)
    secret_access_key: str = field(repr=False)


class Settings(BaseSettings):
    environment: str = "development"
    # Database - required, must be set in .env
    database_url: str
    # Database schema name (default: public)
    database_schema: str = "public"

    # JWT
    secret_key: str
    access_token_expire_minutes: int = 120
    algorithm: str = "HS256"

    # Neon Object Storage (S3-compatible). Optional at load time so that tooling
    # without storage access (Alembic, seeds) keeps working; the application
    # checks them on startup through `require_neon_storage`. The bucket defaults
    # to DEFAULT_STORAGE_BUCKET and is created on first write when missing.
    aws_endpoint_url_s3: str | None = None
    aws_region: str | None = None
    aws_s3_bucket: str | None = None
    aws_access_key_id: SecretStr | None = None
    aws_secret_access_key: SecretStr | None = None

    # A deployment may retain variables used by an older/newer application
    # version. They must not prevent the backend from starting after a rollback.
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @field_validator(
        "aws_endpoint_url_s3",
        "aws_region",
        "aws_s3_bucket",
        "aws_access_key_id",
        "aws_secret_access_key",
        mode="before",
    )
    @classmethod
    def _blank_is_missing(cls, value: object) -> object:
        if isinstance(value, SecretStr):
            value = value.get_secret_value()
        if isinstance(value, str) and not value.strip():
            return None
        return value

    def require_neon_storage(self) -> NeonStorageConfig:
        """Return the storage configuration or fail naming every missing variable."""
        access_key = self.aws_access_key_id
        secret_key = self.aws_secret_access_key
        values = {
            "AWS_ENDPOINT_URL_S3": self.aws_endpoint_url_s3,
            "AWS_REGION": self.aws_region,
            "AWS_ACCESS_KEY_ID": access_key,
            "AWS_SECRET_ACCESS_KEY": secret_key,
        }
        missing = [name for name, value in values.items() if value is None]
        if missing:
            raise RuntimeError(
                "Missing required environment variables: " + ", ".join(missing)
            )
        endpoint, region = self.aws_endpoint_url_s3, self.aws_region
        if (
            endpoint is None
            or region is None
            or access_key is None
            or secret_key is None
        ):
            raise RuntimeError("Storage configuration is incomplete")
        return NeonStorageConfig(
            endpoint_url=endpoint,
            region=region,
            bucket=self.aws_s3_bucket or DEFAULT_STORAGE_BUCKET,
            access_key_id=access_key.get_secret_value(),
            secret_access_key=secret_key.get_secret_value(),
        )


@lru_cache
def get_settings() -> Settings:
    return Settings()  # type: ignore[call-arg]
