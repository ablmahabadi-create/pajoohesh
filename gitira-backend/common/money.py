"""Money helpers.

Principles (spec §6.7 / §27):
* Decimal only, never float.
* A real zero is distinct from "not announced" (``None``).
* Amounts in different currencies must never be silently compared or converted.
"""

from __future__ import annotations

from decimal import Decimal, InvalidOperation

ZERO = Decimal("0")

# Currencies that must never be treated as one another.
IRR = "IRR"
IRT = "IRT"
USD = "USD"
EUR = "EUR"

EQUIVALENT_IRAN_CURRENCIES = {IRR, IRT}


def to_decimal(value) -> Decimal | None:
    """Convert a value to Decimal, returning None for blank/unknown values."""
    if value is None:
        return None
    if isinstance(value, Decimal):
        return value
    text = str(value).strip().replace(",", "")
    if text == "":
        return None
    try:
        return Decimal(text)
    except (InvalidOperation, ValueError):
        return None


def is_announced(value) -> bool:
    """True only when an amount was actually announced (including a real zero)."""
    return to_decimal(value) is not None


def is_real_zero(value) -> bool:
    amount = to_decimal(value)
    return amount is not None and amount == ZERO


def currencies_comparable(currency_a: str | None, currency_b: str | None) -> bool:
    if not currency_a or not currency_b:
        return False
    a, b = currency_a.upper(), currency_b.upper()
    return a == b


def compare_amounts(amount_a, currency_a, amount_b, currency_b) -> str:
    """Return 'lower' | 'equal' | 'higher' | 'needs_review'.

    Never invents an FX rate; incompatible currencies yield ``needs_review``.
    """
    a = to_decimal(amount_a)
    b = to_decimal(amount_b)
    if a is None or b is None:
        return "needs_review"
    if not currencies_comparable(currency_a, currency_b):
        return "needs_review"
    if a < b:
        return "lower"
    if a > b:
        return "higher"
    return "equal"


def format_amount(amount, currency: str | None) -> str | None:
    value = to_decimal(amount)
    if value is None:
        return None
    if currency:
        return f"{value} {currency}"
    return str(value)
