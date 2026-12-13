"""Serve the built SPA from Django, as an **opt-in development convenience**.

The deployed topology keeps the two halves apart on purpose (ADR-014): Vite serves the SPA while you
develop, Nginx serves the built files from ``frontend/dist`` in the container stack, and Django only
answers ``/api/v1/``, ``/admin/`` and ``/health/``. Nothing here changes that.

What this module adds is the "one port, one process" case: after ``pnpm build``, setting
``SERVE_SPA_FROM_DIST=True`` makes ``runserver`` answer the SPA shell and its assets too, so a demo,
a screenshot session or a quick manual check needs no second terminal and no proxy.

Why it stays development-only rather than becoming the deployment path:

* These responses carry no production serving behaviour — no gzip/brotli, no immutable caching for
  hashed assets, no TLS, no keep-alive tuning — and every asset request occupies a Django worker
  that could be answering the API. Nginx does all of that for free, in front of the same container.
* The project already declined ``whitenoise`` for this reason (see ``requirements/base.txt``):
  Django is not the static layer in the chosen topology (ADR-002, ADR-014).

If a single-process deployment is ever wanted for real, the supported shape is ``collectstatic`` +
WhiteNoise (or Nginx) + a catch-all ``TemplateView`` — a decision for an ADR, not for a flag.
"""

from __future__ import annotations

from pathlib import Path

from django.conf import settings
from django.http import FileResponse, HttpRequest, HttpResponse
from django.views.static import serve as serve_file

BUILD_HINT = (
    "The SPA has not been built yet, so there is no shell to serve.\n\n"
    "expected: {index}\n\n"
    "run:\n"
    "  cd frontend\n"
    "  pnpm install\n"
    "  pnpm build\n\n"
    "Then reload this page. (Set SERVE_SPA_FROM_DIST=False to go back to the Vite dev server.)\n"
)


def _dist_dir() -> Path:
    """``frontend/dist`` as configured — read at request time so tests can point it elsewhere."""
    return Path(settings.FRONTEND_DIST_DIR)


def spa_index(request: HttpRequest, *args, **kwargs) -> HttpResponse:
    """Answer every client-side route with the SPA shell, which owns routing from there on."""
    index = _dist_dir() / "index.html"
    if not index.is_file():
        return HttpResponse(
            BUILD_HINT.format(index=index),
            status=503,
            content_type="text/plain; charset=utf-8",
        )
    # A rebuild must be visible on the next reload; the hashed assets below are the cacheable half.
    response = FileResponse(index.open("rb"), content_type="text/html; charset=utf-8")
    response["Cache-Control"] = "no-store"
    return response


def spa_asset(request: HttpRequest, path: str) -> HttpResponse:
    """Serve ``dist/assets/<path>`` through Django's own path-safe static helper."""
    return serve_file(request, path, document_root=str(_dist_dir() / "assets"))
