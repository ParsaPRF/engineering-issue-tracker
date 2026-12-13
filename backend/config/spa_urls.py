"""Development-only URLconf that adds the SPA to ``config.urls``.

``config.settings.development`` switches ``ROOT_URLCONF`` here when ``SERVE_SPA_FROM_DIST`` is on, so
the behaviour is opt-in and never part of the deployment topology: the production settings keep
``config.urls``, and Nginx keeps serving ``frontend/dist``.

The API, admin and health routes are imported untouched and keep precedence. The SPA catch-all is
appended last **and** excludes their prefixes with a lookahead, because pattern order alone would
leak: an unknown ``/api/v1/...`` path would otherwise fall through to the shell and answer 200 with
HTML where a client expects a 404.
"""

from __future__ import annotations

from django.urls import re_path

from common.spa import spa_asset, spa_index

from .urls import urlpatterns as backend_urlpatterns

# Prefixes owned by the backend. `assets/` is listed so the shell can never shadow a built asset.
BACKEND_PREFIXES = r"api/|admin/|health/|static/|media/|assets/"

urlpatterns = backend_urlpatterns + [  # type: ignore[operator]
    re_path(r"^assets/(?P<path>.*)$", spa_asset, name="spa-assets"),
    re_path(rf"^(?!{BACKEND_PREFIXES})(?P<path>.*)$", spa_index, name="spa"),
]
