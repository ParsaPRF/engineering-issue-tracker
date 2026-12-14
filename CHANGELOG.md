# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- **A step-by-step Persian manual, as a PDF in the repository** (`docs/manual/manual-fa.pdf`, 26
  pages, A4): the product story and who does what, the three-tier architecture, every dependency
  explained in plain language with its role in this project, prerequisites and setup on Windows and
  Linux — both the two-terminal workflow and the Docker stack, with the reason to choose each — a
  nine-step demo scenario, a troubleshooting table of the errors this project actually produces, a
  command cheat-sheet and a glossary. Built from `docs/manual/manual.html` with headless
  Chrome/Edge (no extra toolchain); Vazirmatn is embedded under its OFL licence, and
  `docs/manual/README.md` records how to regenerate it.
- **One command for both development servers: `scripts/dev.ps1`.** `runserver` and `pnpm dev` are two
  processes, so the documented loop needs two terminals and two directories — and starting either one
  from the wrong folder is the most common first-run mistake. The script checks the venv,
  `frontend/node_modules` and ports 8000/5173, applies pending migrations from `backend/`, starts both
  servers in the same console, waits until each answers, prints the URLs, and stops both when either
  one exits. Windows only (`Get-NetTCPConnection`, `taskkill /T`); on other platforms the two
  documented commands are already all you need.

### Fixed

- **A fresh clone could not run `manage.py migrate`.** `.env` is git-ignored, so nothing supplied
  `DB_ENGINE`, and `base.py` fell back to `postgres`. On a machine with no PostgreSQL server the
  very first command of the quick start died with `psycopg.OperationalError: connection refused`
  raised from Django's migration recorder — *before* applying a single migration, so the traceback
  pointed at the migration machinery and read like a broken migration instead of a database that
  was never started. `development` now falls back to SQLite (as `test` already did), so the
  documented zero-services local path works with no `.env` at all; `postgres` stays the fallback
  in `base`/`production` and is forced by the compose stack.
- **A test could be skipped because of its own name.** The collection hook in `conftest.py`
  matched the string `postgres` anywhere in a test's keywords instead of the `postgres` marker, so
  any test whose name merely mentioned PostgreSQL was silently skipped on SQLite — exactly the
  silent-skip failure the hook exists to prevent. It now skips on the marker only.

- **The quick start is written relative to `backend/`, and now says so out loud.** Two commands
  failed when they were typed at the repository root: `pip install -r requirements/development.txt`
  raised `ERROR: Could not open requirements file: [Errno 2] No such file or directory:
  'requirements/development.txt'`, and `python manage.py migrate` raised `python: can't open file
  '...\engineering-issue-tracker\manage.py' [Errno 2]`. Both errors name a missing *file* and
  neither mentions the working directory, so a correct checkout reads as broken. README and the
  development guide now state that `requirements/`, `manage.py`, `pyproject.toml` and `.venv` are all
  relative to `backend/`, and quote both errors so the next reader recognises them instead of
  re-diagnosing them. No root-level forwarders were kept: a shim for two of the commands would hide
  the same mistake in every other one (`pytest`, `ruff`, `celery`), and the fix that scales is a
  working directory people cannot get wrong.
- **`check_encoding.py` failed on a clean checkout.** The maintenance tool walks every file, skips a
  suffix list and then requires valid UTF-8; the list knew images and archives but not `.pdf` or
  `.pptx`, so the presentation deck was read as text and reported as corrupt — a checker that cries
  wolf on a pristine clone is one people learn to ignore. Documents and fonts are skipped now.

### Changed

- `build_databases()` in `config/settings/base.py` is now the single place the SQLite and
  PostgreSQL `DATABASES` mapping is built; `development` and `test` reuse it instead of keeping
  copies that can drift. Documented in `.env.example` and the project manual.

### Removed

- **The `docs/` tree, except the manual.** `docs/architecture`, `docs/requirements`, `docs/api`,
  `docs/development`, `docs/learning` and `docs/presentation` are gone: the deliverable is one
  step-by-step manual (`docs/manual/` — PDF plus editable HTML source), and two sources of truth for
  "how do I run this" were worse than one. Everything that pointed at the removed files was
  repointed: the README documentation map, the repository map, the OpenAPI row in the status table,
  the closing "how to verify" paragraph, a requirements comment, two code comments and the error
  hints of both launcher scripts. The API reference was already generated from the code
  (`/api/schema/`, `/api/docs/`, `/api/redoc/`), which is the one form of API documentation that
  cannot drift away from the code.
- Short markers such as `ADR-008` and `FR-3.2` still appear in code comments and test docstrings.
  They are historical labels rather than links, and the manual describes the decisions they name.
  Removing them mechanically would have rewritten sentences in forty files for no gain.

## [1.0.2] — 2026-11-22

### Fixed

- **`beat` reported a meaningless `unhealthy` status.** The container inherited the image-level
  `HEALTHCHECK`, which probes gunicorn on `:8000` — a process only the `backend` service runs. A
  status column that is permanently red for a service that works is worse than no status at all, so
  the check is now explicitly disabled for `beat` (it exposes no health endpoint).

### Added

- CI asserts that **no compose service is `unhealthy`, `restarting` or `exited`** before the
  end-to-end script runs, so "the status column lies" fails the build instead of being discovered
  months later.

## [1.0.1] — 2026-11-22

Verifying the stack by actually running it found six defects that the test suite and the SQLite
development environment could not see. This release fixes all of them and turns the manual check into
a script that CI runs on every push.

### Fixed

- **The worker could not start at all.** `kombu`'s Redis transport imports `packaging`, but only
  declares it under an optional extra, so the container image was missing it:
  `ModuleNotFoundError: No module named 'packaging'`. The dependency is now pinned explicitly in
  `requirements/base.txt` (activating kombu's own `redis` extra would have downgraded the Redis
  client below the version this project pins).
- **`GET /auth/users/directory/` returned HTTP 500.** The selector combined
  `select_related("profile")` with `.only(*PUBLIC_USER_FIELDS)`, which Django rejects with
  `FieldError: Field User.profile cannot be both deferred and traversed using select_related`. The
  endpoint is what the UI uses to add project members, and no test covered it — nine directory tests
  now do.
- **The container stack silently used SQLite.** The shared `.env` selects SQLite for local
  development, and the stack only overrode `POSTGRES_HOST`, so every "database" claim about the
  running stack was really about a throwaway file. The compose file now sets `DB_ENGINE=postgres`.
- **Celery ran inline inside the stack**, because `CELERY_TASK_ALWAYS_EAGER=True` (a local-development
  setting) leaked into the containers. The compose file now sets it to `False`, so tasks are
  published to Redis and consumed by the worker.
- **Every `/api/` call returned 502 after a backend restart.** Nginx resolved `backend` once at
  startup via a static `upstream` block and kept the stale IP. It now resolves per request through
  Docker's DNS (`resolver 127.0.0.1 valid=10s` + a variable `proxy_pass`).
- **The health check could never pass behind the production settings**, because
  `SECURE_SSL_REDIRECT=True` answered `301` and the probe followed the redirect to a port nothing
  listened on. The stack disables the redirect (it serves plain HTTP; put a TLS terminator in front
  for a real deployment) and the probe now uses `http.client`, which reports the real status.

### Changed

- **Object storage is provider-agnostic and needs no licence or vendor client.** The compose stack
  uses `adobe/s3mock`, the bucket is created by the application itself
  (`manage.py ensure_storage_bucket`, idempotent, with a startup grace period) instead of a separate
  `mc` init container, and `AWS_S3_ADDRESSING_STYLE=path` is set for self-hosted endpoints. MinIO,
  SeaweedFS, Ceph RGW and real AWS S3 work by pointing `AWS_S3_ENDPOINT_URL` at them.
- **The backend image installs no system packages.** `psycopg[binary]` ships its own libpq and the
  health check uses the image's own interpreter, so the build needs no Debian mirror at all.
- **A single `.env` now serves both a local run and the container stack**, and `.env.example` is the
  complete template for both.
- `scripts/verify_stack.sh` exercises the running stack end to end (Nginx → API → PostgreSQL, S3 round
  trip, assignment, realworker task, security spot checks) and is wired into CI as the `compose-stack`
  job, replacing the previous image-only smoke test.

### Verified

- 237 tests pass locally on SQLite (1 PostgreSQL-only test skipped by design); the PostgreSQL CI job
  runs 238 with **no skips**.
- The full stack was brought up with `docker compose up --build -d` and verified through Nginx:
  `/health/` reports `database ok, redis ok`; login, ticket reads, transition catalogue, dashboard and
  assignment work; an attachment uploaded through the API is stored in the S3 bucket under a random
  key and downloads back byte-identically; the Celery worker (a separate process) logs
  `Task apps.notifications.tasks.send_notification ... succeeded: 'sent'` with 25/25 notifications
  dispatched; anonymous requests get 403 and the audit endpoint refuses a project manager.
- Not verified: browser rendering/visual QA (no headless run), and object persistence across a
  container restart with the in-memory S3 mock (use MinIO or another real implementation for that).

## [1.0.0] — 2026-11-15

First complete delivery of the Engineering Issue & Ticket Tracking System: a modular-monolith
backend, a React/TypeScript SPA, container infrastructure, and the documentation set that explains
the decisions behind them.

### Added

**Backend (Django 5.2 LTS, Python 3.14, DRF)**

- Nine bounded contexts: `accounts`, `projects`, `tickets`, `workflows`, `comments`, `attachments`,
  `notifications`, `audit`, `reports`, each with its own models, services, selectors, API and tests.
- Custom email-based user model with four system roles and a project-level role per membership; the
  effective permission is the combination of both (ADR-012).
- Session authentication with CSRF protection for the SPA — no JWT, nothing stored in
  JavaScript-readable storage (ADR-003).
- Ticket aggregate with UUIDv7 primary keys, human-readable per-project keys (`ENG-1042`), labels,
  components, and concurrency-safe key allocation (row lock + unique index + savepoint retry,
  ADR-007).
- Explicit workflow state machine with 10 statuses, 19 declared transitions, role rules, comment and
  assignee guards, and an append-only status timeline (ADR-005).
- Assignment rules (managers assign anyone, engineers claim unassigned tickets, reporters are not
  assignable), with eligibility enforced in the service layer.
- Comments with an edit window and soft delete; private attachments validated by extension, size and
  content type and served only through an authorising download endpoint (ADR-010).
- In-app notifications created transactionally and dispatched through Celery, made idempotent by a
  unique dedup key (ADR-009).
- Append-only audit trail with sanitised metadata, immutable in Python and hardened at the database
  level in the deployment guide (ADR-011).
- Dashboard, workload and recent-activity reports, all permission-scoped in SQL.
- OpenAPI 3 schema (51 paths) with zero warnings, Swagger/ReDoc, and an error envelope shared by
  every endpoint.

**Frontend (React 19, TypeScript, Vite)**

- Thirteen screens: login/register, dashboard, projects, project detail (members, components,
  tickets), ticket list/create/detail, my assignments, team, notifications, reports, profile, plus
  an admin audit view and a 404 page.
- A single HTTP layer that owns credentials, the CSRF header, the error envelope and authenticated
  file downloads; no screen calls `fetch` directly.
- Transition buttons rendered from the API's transition catalogue, so the UI cannot offer a move the
  backend would reject.
- Design tokens with separate status/priority/severity ramps (priority `CRITICAL` and severity
  `CRITICAL` stay visually distinct), responsive from 360 px to 1920 px.

**Infrastructure**

- Dockerfiles for the API (gunicorn, non-root, health check, wait-for-database entrypoint) and for
  the SPA (multi-stage build served by Nginx).
- Docker Compose stack: PostgreSQL 17, Redis 7, MinIO with a private bucket created on first boot,
  the API, a Celery worker, Celery beat, and Nginx as the single origin.
- GitHub Actions CI: lint/schema/migrations, the full test suite against PostgreSQL 17 with no skips
  allowed, the frontend build, and both container images built plus a container health smoke test.

**Documentation**

- `docs/architecture/`: system overview, 16 ADRs, module responsibilities, ERD, workflow
  specification.
- `docs/requirements/`: functional and non-functional requirements, 17 use cases, and the
  assumptions/open questions list.
- `docs/api/`: endpoint reference and the generated OpenAPI schema.
- `docs/development/`: development, testing and deployment guides.
- `docs/learning/`: a phase-by-phase developer learning guide.

### Verification

- 228 tests pass locally on SQLite (1 PostgreSQL-only test skipped by design).
- 229 tests pass against PostgreSQL 17 in CI, **0 skipped**, including the threaded concurrent
  ticket-key test.
- OpenAPI schema generates with zero errors and zero warnings; `ruff` is clean; no pending
  migrations.
- The SPA was exercised against the real backend through the Vite proxy: CSRF, session login,
  authenticated data, transition catalogue, anonymous 403.

### Fixed

- **`FOR UPDATE` across a nullable join.** `transition_ticket()` locked the ticket with
  `select_related("assignee")`, and because `assignee` is nullable PostgreSQL rejected the lock
  (`FOR UPDATE cannot be applied to the nullable side of an outer join`). SQLite ignores the clause,
  so every status transition would have returned HTTP 500 in production while the local suite stayed
  green. Found by the first PostgreSQL CI run; the lock now joins only non-nullable relations.
- **Soft-deleted attachments stayed downloadable.** The `is_deleted` filter existed only on the list
  endpoint, so a deleted file remained reachable through its download URL.
- **Priority ordering was alphabetical.** `?ordering=priority` sorted `CRITICAL` before `LOW`; the
  API now orders by a numeric rank annotation.
- **`member_count` reported 1.** Filtering on a multi-valued relation and counting it in the same
  query reused the join; visibility now uses an `EXISTS` subquery.
- **CI could have reported a failing suite as green.** Piping `pytest` into `tee` without
  `pipefail`; fixed before the pipeline was trustworthy.
- **A documentation file became invalid UTF-8** when a shell tool wrote an em dash in the Windows
  code page. Repaired, and `backend/tools/check_encoding.py` now reports such files.

### Known limitations

- `docker compose up` was not executed end-to-end during delivery (no Docker daemon on the build
  workstation). CI builds both images and boots the API container against PostgreSQL; the full stack,
  MinIO bucket creation in a live run, and Celery against a live Redis remain to be exercised.
- Notifications are in-app only; the delivery seam exists but no email/SMS transport is configured.
- Browser rendering was not visually verified; the bundle and its network path were.

[1.0.0]: https://github.com/ParsaPRF/engineering-issue-tracker/releases/tag/v1.0.0
[1.0.1]: https://github.com/ParsaPRF/engineering-issue-tracker/releases/tag/v1.0.1
[1.0.2]: https://github.com/ParsaPRF/engineering-issue-tracker/releases/tag/v1.0.2
