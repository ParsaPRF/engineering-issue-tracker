"""``manage.py serve_spa`` — the API and the built SPA from one process, one command.

``runserver`` alone answers only the backend: while you develop, the SPA is served by Vite, and in the
deployed stack by Nginx (ADR-014). That split is right, but a demo, a screenshot or a manual check
should not need a second terminal — and an environment variable typed before `manage.py` is easy to
forget. This command is that convenience: one command, one port, both halves.

It changes no deployment behaviour. For the life of the process it points ``ROOT_URLCONF`` at
``config.spa_urls`` (which appends the SPA to ``config.urls``) and restores it afterwards; the
production settings never reach this code path, and ``SERVE_SPA_FROM_DIST=True`` in ``.env`` remains
the equivalent route for people who prefer to stay on plain ``runserver``. ``common/spa.py`` explains
why serving static files from Django stays a development-only idea here.

Lives next to ``seed_demo`` because that is where the project's development and demo commands already
are; there is no separate tooling app to hang it on.
"""

from __future__ import annotations

from pathlib import Path

from django.conf import settings
from django.core.management import call_command
from django.core.management.base import BaseCommand, CommandError

SPA_URL_CONF = "config.spa_urls"
DEFAULT_ADDRPORT = "127.0.0.1:8000"


class Command(BaseCommand):
    help = (
        "Serve the built SPA (frontend/dist) and the API from one runserver process. "
        "Development only; requires `pnpm build` first."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "addrport",
            nargs="?",
            default=DEFAULT_ADDRPORT,
            help=f"Optional port or address:port for the server (default: {DEFAULT_ADDRPORT}).",
        )
        parser.add_argument(
            "--noreload",
            action="store_true",
            help="Disable the auto-reloader (useful when another watcher already owns the console).",
        )

    def handle(self, *args, **options):
        dist_dir = Path(settings.FRONTEND_DIST_DIR)
        index = dist_dir / "index.html"
        if not index.is_file():
            # A bare 404 from the catch-all would look like a routing bug; say what is missing.
            raise CommandError(
                f"No built SPA at {index}.\n"
                "Build it first:\n"
                "  cd frontend\n"
                "  pnpm install\n"
                "  pnpm build\n"
                "Then run this command again."
            )

        previous_urlconf = settings.ROOT_URLCONF
        settings.ROOT_URLCONF = SPA_URL_CONF
        try:
            self.stdout.write(
                f"Serving the built SPA from {dist_dir} and the API on "
                f"http://{options['addrport']}/ (development only)."
            )
            call_command(
                "runserver",
                options["addrport"],
                use_reloader=not options["noreload"],
            )
        finally:
            # The reloader child re-runs this command, so it sets the switch again on its own.
            settings.ROOT_URLCONF = previous_urlconf
