"""Allocate ticket keys from a per-project counter (ADR-007).

PostgreSQL locks the counter row until the transaction ends. The unique index on
Ticket.key catches collisions even without row locks. Retries can leave gaps.
"""

from __future__ import annotations

import logging
from collections.abc import Callable

from django.conf import settings
from django.db import IntegrityError, transaction

from apps.tickets.models import Ticket, TicketKeySequence
from common.exceptions import InvariantViolation

logger = logging.getLogger(__name__)


def build_ticket_key(project, number: int) -> str:
    """``(project ENG, 1042) -> "ENG-1042"``. The only place the format is defined."""
    return f"{project.key}-{number}"


def _next_number(project) -> int:
    """Lock the project's counter, increment it, and return the new value."""
    sequence, _created = TicketKeySequence.objects.select_for_update().get_or_create(project=project)
    sequence.last_number += 1
    sequence.save(update_fields=["last_number", "updated_at"])
    return sequence.last_number


def allocate_ticket_key(project) -> str:
    """Return the next unused key for ``project``.

    Retries past any number whose key already exists, which keeps the counter and the data
    consistent even if a row was inserted by hand.
    """
    attempts = max(1, int(getattr(settings, "TICKET_KEY_MAX_RETRIES", 5)))

    with transaction.atomic():
        for _ in range(attempts):
            candidate = build_ticket_key(project, _next_number(project))
            if not Ticket.objects.filter(key=candidate).exists():
                return candidate
            logger.warning("Ticket key %s already exists; advancing the counter.", candidate)

    raise InvariantViolation(
        "Could not allocate a unique ticket key. Please retry.",
        code="ticket_key_allocation_failed",
        status_code=409,
    )


def create_with_allocated_key(*, project, build: Callable[[str], Ticket]) -> Ticket:
    """Create a ticket, allocating its key and surviving a lost race.

    ``build(key)`` must construct and save the ticket using the given key. It is called inside its
    own atomic block on every attempt, so a failed insert rolls back to a savepoint and the outer
    transaction stays usable — the detail that makes retrying possible at all.
    """
    attempts = max(1, int(getattr(settings, "TICKET_KEY_MAX_RETRIES", 5)))

    for attempt in range(1, attempts + 1):
        key = allocate_ticket_key(project)
        try:
            with transaction.atomic():
                return build(key)
        except IntegrityError:
            # Distinguish "somebody else took this key in the meantime" (retry) from any other
            # constraint violation (re-raise: it is a bug, not a race).
            if not Ticket.objects.filter(key=key).exists():
                raise
            logger.warning("Lost a ticket-key race for %s (attempt %s/%s).", key, attempt, attempts)

    raise InvariantViolation(
        "Could not allocate a unique ticket key. Please retry.",
        code="ticket_key_allocation_failed",
        status_code=409,
    )
