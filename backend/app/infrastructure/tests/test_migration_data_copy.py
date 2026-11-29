"""Migration data-copy check on a real PostgreSQL database.

Skipped unless MIGRATION_TEST_DATABASE_URL points at a PostgreSQL database; the check
runs entirely in a uniquely named throwaway schema that it removes afterwards.
"""

import os
import subprocess
import sys
import uuid
from pathlib import Path

import pytest
from sqlalchemy import create_engine, text

BACKEND_DIR = Path(__file__).resolve().parents[3]
DATABASE_URL = os.environ.get("MIGRATION_TEST_DATABASE_URL")

pytestmark = pytest.mark.skipif(
    not DATABASE_URL, reason="MIGRATION_TEST_DATABASE_URL is not set"
)


def _alembic(schema: str, *args: str) -> None:
    env = {**os.environ, "DATABASE_URL": str(DATABASE_URL)}
    subprocess.run(
        [sys.executable, "-m", "alembic", "-x", f"db_schema={schema}", *args],
        cwd=BACKEND_DIR,
        env=env,
        check=True,
        capture_output=True,
    )


def test_migration_copies_history_and_additional_info() -> None:
    schema = f"migtest_{uuid.uuid4().hex[:8]}"
    engine = create_engine(str(DATABASE_URL))
    with engine.begin() as connection:
        connection.execute(text(f'CREATE SCHEMA "{schema}"'))
    try:
        _alembic(schema, "upgrade", "pap98_baseline")
        with engine.begin() as connection:
            connection.execute(text(f'SET search_path TO "{schema}"'))
            connection.execute(
                text(
                    "INSERT INTO beneficiaries (full_name, address, description, "
                    "status, bo_enrolled, history) VALUES "
                    "('Jan', 'ul. A', '', 'OBECNY', false, 'stara historia')"
                )
            )
            connection.execute(
                text(
                    "INSERT INTO volunteers (full_name, email, status, join_date, "
                    "notes, history) VALUES "
                    "('Anna', 'anna@example.com', 'Aktywny', now(), '', '')"
                )
            )
            connection.execute(
                text(
                    "INSERT INTO beneficiary_assignments (beneficiary_id, "
                    "volunteer_id, is_main, additional_info) "
                    "SELECT b.id, v.id, true, 'stara informacja' "
                    "FROM beneficiaries b, volunteers v"
                )
            )

        _alembic(schema, "upgrade", "head")

        with engine.begin() as connection:
            connection.execute(text(f'SET search_path TO "{schema}"'))
            current_info, history = connection.execute(
                text("SELECT current_info, history FROM beneficiaries")
            ).one()
            volunteer_info, additional_info = connection.execute(
                text(
                    "SELECT volunteer_info, additional_info "
                    "FROM beneficiary_assignments"
                )
            ).one()
        assert current_info == history == "stara historia"
        assert volunteer_info == additional_info == "stara informacja"
    finally:
        with engine.begin() as connection:
            connection.execute(text(f'DROP SCHEMA IF EXISTS "{schema}" CASCADE'))
        engine.dispose()
