"""Settings loading regression tests."""

from pathlib import Path

import pytest

from app.core.config import Settings


def test_settings_ignore_variables_from_other_application_versions(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    env_file = tmp_path / ".env"
    env_file.write_text(
        "DATABASE_URL=sqlite+pysqlite:///:memory:\n"
        "SECRET_KEY=test-key\n"
        "EMAIL_PROVIDER=resend\n"
        "RESEND_API_KEY=legacy-key\n"
        "EMAIL_FROM=mail@example.com\n"
        "FRONTEND_BASE_URL=http://localhost:5173\n",
        encoding="utf-8",
    )
    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.delenv("SECRET_KEY", raising=False)

    settings = Settings(_env_file=env_file)  # type: ignore[call-arg]

    assert settings.database_url == "sqlite+pysqlite:///:memory:"
    assert settings.secret_key == "test-key"


NEON_VARIABLES = (
    "AWS_ENDPOINT_URL_S3",
    "AWS_REGION",
    "AWS_ACCESS_KEY_ID",
    "AWS_SECRET_ACCESS_KEY",
)
_ACCESS_KEY = "AKIA-test-access-key-value"
_SECRET_KEY = "test-secret-access-key-value"


def _clean_settings(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
    values: dict[str, str],
) -> Settings:
    for name in (*NEON_VARIABLES, "AWS_S3_BUCKET"):
        monkeypatch.delenv(name, raising=False)
    monkeypatch.setenv("DATABASE_URL", "sqlite+pysqlite:///:memory:")
    monkeypatch.setenv("SECRET_KEY", "test-key")
    env_file = tmp_path / ".env"
    env_file.write_text(
        "".join(f"{name}={value}\n" for name, value in values.items()),
        encoding="utf-8",
    )
    return Settings(_env_file=env_file)  # type: ignore[call-arg]


def _complete_values() -> dict[str, str]:
    return {
        "AWS_ENDPOINT_URL_S3": "https://storage.example.test",
        "AWS_REGION": "test-region-1",
        "AWS_S3_BUCKET": "test-bucket",
        "AWS_ACCESS_KEY_ID": _ACCESS_KEY,
        "AWS_SECRET_ACCESS_KEY": _SECRET_KEY,
    }


def test_settings_missing_neon_variables_fail_fast(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    settings = _clean_settings(tmp_path, monkeypatch, {})

    with pytest.raises(RuntimeError) as error:
        settings.require_neon_storage()

    for name in NEON_VARIABLES:
        assert name in str(error.value)


def test_settings_reports_only_the_missing_neon_variable(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    values = _complete_values()
    del values["AWS_REGION"]
    settings = _clean_settings(tmp_path, monkeypatch, values)

    with pytest.raises(RuntimeError) as error:
        settings.require_neon_storage()

    assert "AWS_REGION" in str(error.value)
    assert "AWS_ENDPOINT_URL_S3" not in str(error.value)
    assert _ACCESS_KEY not in str(error.value)


@pytest.mark.parametrize("blank", ["", "   "])
def test_settings_blank_neon_variable_counts_as_missing(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, blank: str
) -> None:
    values = _complete_values()
    values["AWS_REGION"] = f'"{blank}"'
    settings = _clean_settings(tmp_path, monkeypatch, values)

    with pytest.raises(RuntimeError) as error:
        settings.require_neon_storage()

    assert "AWS_REGION" in str(error.value)


def test_settings_return_neon_config_when_complete(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    settings = _clean_settings(tmp_path, monkeypatch, _complete_values())

    config = settings.require_neon_storage()

    assert config.endpoint_url == "https://storage.example.test"
    assert config.region == "test-region-1"
    assert config.bucket == "test-bucket"
    assert config.access_key_id == _ACCESS_KEY
    assert config.secret_access_key == _SECRET_KEY


def test_neon_config_repr_hides_secrets(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    settings = _clean_settings(tmp_path, monkeypatch, _complete_values())
    config = settings.require_neon_storage()

    for rendered in (repr(settings), str(settings), repr(config), str(config)):
        assert _ACCESS_KEY not in rendered
        assert _SECRET_KEY not in rendered


def test_bucket_is_optional_and_defaults_to_application_bucket(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    values = _complete_values()
    del values["AWS_S3_BUCKET"]
    settings = _clean_settings(tmp_path, monkeypatch, values)

    assert settings.require_neon_storage().bucket == "a-paulo-attachments"
