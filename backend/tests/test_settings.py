"""Settings-level tests.

The database engine is the one setting whose wrong value does not announce itself: with
``postgres`` selected and no server listening, ``manage.py migrate`` raises
``psycopg.OperationalError: connection refused`` from the migration recorder *before applying
anything*, and the traceback points at Django's migration machinery rather than at configuration.
That is exactly what happened on a fresh clone: ``.env`` is git-ignored, so ``DB_ENGINE`` came
from the ``base`` default.

``build_databases`` is therefore tested directly (both shapes, and the Postgres one reading its
connection details from the environment), and the development fallback is pinned: if it ever goes
back to ``postgres``, the zero-services local path of ADR-008 silently stops working again.
"""

from __future__ import annotations

from pathlib import Path

import pytest

from config.settings import development
from config.settings.base import build_databases

BACKEND_ROOT = Path(__file__).resolve().parents[1]


def test_sqlite_engine_builds_a_sqlite_database(monkeypatch):
    monkeypatch.delenv("SQLITE_PATH", raising=False)

    databases = build_databases("sqlite")

    assert databases["default"]["ENGINE"] == "django.db.backends.sqlite3"
    assert databases["default"]["NAME"] == BACKEND_ROOT / "db.sqlite3"


def test_sqlite_name_timeout_and_connection_reuse_are_overridable():
    custom_path = BACKEND_ROOT / ".custom.sqlite3"

    databases = build_databases(
        "sqlite", sqlite_name=custom_path, sqlite_timeout=30, conn_max_age=None
    )

    assert databases["default"]["NAME"] == custom_path
    assert databases["default"]["OPTIONS"] == {"timeout": 30}


@pytest.mark.parametrize("engine", ["postgres", "postgresql", "anything-else"])
def test_every_other_engine_builds_postgres(engine):
    assert build_databases(engine)["default"]["ENGINE"] == "django.db.backends.postgresql"


def test_postgres_connection_details_come_from_the_environment(monkeypatch):
    monkeypatch.setenv("POSTGRES_DB", "example_db")
    monkeypatch.setenv("POSTGRES_USER", "example_user")
    monkeypatch.setenv("POSTGRES_HOST", "db.internal")
    monkeypatch.setenv("POSTGRES_PORT", "6000")

    database = build_databases("postgres")["default"]

    assert database["NAME"] == "example_db"
    assert database["USER"] == "example_user"
    assert database["HOST"] == "db.internal"
    assert database["PORT"] == "6000"


def test_postgres_has_a_connection_timeout_so_a_missing_server_fails_fast():
    assert build_databases("postgres")["default"]["OPTIONS"] == {"connect_timeout": 5}


def test_development_falls_back_to_sqlite_when_db_engine_is_unset():
    """A fresh clone has no .env, so this fallback is what `manage.py migrate` runs on."""
    assert development.DB_ENGINE_FALLBACK == "sqlite"