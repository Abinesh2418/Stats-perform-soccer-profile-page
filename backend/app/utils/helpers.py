"""
General-purpose helper utilities.
Keep pure functions here — no side effects, no I/O.
"""

from datetime import date


def compute_age(date_of_birth: str) -> int:
    """
    Compute age in years from an ISO date string (YYYY-MM-DD).
    Returns 0 if the format is bad or date is in the future.
    """
    try:
        dob = date.fromisoformat(date_of_birth)
        today = date.today()
        age = today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))
        return max(age, 0)
    except (ValueError, TypeError):
        return 0
