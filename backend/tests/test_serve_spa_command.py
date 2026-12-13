"""``manage.py serve_spa`` — the one command that brings both halves up.

What needs guarding, in order of how much time it would waste:

* a missing build must be *said*, not served as a bare 404 from the catch-all;
* the command must switch ``ROOT_URLCONF`` and put it back, because it runs inside a normal Django
  process and the next command in the same shell must not inherit the SPA route;
* the address argument must reach ``runserver`` unchanged, and the documented default must stay the
  documented default.

The command is exercised with ``call_command`` and a stubbed ``runserver``: starting a real server
inside the suite would block it. ``tests/test_spa_serving.py`` covers what the resulting URLconf
actually answers, over the Django test client.
"""

from __future__ import annotations

from pathlib import Path

import pytest
from django.conf import settings as django_settings
from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import override_settings

from apps.accounts.management.commands import serve_spa as serve_spa_command


@pytest.fixture
def built_dist(tmp_path: Path) -> Path:
    dist = tmp_path / "dist"
    (dist / "assets").mkdir(parents=True)
    (dist / "index.html").write_text("<!doctype html><title>spa-shell</title>", encoding="utf-8")
    return dist


def test_missing_build_is_a_command_error_with_the_next_step(tmp_path):
    with override_settings(FRONTEND_DIST_DIR=str(tmp_path / "not-built")):
        with pytest.raises(CommandError) as error:
            call_command("serve_spa", "127.0.0.1:8125", "--noreload")

    message = str(error.value)
    assert "pnpm build" in message
    assert str(tmp_path / "not-built" / "index.html") in message
    assert django_settings.ROOT_URLCONF == "config.urls"


def test_command_switches_the_urlconf_for_the_server_then_restores_it(built_dist, monkeypatch):
    seen: dict[str, object] = {}

    def fake_runserver(*args, **kwargs):
        seen["args"] = args
        seen["kwargs"] = kwargs
        seen["urlconf"] = django_settings.ROOT_URLCONF

    monkeypatch.setattr(serve_spa_command, "call_command", fake_runserver)

    with override_settings(FRONTEND_DIST_DIR=str(built_dist)):
        call_command("serve_spa", "127.0.0.1:8125", "--noreload")

    assert seen["args"] == ("runserver", "127.0.0.1:8125")
    assert seen["kwargs"]["use_reloader"] is False
    assert seen["urlconf"] == "config.spa_urls"
    assert django_settings.ROOT_URLCONF == "config.urls"


def test_documented_default_address_is_used(built_dist, monkeypatch):
    seen: dict[str, object] = {}

    def fake_runserver(*args, **kwargs):
        seen["args"] = args

    monkeypatch.setattr(serve_spa_command, "call_command", fake_runserver)

    with override_settings(FRONTEND_DIST_DIR=str(built_dist)):
        call_command("serve_spa")

    assert seen["args"] == ("runserver", "127.0.0.1:8000")


def test_reloader_is_on_unless_asked_otherwise(built_dist, monkeypatch):
    seen: dict[str, object] = {}

    def fake_runserver(*args, **kwargs):
        seen["kwargs"] = kwargs

    monkeypatch.setattr(serve_spa_command, "call_command", fake_runserver)

    with override_settings(FRONTEND_DIST_DIR=str(built_dist)):
        call_command("serve_spa")

    assert seen["kwargs"]["use_reloader"] is True
