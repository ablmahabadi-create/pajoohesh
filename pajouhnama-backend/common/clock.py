"""Injectable test clock.

Relative test data (deadlines one week from "now") must not silently expire
because wall-clock time moved. Tests can therefore install a fixed clock:

    with clock.override_now(fixed_moment):
        ...

Production code must call ``clock.now()`` instead of ``django.utils.timezone.now()``
whenever "now" influences dates or status computation.
"""

from __future__ import annotations

import contextlib
from datetime import datetime

from django.utils import timezone

_override: datetime | None = None


def now() -> datetime:
    if _override is not None:
        return _override
    return timezone.now()


def today():
    return now().date()


def is_overridden() -> bool:
    return _override is not None


def set_now(value: datetime) -> None:
    global _override
    if timezone.is_naive(value):
        value = timezone.make_aware(value, timezone.get_current_timezone())
    _override = value


def clear() -> None:
    global _override
    _override = None


@contextlib.contextmanager
def override_now(value: datetime):
    global _override
    previous = _override
    set_now(value)
    try:
        yield value
    finally:
        _override = previous
