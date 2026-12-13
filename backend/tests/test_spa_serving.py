"""The opt-in one-port SPA mode (``SERVE_SPA_FROM_DIST``).

The flag exists so a demo can be one process; the risk it carries is that a catch-all route quietly
swallows routes the backend owns. These tests pin both halves:

* with the flag's URLconf, the shell and its assets are served for client-side routes;
* an unknown ``/api/v1/...`` path still 404s as an API instead of answering 200 with HTML;
* without the flag the default URLconf has no root route at all — the feature is opt-in, not a
  behaviour change for the normal Vite workflow.

Every override goes through ``django.test.override_settings`` and nothing here uses pytest-django's
``settings`` fixture: mixing the two makes the wrapper snapshot a value the decorator set, so the
override outlives its test and the next test inherits the SPA URLconf.
"""

from __future__ import annotations

from pathlib import Path

import pytest
from django.conf import settings as django_settings
from django.http import HttpResponse
from django.test import override_settings

SHELL_MARKER = "<title>spa-shell</title>"


def body_of(response: HttpResponse) -> bytes:
    """Read a response whatever its streaming mode (FileResponse exposes no ``.content``)."""
    if response.streaming:
        return b"".join(response.streaming_content)  # type: ignore[attr-defined]
    return response.content


@pytest.fixture
def built_dist(tmp_path: Path) -> Path:
    """A minimal stand-in for what ``pnpm build`` leaves in ``frontend/dist``."""
    dist = tmp_path / "dist"
    (dist / "assets").mkdir(parents=True)
    (dist / "index.html").write_text(f"<!doctype html>{SHELL_MARKER}", encoding="utf-8")
    (dist / "assets" / "app-abc123.js").write_text("console.log('spa');", encoding="utf-8")
    return dist


@pytest.fixture
def spa_urls(built_dist: Path):
    """Activate exactly what ``SERVE_SPA_FROM_DIST`` activates in the development settings."""
    with override_settings(ROOT_URLCONF="config.spa_urls", FRONTEND_DIST_DIR=str(built_dist)):
        yield built_dist


@pytest.mark.parametrize("route", ["/", "/projects/123", "/tickets/ENG-5"])
def test_client_side_routes_answer_the_spa_shell(client, spa_urls, route):
    response = client.get(route)

    assert response.status_code == 200
    assert SHELL_MARKER in body_of(response).decode("utf-8")
    assert response["Cache-Control"] == "no-store"


def test_built_assets_are_served(client, spa_urls):
    response = client.get("/assets/app-abc123.js")

    assert response.status_code == 200
    assert b"console.log('spa');" in body_of(response)


def test_unknown_api_path_still_404s_as_an_api(client, spa_urls):
    """The catch-all must not turn an API typo into a 200 HTML page."""
    response = client.get("/api/v1/definitely-not-a-route/")

    assert response.status_code == 404
    assert SHELL_MARKER not in body_of(response).decode("utf-8", errors="replace")


def test_admin_and_health_keep_their_own_routes(client, spa_urls):
    """/health/ belongs to the backend and must not become the shell while the flag is on."""
    response = client.get("/health/")

    assert response.status_code in {200, 503}  # 200 with services reachable, 503 without
    assert SHELL_MARKER not in body_of(response).decode("utf-8", errors="replace")


def test_missing_build_explains_what_to_run(client, tmp_path):
    with override_settings(
        ROOT_URLCONF="config.spa_urls", FRONTEND_DIST_DIR=str(tmp_path / "not-built-yet")
    ):
        response = client.get("/")

    assert response.status_code == 503
    body = body_of(response).decode("utf-8")
    assert "pnpm build" in body
    assert str(tmp_path / "not-built-yet" / "index.html") in body


def test_default_urlconf_has_no_root_route(client):
    """Without the flag, `runserver` keeps answering only the API — the documented workflow."""
    assert django_settings.ROOT_URLCONF == "config.urls"
    assert client.get("/").status_code == 404
