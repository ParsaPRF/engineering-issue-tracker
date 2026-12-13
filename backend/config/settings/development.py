"""Development settings: convenient, still safe by default.

Used by ``manage.py`` and the local ``runserver``. Deliberately does **not** relax security in
ways that hide mistakes: CSRF stays on, sessions stay HttpOnly. It only turns on DEBUG and
permissive cookie flags that require plain HTTP.
"""

from .base import *  # noqa: F401,F403
from .base import build_databases, env

DEBUG = env.bool("DJANGO_DEBUG", default=True)

# Fallback engine when DB_ENGINE is unset, which is the normal state of a fresh clone: `.env` is
# git-ignored, so nothing supplies DB_ENGINE and `base` would fall back to `postgres`. On a machine
# with no database server that made the very first `manage.py migrate` die with
# ``psycopg.OperationalError: connection refused`` before applying a single migration. SQLite keeps
# the documented zero-services local path working (ADR-008); set DB_ENGINE=postgres in `.env` to
# run local development against a real server instead.
DB_ENGINE_FALLBACK = "sqlite"
DB_ENGINE = env("DB_ENGINE", default=DB_ENGINE_FALLBACK).lower()
DATABASES = build_databases(DB_ENGINE)

ALLOWED_HOSTS = env.list(
    "DJANGO_ALLOWED_HOSTS", default=["localhost", "127.0.0.1", "0.0.0.0", "testserver"]
)

# The Vite dev server proxies /api to this backend, so normal development is same-origin and
# needs no CORS entry at all. These remain for direct API calls from tools.
CORS_ALLOWED_ORIGINS = env.list(
    "CORS_ALLOWED_ORIGINS",
    default=["http://localhost:5173", "http://127.0.0.1:5173"],
)
CSRF_TRUSTED_ORIGINS = env.list(
    "DJANGO_CSRF_TRUSTED_ORIGINS",
    default=["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:8000"],
)

# Plain-HTTP development cannot use Secure cookies.
SESSION_COOKIE_SECURE = False
CSRF_COOKIE_SECURE = False

EMAIL_BACKEND = "django.core.mail.backends.console.EmailBackend"

# One-port development: `runserver` also answers the SPA shell and its assets from frontend/dist,
# so a demo needs no second terminal and no proxy. Opt-in, and only here — the deployment settings
# keep `config.urls` because Nginx serves the built files (ADR-014, requirements/base.txt).
# Requires a build first:  cd frontend && pnpm build
SERVE_SPA_FROM_DIST = env.bool("SERVE_SPA_FROM_DIST", default=False)
if SERVE_SPA_FROM_DIST:
    ROOT_URLCONF = "config.spa_urls"
