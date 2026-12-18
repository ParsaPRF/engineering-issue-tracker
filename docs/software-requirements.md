# Software Requirements

**English** · [فارسی](software-requirements.fa.md)

Choose **Local** to run Django and React directly on your computer, or **Docker** to run the full stack in containers. The table shows what to install on your computer for each option.

| Software | Recommended version | Local | Docker |
| --- | --- | :---: | :---: |
| [Git](https://git-scm.com/install/) | Latest stable | ✅ | ✅ |
| [Python](https://www.python.org/downloads/) | 3.12–3.14 | ✅ | — |
| [pip](https://pip.pypa.io/en/stable/installation/) | Compatible with your Python version | ✅ | — |
| [Node.js](https://nodejs.org/en/download) | 24 LTS | ✅ | — |
| [pnpm](https://pnpm.io/installation) | 12.15.0 | ✅ | — |
| [Docker Engine](https://docs.docker.com/engine/install/) or [Docker Desktop](https://docs.docker.com/desktop/) | Latest stable | — | ✅ |
| [Docker Compose](https://docs.docker.com/compose/install/) | v2 or v5 with `up --wait` support | — | ✅ |
| Web browser | Latest stable | ✅ | ✅ |

**Local setup.** The [CI workflow](../.github/workflows/ci.yml) uses Python 3.14 and Node.js 24. The [frontend package manifest](../frontend/package.json) specifies the pnpm version. The default local setup uses SQLite and runs notification tasks inline, so you can skip PostgreSQL and Redis.

**Docker setup.** Docker Desktop includes Compose. If you use Docker Engine on Linux, check that the Compose plugin is available with `docker compose version`. The containers provide the application runtimes, dependencies, and supporting services.

[Continue to Quick start](../README.md#quick-start) · [Go to Docker Compose](../README.md#docker-compose)
