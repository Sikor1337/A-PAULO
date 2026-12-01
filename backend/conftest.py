"""Shared pytest fixtures for backend tests.

Safety: DB-backed tests write to PostgreSQL, so they must never run against the
production schema of a shared database. The target is `TEST_DATABASE_URL`; without
it, `DATABASE_URL` is accepted when it points at a local host, or when it is a
shared database and `TEST_SCHEMA` names a schema of its own: the tests then run
with `search_path` pinned to that schema (no fallback to `public`), which is
refused if it is `public` or `PRODUCTION_SCHEMA`. Otherwise DB-backed tests are
skipped. Each test runs in a transaction that is rolled back, so nothing is left
behind. Prepare a test schema once:
`alembic -x db_schema=<TEST_SCHEMA> upgrade head`.
"""

import io
import os
import re
from collections.abc import Generator
from datetime import datetime
from pathlib import Path
from uuid import uuid4

import pytest
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.engine import Engine, make_url
from sqlalchemy.orm import Session

load_dotenv()

_LOCAL_HOSTS = {"localhost", "127.0.0.1", "::1", "postgres"}

# Placeholder for runs without a safe database: `Settings` needs a URL to import,
# and engines connect lazily, so tests that need no database never touch it.
_UNIT_ONLY_DATABASE_URL = "postgresql+psycopg2://unit:unit@localhost:5432/unit_only"


def _test_schema() -> str | None:
    """The schema the tests are confined to, when `TEST_SCHEMA` is set and is not
    the production one (`PRODUCTION_SCHEMA`, default `public`)."""
    schema = (os.environ.get("TEST_SCHEMA") or "").strip()
    if not schema:
        return None
    if not re.fullmatch(r"[A-Za-z_][A-Za-z0-9_]*", schema):
        raise RuntimeError(f"TEST_SCHEMA is not a valid schema name: {schema!r}")
    production = (os.environ.get("PRODUCTION_SCHEMA") or "public").strip()
    if schema.lower() in {"public", production.lower()}:
        raise RuntimeError(
            f"TEST_SCHEMA={schema!r} is the production schema; tests need their own"
        )
    return schema


def _resolve_test_database() -> tuple[str, str | None, bool]:
    """Pick the test database and schema and say whether they are safe."""
    schema = _test_schema()
    explicit = os.environ.get("TEST_DATABASE_URL")
    if explicit:
        return explicit, schema, True
    url = os.environ.get("DATABASE_URL")
    if url and make_url(url).host in _LOCAL_HOSTS:
        return url, schema, True
    if url and schema:
        return url, schema, True
    return _UNIT_ONLY_DATABASE_URL, None, False


# Settings read the environment at import time, so this must precede `app.*`.
_DATABASE_URL, _TEST_SCHEMA, _DATABASE_IS_SAFE = _resolve_test_database()
os.environ["DATABASE_URL"] = _DATABASE_URL
if _TEST_SCHEMA:
    os.environ["DATABASE_SCHEMA"] = _TEST_SCHEMA
os.environ.setdefault("SECRET_KEY", "test-secret-key")
os.environ.setdefault("ALGORITHM", "HS256")
# Placeholders for the startup storage check; never used to reach a real bucket.
for _neon_name in (
    "AWS_ENDPOINT_URL_S3",
    "AWS_REGION",
    "AWS_ACCESS_KEY_ID",
    "AWS_SECRET_ACCESS_KEY",
):
    if not os.environ.get(_neon_name, "").strip():
        os.environ[_neon_name] = "test-placeholder"

from app.core.config import get_settings  # noqa: E402
from app.core.dependencies import get_attachment_storage, get_db  # noqa: E402
from app.core.errors import (  # noqa: E402
    NotFoundError,
    register_error_handlers,
)
from app.infrastructure.sql import models_registry  # noqa: F401, E402
from app.infrastructure.storage import factory as storage_factory  # noqa: E402
from app.infrastructure.storage.attachments import StoredFile  # noqa: E402
from app.infrastructure.storage.neon import validate_storage_key  # noqa: E402
from app.modules.attachments.api import router as attachments_router  # noqa: E402
from app.modules.bug_reports.api.bug_reports import (  # noqa: E402
    router as bug_reports_router,
)
from app.modules.calendar.api import router as calendar_router  # noqa: E402
from app.modules.core_data.api.users import router as users_router  # noqa: E402
from app.modules.core_data.models import User  # noqa: E402
from app.modules.departments.api import router as departments_router  # noqa: E402
from app.modules.pi.api.beneficiaries import (  # noqa: E402
    router as beneficiaries_router,
)
from app.modules.pi.api.functions import router as functions_router  # noqa: E402
from app.modules.pi.api.groups import router as groups_router  # noqa: E402
from app.modules.pi.api.imports import router as imports_router  # noqa: E402
from app.modules.pi.api.volunteers import router as volunteers_router  # noqa: E402
from app.modules.recruitment.api import router as recruitment_router  # noqa: E402
from app.modules.security.api import router as security_router  # noqa: E402
from app.modules.security.dependencies import (  # noqa: E402
    get_current_user,
    require_admin,
)
from app.modules.security.models import (  # noqa: E402
    UserGroup,
    security_user_groups,
)
from app.modules.tasks.api import router as tasks_router  # noqa: E402
from scripts.seed_required_data import (  # noqa: E402
    seed_recruitment_fields,
    seed_security_reference_data,
    seed_system_functions,
)


@pytest.fixture
def db_engine() -> Generator[Engine, None, None]:
    """Engine for the test database. The schema is owned by Alembic migrations,
    not by tests: this fixture never creates or drops tables."""
    if not _DATABASE_IS_SAFE:
        pytest.skip(
            "No disposable database: set TEST_DATABASE_URL, a local DATABASE_URL "
            "or TEST_SCHEMA"
        )
    engine = create_engine(get_settings().database_url, pool_pre_ping=True)
    try:
        yield engine
    finally:
        engine.dispose()


@pytest.fixture
def db_session(db_engine: Engine) -> Generator[Session, None, None]:
    """Session whose commits only release a savepoint; the outer transaction is
    rolled back at the end, so tests leave the database untouched."""
    connection = db_engine.connect()
    outer = connection.begin()
    # Only the test schema, no fallback to `public`; local to the outer
    # transaction, so it also holds through a transaction-mode pooler.
    schema_sql = db_engine.dialect.identifier_preparer.quote(
        get_settings().database_schema
    )
    connection.exec_driver_sql(f"SET LOCAL search_path TO {schema_sql}")
    session = Session(
        bind=connection,
        expire_on_commit=False,
        join_transaction_mode="create_savepoint",
    )
    try:
        yield session
    finally:
        session.close()
        outer.rollback()
        connection.close()


@pytest.fixture
def admin_user(db_session: Session) -> User:
    seed_security_reference_data(db_session)
    seed_recruitment_fields(db_session)
    seed_system_functions(db_session)
    db_session.flush()
    user = User(
        id=999,
        email="admin@example.com",
        first_name="Admin",
        last_name="User",
        hashed_password="not-used",
        status="admin",
        is_active=True,
        created_at=datetime(2026, 1, 1),
        updated_at=datetime(2026, 1, 1),
    )
    admin_group = db_session.query(UserGroup).filter_by(system_key="admin").one()
    db_session.add(user)
    db_session.flush()
    db_session.execute(
        security_user_groups.insert(),
        {"user_id": user.id, "group_id": admin_group.id},
    )
    db_session.commit()
    return user


@pytest.fixture
def api_client(
    db_session: Session,
    admin_user: User,
    in_memory_storage: "InMemoryAttachmentStorage",
) -> Generator[TestClient, None, None]:
    app = FastAPI()
    register_error_handlers(app)
    app.include_router(security_router)
    app.include_router(users_router, prefix="/api/v1")
    app.include_router(volunteers_router, prefix="/api/v1")
    app.include_router(functions_router, prefix="/api/v1")
    app.include_router(beneficiaries_router, prefix="/api/v1")
    app.include_router(groups_router, prefix="/api/v1")
    app.include_router(imports_router, prefix="/api/v1")
    app.include_router(attachments_router, prefix="/api/v1")
    app.include_router(bug_reports_router, prefix="/api/v1")
    app.include_router(departments_router, prefix="/api/v1")
    app.include_router(recruitment_router, prefix="/api/v1")
    app.include_router(calendar_router, prefix="/api/v1")
    app.include_router(tasks_router, prefix="/api/v1")

    def override_get_db() -> Generator[Session, None, None]:
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    # The volunteer service needs storage for profile photos; tests read the same
    # instance through the `in_memory_storage` fixture.
    app.dependency_overrides[get_attachment_storage] = lambda: in_memory_storage
    app.dependency_overrides[get_current_user] = lambda: admin_user
    app.dependency_overrides[require_admin] = lambda: admin_user

    with TestClient(app) as client:
        yield client

    app.dependency_overrides.clear()


class InMemoryAttachmentStorage:
    """Dictionary-backed storage with the adapter's key rules, for tests."""

    backend_name = "neon"

    def __init__(self) -> None:
        self.objects: dict[str, bytes] = {}

    def save(self, content: bytes, filename: str, context: str) -> StoredFile:
        suffix = Path(filename).suffix.lower()
        safe_context = re.sub(r"[^A-Za-z0-9_-]+", "_", context).strip("_")
        storage_key = f"{safe_context or 'attachments'}/{uuid4().hex}{suffix}"
        self.objects[validate_storage_key(storage_key)] = content
        return StoredFile(storage_backend=self.backend_name, storage_key=storage_key)

    def open(self, storage_key: str) -> io.BytesIO:
        return io.BytesIO(self.read(storage_key))

    def read(self, storage_key: str) -> bytes:
        validate_storage_key(storage_key)
        try:
            return self.objects[storage_key]
        except KeyError:
            raise NotFoundError("Attachment file not found") from None

    def delete(self, storage_key: str) -> None:
        validate_storage_key(storage_key)
        self.objects.pop(storage_key, None)

    def restore(self, storage_key: str, content: bytes) -> None:
        self.objects[validate_storage_key(storage_key)] = content


@pytest.fixture
def in_memory_storage() -> InMemoryAttachmentStorage:
    return InMemoryAttachmentStorage()


@pytest.fixture(autouse=True)
def _block_real_storage(monkeypatch: pytest.MonkeyPatch) -> None:
    """Tests must never build a client for a real bucket."""

    def refuse(*args: object, **kwargs: object) -> None:
        raise AssertionError(
            "Tests must use in_memory_storage or dependency_overrides, "
            "not a real storage backend"
        )

    monkeypatch.setattr(
        storage_factory.AttachmentStorageFactory,
        "get_or_create_neon_storage",
        refuse,
    )
