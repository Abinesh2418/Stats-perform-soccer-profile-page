"""
AI service — dual-mode implementation (placeholder + OpenAI).

This module computes player insights using either:
  A) Simple deterministic logic (placeholder mode — no API key needed)
  B) OpenAI GPT for natural-language narrative (when OPENAI_API_KEY is set)

The route layer calls `process()` and never knows which mode ran.
To swap AI providers, only this file needs to change.

Current insights:
  1. career_totals — sum of numeric stats across all seasons
  2. career_best_season — season with max goals (ties → most recent)
  3. goals_per_90 — per-90-minute goal rate for each season
  4. ai_narrative — GPT-generated scouting report (OpenAI mode only)
"""

import logging
from typing import Any

from app.core.config import settings
from app.core.exceptions import AIServiceException, BadRequestException

logger = logging.getLogger(__name__)

# ── Numeric stat fields we aggregate ────────────────────────────────────────
NUMERIC_FIELDS = [
    "appearances", "goals", "assists",
    "yellow_cards", "red_cards", "minutes",
    "shots",
]

# ── OpenAI client (lazy-loaded) ─────────────────────────────────────────────
_openai_client = None


def _get_openai_client():
    """Lazy-init the OpenAI client so the app works without the key."""
    global _openai_client
    if _openai_client is None:
        try:
            from openai import OpenAI
            _openai_client = OpenAI(api_key=settings.OPENAI_API_KEY)
            logger.info("OpenAI client initialized successfully")
        except Exception as exc:
            logger.warning("Failed to init OpenAI client: %s", exc)
            _openai_client = None
    return _openai_client


def process(payload: dict[str, Any]) -> dict[str, Any]:
    """
    Main entry point called by the /process route.
    Dispatches to the correct handler based on `type` (passed at route level).

    Returns a dict with an `insights` key and a human-readable `message`.
    """
    request_type = payload.get("type", "")
    data = payload.get("payload", {})

    if request_type == "player_insights":
        return _compute_player_insights(data)

    # Unknown type — return a helpful error
    raise BadRequestException(f"Unknown processing type: '{request_type}'")


# ── Private helpers ─────────────────────────────────────────────────────────

def _compute_player_insights(data: dict[str, Any]) -> dict[str, Any]:
    """
    Given { player_id, seasons: [...] }, compute career totals,
    best season, and per-90 stats.
    """
    seasons: list[dict[str, Any]] = data.get("seasons", [])
    if not seasons:
        logger.warning("No season data provided for insights")
        return {
            "insights": {},
            "message": "No season data available to generate insights.",
        }

    try:
        career_totals = _aggregate_totals(seasons)
        best_season = _find_best_season(seasons)
        per_90 = _compute_per_90(seasons)

        insights: dict[str, Any] = {
            "career_totals": career_totals,
            "career_best_season": best_season,
            "per_90_stats": per_90,
        }

        # Build a human-friendly summary (deterministic fallback)
        best_label = best_season.get("season", "N/A")
        best_goals = best_season.get("goals", 0)
        message = (
            f"Career best season: {best_label} — {best_goals} goals. "
            f"Career totals: {career_totals.get('goals', 0)} goals, "
            f"{career_totals.get('assists', 0)} assists in "
            f"{career_totals.get('appearances', 0)} appearances."
        )

        # Try to generate an AI narrative (OpenAI GPT) — falls back to deterministic
        ai_narrative = _generate_ai_narrative(data, career_totals, best_season, per_90)
        if ai_narrative:
            insights["ai_narrative"] = ai_narrative
            message = ai_narrative  # Use GPT narrative as the primary message

        logger.info("Insights computed successfully")
        return {"insights": insights, "message": message}

    except Exception as exc:
        logger.exception("Error computing player insights")
        raise AIServiceException(f"Failed to compute insights: {exc}") from exc


def _aggregate_totals(seasons: list[dict[str, Any]]) -> dict[str, Any]:
    """Sum all numeric stat fields across seasons."""
    totals: dict[str, Any] = {}
    for field in NUMERIC_FIELDS:
        totals[field] = sum(s.get(field, 0) for s in seasons)
    # xG is optional — only sum if at least one season has it
    xg_values = [s["xg"] for s in seasons if s.get("xg") is not None]
    if xg_values:
        totals["xg"] = round(sum(xg_values), 2)
    return totals


def _find_best_season(seasons: list[dict[str, Any]]) -> dict[str, Any]:
    """
    Find the season with the most goals.
    Tie-breaker: most recent season (lexicographic descending on season label).
    """
    if not seasons:
        return {}

    # Sort by goals descending, then by season label descending (most recent)
    sorted_seasons = sorted(
        seasons,
        key=lambda s: (s.get("goals", 0), s.get("season", "")),
        reverse=True,
    )
    best = sorted_seasons[0]

    caveats = []
    # Flag if any season has zero minutes (data might be incomplete)
    if any(s.get("minutes", 0) == 0 for s in seasons):
        caveats.append("Some seasons have missing minutes data — comparison may be incomplete.")

    return {
        "season": best.get("season", "N/A"),
        "goals": best.get("goals", 0),
        "assists": best.get("assists", 0),
        "appearances": best.get("appearances", 0),
        "caveats": caveats,
    }


def _compute_per_90(seasons: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """
    Compute goals_per_90 for each season where minutes > 0.
    Formula: (goals / minutes) * 90
    """
    results: list[dict[str, Any]] = []
    for s in seasons:
        minutes = s.get("minutes", 0)
        if minutes > 0:
            goals_per_90 = round((s.get("goals", 0) / minutes) * 90, 2)
            results.append({
                "season": s.get("season", "N/A"),
                "goals_per_90": goals_per_90,
                "minutes": minutes,
            })
        else:
            results.append({
                "season": s.get("season", "N/A"),
                "goals_per_90": None,
                "minutes": 0,
                "note": "Minutes data unavailable",
            })
    return results


# ── OpenAI Integration ──────────────────────────────────────────────────────

def _generate_ai_narrative(
    data: dict[str, Any],
    career_totals: dict[str, Any],
    best_season: dict[str, Any],
    per_90: list[dict[str, Any]],
) -> str | None:
    """
    Call OpenAI GPT to generate a natural-language scouting report.
    Returns None if the API key is missing or the call fails,
    so the caller can fall back to the deterministic summary.

    Model: gpt-4o-mini (fast, cheap, good for structured summaries).
    Swap to gpt-4o or gpt-4-turbo for richer analysis.
    """
    if not settings.OPENAI_API_KEY:
        logger.info("No OPENAI_API_KEY — skipping AI narrative")
        return None

    client = _get_openai_client()
    if client is None:
        return None

    # Build structured prompt with real data
    player_id = data.get("player_id", "unknown")
    seasons = data.get("seasons", [])
    season_summary = "\n".join(
        f"  {s.get('season')}: {s.get('goals')}G {s.get('assists')}A "
        f"{s.get('appearances')} apps, {s.get('minutes')} min, "
        f"xG={s.get('xg', 'N/A')}"
        for s in seasons
    )

    prompt = f"""You are a professional football (soccer) analyst.
Given the following player statistics, write a concise 3-4 sentence scouting insight.
Include: trajectory trend (improving/declining), standout season, and a per-90 observation.
Be specific with numbers. Use a professional but engaging tone.

Player ID: {player_id}
Season-by-season:
{season_summary}

Career totals: {career_totals}
Best season: {best_season}
Per-90 stats: {per_90}
"""

    try:
        logger.info("Calling OpenAI GPT for player narrative...")
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": "You are a football analytics expert. Keep responses concise (3-4 sentences max)."},
                {"role": "user", "content": prompt},
            ],
            max_tokens=250,
            temperature=0.7,
        )
        narrative = response.choices[0].message.content.strip()
        logger.info("OpenAI narrative generated (%d chars)", len(narrative))
        return narrative

    except Exception as exc:
        logger.warning("OpenAI call failed (falling back to deterministic): %s", exc)
        return None

