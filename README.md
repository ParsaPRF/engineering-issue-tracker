# Engineering Issue Tracker

**English** · [فارسی](README.fa.md)

[![CI](https://github.com/ParsaPRF/engineering-issue-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/ParsaPRF/engineering-issue-tracker/actions/workflows/ci.yml)
[![Django](https://img.shields.io/badge/Django-5.2_LTS-092E20)](backend/requirements/base.txt)
[![React](https://img.shields.io/badge/React-19-087EA4)](frontend/package.json)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6)](frontend/tsconfig.json)
[![License](https://img.shields.io/badge/License-MIT-2563EB)](LICENSE)

Engineering Issue Tracker helps teams track bugs, tasks, features, change requests, and support requests across projects. Each ticket gets a unique key such as `ENG-1`. Its timeline shows who started work, requested changes, or verified the fix.

[Software Requirements](docs/software-requirements.md) · [Quick start](#quick-start) · [Try the demo](#try-the-demo) · [Ticket lifecycle](#ticket-lifecycle) · [Architecture](#architecture) · [Docker Compose](#docker-compose) · [API](#api) · [Testing](#testing)

![Manager dashboard showing six open tickets, one blocked ticket, and work grouped by priority, severity, and status](docs/screenshots/dashboard.png)

Use the top bar to switch between English and Persian (right-to-left) and choose a light, dark, or system theme. Your browser remembers both settings. [Preview the Persian dashboard in dark mode](docs/screenshots/dashboard-fa-dark.png)

## What you can do

- **Triage incoming work.** Set priority for scheduling and severity for technical impact. Group tickets by component and label.
- **Find work that needs attention.** Filter by project, assignee, or status, then sort by due date. Use **My assignments** for your own workload.
- **Keep the discussion with the issue.** Add comments and private attachments, receive in-app notifications, and follow status changes on the timeline.
- **Review delivery.** Compare workloads across engineers, spot blocked or unassigned tickets, and trace changes in the audit log.

<details>
<summary>View the ticket queue and the history of a checkout bug</summary>

### Ticket queue

![Ticket list with filters for overdue, unassigned, and open work in the Engineering Platform project](docs/screenshots/tickets.png)

### Ticket history

![ENG-1 showing reproduction steps, the assigned engineer, available actions, and the timeline from New to In progress](docs/screenshots/detail.png)

</details>

## Quick start

Check the [Software Requirements](docs/software-requirements.md) for your setup. Clone the repository, then follow the local steps below or skip to [Docker Compose](#docker-compose).

```bash
git clone https://github.com/ParsaPRF/engineering-issue-tracker.git
cd engineering-issue-tracker
```

**Terminal 1 — Django**

Start in the repository root. The following setup uses SQLite, local file storage, and inline notification tasks. It needs no separate database or Redis server.

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements/development.txt
export CELERY_TASK_ALWAYS_EAGER=True
python manage.py migrate
python manage.py seed_demo
python manage.py runserver
```

On Windows PowerShell, replace the activation command with `.\.venv\Scripts\Activate.ps1` and the export command with `$env:CELERY_TASK_ALWAYS_EAGER = "True"`. To keep the setting across sessions, put `CELERY_TASK_ALWAYS_EAGER=True` in a local `.env` file at the repository root.

**Terminal 2 — React**

Start in the repository root again. Vite forwards API and media requests to Django on port 8000.

```bash
cd frontend
pnpm install --frozen-lockfile
pnpm dev
```

> [!TIP]
> For consistent frontend builds, use the pnpm version specified in the `packageManager` field of [frontend/package.json](frontend/package.json). The `--frozen-lockfile` flag installs the dependency versions recorded in [pnpm-lock.yaml](frontend/pnpm-lock.yaml) and stops the installation if the lockfile needs updating.

Open [the app](http://127.0.0.1:5173) and sign in with a demo account. On Windows, after installing both sets of dependencies, you can start both servers from the root with `pwsh -File scripts/dev.ps1` on subsequent runs.

## Try the demo

The [demo command](backend/apps/accounts/management/commands/seed_demo.py) prints the sign-in details and creates the **Engineering Platform** project. Use these accounts only in a local demo. Skip `seed_demo` if you want an empty database.

1. Sign in as `engineer@example.com` and open **My assignments**. Find **ENG-1**, a checkout error triggered by an expired coupon.
2. Open **Timeline** to see who accepted the report. Choose **Send to review**, then **Apply**.
3. Sign out and sign in as `manager@example.com`, open **Tickets**, and select **ENG-1**. Choose **Request changes** to return it to the engineer or **Verify and resolve** to accept the fix. Confirm with **Apply**.

## Roles and permissions

A system role governs access across the installation. Membership determines what a user can do in a particular project. For example, a manager in one project can be a reporter in another.

| Role | Scope | Typical actions |
| --- | --- | --- |
| Administrator | System | Manage users and roles, view all projects, and oversee activity. |
| Project manager | Project | Manage members, triage reports, assign tickets, verify fixes, and close tickets. |
| Engineer | Project | Take unassigned work, report blockers, and submit changes for review. |
| Reporter | Project | File tickets, discuss findings, and reopen an issue if the fix fails. |

See the [project permission rules](backend/apps/projects/permissions.py) for the checks behind each action.

## Ticket lifecycle

The API tells the interface which actions are available for the current ticket and user. This diagram shows the usual review path and common exceptions.

![Ticket lifecycle from new through triage, work, review, resolution and closure, with paths for blockers, changes, reopening, rejection and duplicates](docs/diagrams/ticket-lifecycle.png)

Starting work requires an assignee. Blocking, rejecting, marking a duplicate, or reopening a ticket requires a comment. A manager can also resolve work directly when verification happened outside the review queue. The [transition table](backend/apps/workflows/state_machine.py) lists every permitted move and its conditions.

## Architecture

The backend is a modular monolith. Nine Django apps share one database and expose a versioned REST API. The React client uses TypeScript, React Router, and TanStack Query. In the [Compose stack](docker-compose.yml), Nginx serves the built client and forwards API requests to Gunicorn.

![React connects through Nginx to Django, which uses S3Mock, PostgreSQL and Redis. Celery Beat schedules work through Redis for the Celery worker.](docs/diagrams/architecture.png)

| Directory | Contents |
| --- | --- |
| [backend/apps](backend/apps) | Accounts, projects, tickets, workflows, comments, attachments, notifications, audit, and reports |
| [backend/config](backend/config) | Django settings, URL routing, and Celery configuration |
| [frontend/src](frontend/src) | React pages, shared components, and API clients |
| [docker](docker) | Dockerfiles, entrypoint, and Nginx configuration |
| [scripts](scripts) | Development launchers and stack verification |

## Docker Compose

> [!WARNING]
> **Ubuntu users:** If Docker and a compatible Compose plugin are already working, skip the package removal step.
>
> If you're installing Docker Engine from Docker's official repository, first check for conflicting packages such as `docker.io`, `docker-compose`, `docker-compose-v2`, `docker-doc`, `docker-buildx`, `podman-docker`, `containerd`, and `runc`. Follow the [official Docker installation guide](https://docs.docker.com/engine/install/ubuntu/#uninstall-old-versions) to remove any conflicts before installing Docker Engine.

> [!TIP]
> Before starting the application, verify that Docker Engine is running and Docker Compose is available. The startup command below requires support for `docker compose up --wait`.
>
> ```bash
> docker version
> docker compose version
> ```

From the root of a fresh clone, copy [the environment template](.env.example) to `.env` with `cp .env.example .env`. If you already have a local `.env`, merge the required settings into it.

Set a random `DJANGO_SECRET_KEY` of at least 32 characters and replace the example values for `POSTGRES_PASSWORD`, `AWS_ACCESS_KEY_ID`, and `AWS_SECRET_ACCESS_KEY`. Keep `.env` out of version control.

```bash
docker compose up --build --wait
docker compose exec backend python manage.py migrate
docker compose exec backend python manage.py createsuperuser
```

Open [the app](http://localhost:8080) or [Swagger UI](http://localhost:8080/api/docs/). To run the demo locally, use `docker compose exec backend python manage.py seed_demo`. Stop the stack with `docker compose down`.

> [!IMPORTANT]
> The bundled stack serves HTTP and uses S3Mock for local testing. Attachments can disappear when the storage container is recreated. For a live deployment, configure HTTPS and persistent S3-compatible storage.

## API

The REST API lives under `/api/v1/` and uses Django sessions with CSRF protection. With the local Django server running, explore [Swagger UI](http://127.0.0.1:8000/api/docs/), [ReDoc](http://127.0.0.1:8000/api/redoc/), or the [OpenAPI schema](http://127.0.0.1:8000/api/schema/).

For a quick check without signing in, run `curl http://127.0.0.1:8000/health/`.

## Testing

From `backend/` with the virtual environment active, run the following checks.

```bash
pytest -q
ruff check apps common config tests
python manage.py check
python manage.py makemigrations --check --dry-run
python manage.py spectacular --file schema.yml --fail-on-warn
```

SQLite skips the concurrent ticket-key allocation test. With a configured PostgreSQL test database, run `DB_ENGINE=postgres pytest -m postgres` to exercise it.

From `frontend/`, run `pnpm build` to type-check the client and build the production bundle. The [CI workflow](https://github.com/ParsaPRF/engineering-issue-tracker/actions/workflows/ci.yml) also runs the backend suite against PostgreSQL and verifies the Compose stack.

## Documentation and license

- [Persian user and setup manual (PDF)](docs/manual/manual-fa.pdf) · [Editable source](docs/manual/manual.html) · [Rebuild instructions](docs/manual/README.md)
- [Changelog](CHANGELOG.md)
- [MIT license](LICENSE)
