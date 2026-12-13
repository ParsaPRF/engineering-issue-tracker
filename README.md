# Engineering Issue & Ticket Tracking System

[![CI](https://github.com/ParsaPRF/engineering-issue-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/ParsaPRF/engineering-issue-tracker/actions/workflows/ci.yml)

A production-oriented ticket tracking system for engineering teams: multiple projects, a
controlled ticket lifecycle, assignment, collaboration, notifications, an immutable audit trail
and a reporting dashboard.

Built as a **modular monolith**: one Django deployment whose business capabilities are separate
apps with their own models, services, API and tests.

| Layer | Stack |
| --- | --- |
| Backend | Python 3.14, Django 5.2 LTS, Django REST Framework, PostgreSQL, Redis, Celery |
| Frontend | React, TypeScript, Vite |
| Infrastructure | Docker, Docker Compose, Nginx, MinIO (S3-compatible) |
| Quality | pytest + pytest-django, OpenAPI 3 via drf-spectacular, ruff |

## Documentation map

| Document | Contents |
| --- | --- |
| [System overview](docs/architecture/system-overview.md) | product, actors, topology, layering rules |
| [Architecture decisions](docs/architecture/architecture-decisions.md) | 15 ADRs: context, options, decision, consequences |
| [Module responsibilities](docs/architecture/module-responsibilities.md) | what each app owns and provides |
| [ERD](docs/architecture/erd.md) | entities, fields, constraints, indexes, deletion behaviour |
| [Workflow](docs/architecture/workflow.md) | states, transition table, guards, side effects |
| [Functional requirements](docs/requirements/functional-requirements.md) | FR-1 … FR-10 with verification pointers |
| [Non-functional requirements](docs/requirements/non-functional-requirements.md) | security, performance, reliability, operability |
| [Use cases](docs/requirements/use-cases.md) | UC-01 … UC-17 |
| [Assumptions and open questions](docs/requirements/assumptions-and-open-questions.md) | reversible assumptions, questions, environment constraints |
| [API overview](docs/api/api-overview.md) | endpoint reference and error envelope |
| [Development guide](docs/development/development-guide.md) | how to run, test, and extend |
| [Testing guide](docs/development/testing-guide.md) | test layout, markers, writing new tests |
| [Deployment guide](docs/development/deployment-guide.md) | Docker Compose, Nginx, TLS, backups, hardening |
| [Developer learning guide](docs/learning/developer-learning-guide.md) | mentor-mode explanations per phase |
| [Changelog](CHANGELOG.md) | release notes, including the defects found and fixed |

## Quick start (local, no Docker)

```bash
# backend
cd backend
python -m venv .venv
.venv/Scripts/activate          # Windows;  source .venv/bin/activate on Unix
pip install -r requirements/development.txt
cp ../.env.example .env         # edit secrets; local development defaults to SQLite
python manage.py migrate        # needs no database server (ADR-008); `.env` is optional here
python manage.py seed_demo      # optional: demo users, projects and tickets
python manage.py runserver      # API + admin on :8000

# frontend (second terminal)
cd frontend
pnpm install
pnpm dev                        # SPA on :5173; proxies /api and /media to :8000

# Prefer ONE command instead of two terminals? Pick the one that matches the job:
#   pwsh -File scripts\dev.ps1    # runserver + Vite together, hot reload on both (Ctrl+C stops both)
#   python manage.py serve_spa    # ONE process serving the *built* SPA too (needs pnpm build; no HMR)
# (both explained in "One command for both halves" below.)
```

Every path in that block is relative to **`backend/`**, which is where `requirements/`,
`manage.py`, `pyproject.toml` and `.venv` live next to the code they configure. Run it one directory
higher and both the install and the management commands fail — the errors name a missing file and
never mention the working directory, so the checkout looks broken:

```
ERROR: Could not open requirements file: [Errno 2] No such file or directory:
'requirements/development.txt'                                        # run from the repo root

python: can't open file '...\engineering-issue-tracker\manage.py': [Errno 2] No such file or
directory                                                             # same cause
```

An activated environment shows `(.venv)` in the prompt, which says nothing about the directory you
are standing in; `cd backend` first.

### One command for both halves (optional)

The block above needs two shells: Django on `:8000` and Vite on `:5173`. If you would rather type one
command, there are two ways — pick the one that matches the job:

| What you want | Command | Trade-off |
| --- | --- | --- |
| Both **development servers**, started together (the same two processes as above) | `pwsh -File scripts\dev.ps1` | Hot reload on both sides; two processes behind one command |
| **One** process that also serves the built SPA (demo, screenshot, manual check) | `python manage.py serve_spa` | No Vite and no hot reload; needs `pnpm build` once |

`scripts\dev.ps1` preflights the venv, `frontend/node_modules` and the two ports, applies pending
migrations from `backend/`, starts both servers in the same console, waits until each answers, prints
the URLs and stops both when either one exits (Ctrl+C included). On Windows PowerShell 5.1:
`powershell -ExecutionPolicy Bypass -File scripts\dev.ps1`.

`serve_spa` answers the SPA shell for client-side routes, `/assets/*` for the bundle, and leaves
`/api/*`, `/admin/` and `/health/` to Django — one origin, one port (`:8000` by default,
`serve_spa 0.0.0.0:8001` otherwise). If `frontend/dist` is missing the command tells you to run
`pnpm build` instead of failing silently; `SERVE_SPA_FROM_DIST=True` in `.env` is the same switch for
plain `runserver`.

Neither is the **deployment path**: the container stack serves `frontend/dist` from Nginx (ADR-014)
and the production settings never read the flag — Django is the API and the admin, not the static
layer.

API docs: <http://127.0.0.1:8000/api/docs/> · Frontend: <http://127.0.0.1:5173>

## Quick start (Docker Compose)

```bash
cp .env.example .env            # set real secrets; compose refuses to start with placeholders
docker compose up --build
docker compose exec backend python manage.py migrate
docker compose exec backend python manage.py createsuperuser
```

| Service | URL |
| --- | --- |
| App (via Nginx) | <http://localhost:8080> |
| API docs | <http://localhost:8080/api/docs/> |
| S3 endpoint (s3mock) | <http://localhost:9090> |

## Tests

```bash
cd backend && .venv/Scripts/python -m pytest          # full suite
cd backend && .venv/Scripts/python -m pytest -m postgres   # PostgreSQL-only checks
```

## Repository layout

```
eng-tracker/
  backend/
    config/            # settings package (base/development/production/test), urls, celery, wsgi/asgi
    apps/
      accounts/        # users, profiles, auth, system roles
      projects/        # projects, memberships, components, permission kernel
      tickets/         # tickets, labels, key allocation, assignment
      workflows/       # state machine, transitions, status history
      comments/        # ticket discussion
      attachments/     # private file storage + authorising download
      notifications/   # in-app notifications + Celery tasks
      audit/           # append-only audit trail
      reports/         # dashboard aggregation (no models)
    common/            # abstract models, permissions, pagination, exception envelope
    requirements/      # base/development/production pins (single source of truth)
    manage.py
  frontend/            # React + TypeScript + Vite SPA
  docker/              # Dockerfiles, Nginx config, entrypoints
  docs/                # architecture, requirements, api, development, learning
  docker-compose.yml
  .env.example
```

## Status

Implementation follows the nine phases in the project brief. **Nothing is marked complete merely
because files exist** — every row below is a command that was actually executed, with its real result.

| Check | Command | Result |
| --- | --- | --- |
| Backend tests (SQLite, local) | `pytest apps tests -q` | **245 passed, 1 skipped** — the skip is the PostgreSQL-only race test |
| Backend tests (PostgreSQL 17, CI) | `pytest -q -ra` with `DB_ENGINE=postgres` | **238 passed, 0 skipped** — the concurrency test really runs |
| Lint | `ruff check apps common config tests` | `All checks passed!` |
| Django checks | `manage.py check` | `System check identified no issues (0 silenced).` |
| Migrations | `manage.py makemigrations --check --dry-run` | `No changes detected` |
| OpenAPI schema | `manage.py spectacular --fail-on-warn` | `Errors: 0`, `Warnings: 0`, 51 paths written to `docs/api/openapi.yaml` |
| Demo data | `manage.py seed_demo` (twice) | 5 users, 1 project, 4 components, 6 tickets; second run created nothing (idempotent) |
| Full stack | `docker compose up --build -d` + `scripts/verify_stack.sh` | 7 services healthy; Nginx serves the SPA and proxies the API; `/health/` reports `database ok, redis ok` |
| Object storage round trip | upload + download through the API | stored under a random key in the S3 bucket, downloaded byte-identically, no public URL exposed |
| Background work | `docker compose logs worker` | the worker (separate process) consumed the task from Redis: `send_notification ... succeeded: 'sent'`; 25/25 notifications dispatched |
| Frontend typecheck + build | `pnpm build` in `frontend/` | `tsc --noEmit` clean, `vite build` exit 0 — 149 modules, 540 kB JS (158 kB gzip) |
| Frontend ↔ API integration | real `runserver` + `vite` dev server | SPA shell 200, CSRF cookie via proxy, login via proxy (`HttpOnly` session), `me` + assignments + choices + transitions fetched, anonymous request → 403 |
| CI pipeline | `.github/workflows/ci.yml` | 4 jobs green: lint/schema/migrations, PostgreSQL test suite, frontend build, and the **whole compose stack** verified end to end |

### Verified end-to-end over real HTTP (the SPA's own path)

```
1. SPA shell: HTTP 200, #root present, entry /src/main.tsx
2. CSRF via proxy: HTTP 200, csrftoken cookie on the SPA origin
3. Login via proxy: engineer@example.com (ENGINEER), session cookie HttpOnly=true
4. Authenticated data: me + my-assignments(2) + choices(10 statuses, 5 priorities)
5. Workflow: ENG-5 (IN_REVIEW) → "Request changes"  (engineers may request changes, not resolve)
6. Vite dev transforms: main.tsx, router.tsx, TicketDetailPage.tsx, http.ts → HTTP 200
7. Anonymous request to /auth/me/ → 403 (the signal the SPA uses to detect a dead session)
```

### Not verified in this environment (stated explicitly, not glossed over)

* **Browser rendering / visual QA**: the SPA was verified as a compiled bundle, through its real
  network path (Nginx and the Vite proxy) and by API calls with cookies and CSRF — but no browser was
  driven by hand or by a headless runner, so layout, drawer behaviour and focus management at real
  viewport sizes are unrendered.
* **Object persistence across a container restart**: the shipped S3 implementation (`adobe/s3mock`)
  keeps objects in memory. Use MinIO, SeaweedFS, Ceph RGW or real S3 — one env var — if attachments
  must survive `docker compose down`.

See [docs/development/testing-guide.md](docs/development/testing-guide.md) §7 and
[docs/development/deployment-guide.md](docs/development/deployment-guide.md) §11 for the exact list and
how to verify each item.
