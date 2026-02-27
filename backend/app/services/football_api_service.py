"""
Football API service — calls the real v3.football.api-sports.io API.

This module is the single point of contact with the external football API.
It handles:
  - Player search by name
  - Player statistics by player ID + season
  - Response mapping to our internal schema shapes
  - Rate-limit awareness (Free plan: 100 req/day)

Docs: https://www.api-football.com/documentation-v3
"""

import logging
from typing import Any

import httpx

from app.core.config import settings
from app.core.exceptions import AppException, BadRequestException, NotFoundException

logger = logging.getLogger(__name__)

# ── Constants ───────────────────────────────────────────────────────────────
API_BASE_URL = "https://v3.football.api-sports.io"
REQUEST_TIMEOUT = 15.0  # seconds


def _get_headers() -> dict[str, str]:
    """Build the auth headers required by API-Sports."""
    key = settings.API_FOOTBALL_KEY
    if not key:
        raise AppException("API_FOOTBALL_KEY is not configured", status_code=500)
    return {
        "x-apisports-key": key,
        "Accept": "application/json",
    }


# ── HTTP helper ─────────────────────────────────────────────────────────────

async def _api_get(endpoint: str, params: dict[str, Any]) -> dict[str, Any]:
    """
    Generic async GET against the API-Sports v3 endpoint.
    Returns the parsed JSON dict, or raises on error.
    """
    url = f"{API_BASE_URL}/{endpoint}"
    headers = _get_headers()

    logger.info("API-Sports GET %s  params=%s", endpoint, params)

    async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT) as client:
        resp = await client.get(url, headers=headers, params=params)

    if resp.status_code != 200:
        logger.error("API-Sports HTTP %d: %s", resp.status_code, resp.text[:300])
        raise AppException(
            f"Football API returned HTTP {resp.status_code}",
            status_code=502,
        )

    data = resp.json()

    # API-Sports wraps errors inside {"errors": {...}} even on 200
    errors = data.get("errors")
    if errors:
        # errors can be a dict or list
        if isinstance(errors, dict) and errors:
            error_msg = next(iter(errors.values()), "Unknown API error")
            logger.error("API-Sports error: %s", error_msg)
            raise AppException(f"Football API error: {error_msg}", status_code=502)
        if isinstance(errors, list) and errors:
            logger.error("API-Sports error list: %s", errors)
            raise AppException(f"Football API error: {errors[0]}", status_code=502)

    return data


# ── Public service functions ────────────────────────────────────────────────

async def search_players(name: str, league: int | None = None, season: int | None = None) -> list[dict[str, Any]]:
    """
    Search players by name.

    API endpoint: GET /players?search={name}&league={league}&season={season}
    IMPORTANT: API-Sports FREE plan **requires** league (or team) alongside search.
    If no league is given we default to the top-5 European leagues and fan out
    but to save quota we only query one league at a time (caller should provide it).

    Returns a list of simplified player dicts for the frontend search dropdown.
    """
    if not name or len(name.strip()) < 3:
        raise BadRequestException("Search query must be at least 3 characters")

    if season is None:
        season = 2024  # Current season

    # League is required by the API — default to Premier League (39)
    if league is None:
        league = 39

    params: dict[str, Any] = {"search": name.strip(), "season": season, "league": league}

    data = await _api_get("players", params)
    response_list = data.get("response", [])

    results: list[dict[str, Any]] = []
    for item in response_list[:10]:  # Limit to 10 results
        player_info = item.get("player", {})
        stats_list = item.get("statistics", [])
        current_team = stats_list[0].get("team", {}) if stats_list else {}

        results.append({
            "player_id": str(player_info.get("id", "")),
            "name": player_info.get("name", "Unknown"),
            "firstname": player_info.get("firstname", ""),
            "lastname": player_info.get("lastname", ""),
            "age": player_info.get("age"),
            "nationality": player_info.get("nationality", ""),
            "photo": player_info.get("photo", ""),
            "current_team": current_team.get("name", ""),
            "current_team_id": str(current_team.get("id", "")),
            "current_team_logo": current_team.get("logo", ""),
        })

    logger.info("Player search '%s' returned %d results", name, len(results))
    return results


async def get_player_stats(player_id: int, season: int | None = None) -> dict[str, Any]:
    """
    Fetch full player profile + stats for a given player ID.
    If season is provided, fetches that specific season.
    Otherwise fetches recent seasons (2022-2024).

    Returns data shaped to match our PlayerProfile schema.
    """
    seasons_to_fetch = [season] if season else [2024, 2023, 2022]
    all_season_stats: list[dict[str, Any]] = []
    player_info: dict[str, Any] = {}

    for s in seasons_to_fetch:
        data = await _api_get("players", {"id": player_id, "season": s})
        response_list = data.get("response", [])

        if not response_list:
            logger.warning("No data for player %d season %d", player_id, s)
            continue

        item = response_list[0]
        if not player_info:
            player_info = item.get("player", {})

        stats_list = item.get("statistics", [])
        for stat_block in stats_list:
            mapped = _map_season_stats(stat_block, s)
            if mapped:
                all_season_stats.append(mapped)

    # Merge duplicate season+team entries (player can appear in multiple
    # competitions for the same team in one season — league, cup, UCL, etc.)
    all_season_stats = _merge_season_stats(all_season_stats)

    if not player_info:
        raise NotFoundException(f"Player with id '{player_id}' not found on API-Sports")

    # Build our PlayerProfile shape
    current_team = _extract_current_team(all_season_stats)

    # Position: prefer top-level player.position, fallback to games.position from stats
    raw_position = player_info.get("position")
    if not raw_position:
        raw_position = _extract_position_from_stats(all_season_stats)

    profile = {
        "player_id": str(player_info.get("id", "")),
        "name": player_info.get("name", "Unknown"),
        "nationality": player_info.get("nationality", ""),
        "date_of_birth": player_info.get("birth", {}).get("date", "1990-01-01"),
        "position": _map_position(raw_position),
        "current_team_id": current_team.get("team_id", ""),
        "current_team_name": current_team.get("team_name", ""),
        "headshot_url": player_info.get("photo", ""),
        "seasons": all_season_stats,
    }

    logger.info(
        "Fetched player %s (%s) with %d season records",
        profile["name"], profile["player_id"], len(all_season_stats),
    )
    return profile


async def get_player_season(player_id: int, season: int) -> dict[str, Any]:
    """Convenience: fetch stats for one specific season."""
    return await get_player_stats(player_id, season=season)


# ── Private mappers ─────────────────────────────────────────────────────────

def _map_season_stats(stat_block: dict[str, Any], season: int) -> dict[str, Any] | None:
    """
    Map a single API-Sports statistics block to our SeasonStats shape.

    API-Sports structure:
    {
        "team": {"id": 85, "name": "Paris Saint Germain", "logo": "..."},
        "league": {"id": 61, "name": "Ligue 1", ...},
        "games": {"appearences": 30, "minutes": 2500, ...},
        "goals": {"total": 15, "assists": 7, ...},
        "shots": {"total": 80, ...},
        "cards": {"yellow": 3, "red": 0, ...},
        ...
    }
    """
    team = stat_block.get("team", {})
    games = stat_block.get("games", {})
    goals = stat_block.get("goals", {})
    shots = stat_block.get("shots", {})
    cards = stat_block.get("cards", {})

    # Skip entries with no appearance data
    appearances = games.get("appearences") or 0  # Note: API typo "appearences"
    if appearances == 0 and (games.get("minutes") or 0) == 0:
        return None

    season_label = f"{season}-{str(season + 1)[-2:]}"

    return {
        "season": season_label,
        "team_id": str(team.get("id", "")),
        "team_name": team.get("name", "Unknown"),
        "appearances": appearances,
        "goals": goals.get("total") or 0,
        "assists": goals.get("assists") or 0,
        "yellow_cards": cards.get("yellow") or 0,
        "red_cards": cards.get("red") or 0,
        "minutes": games.get("minutes") or 0,
        "shots": shots.get("total") or 0,
        "xg": None,  # xG not directly available in free tier
        "_position": games.get("position"),  # used as fallback for player position
    }


def _extract_current_team(season_stats: list[dict[str, Any]]) -> dict[str, str]:
    """Get the most recent team from season stats."""
    if not season_stats:
        return {"team_id": "", "team_name": "Unknown"}
    # Seasons are in descending order (most recent first)
    latest = season_stats[0]
    return {
        "team_id": latest.get("team_id", ""),
        "team_name": latest.get("team_name", "Unknown"),
    }


def _extract_position_from_stats(season_stats: list[dict[str, Any]]) -> str | None:
    """Extract player position from the stats blocks as a fallback."""
    for s in season_stats:
        pos = s.get("_position")
        if pos:
            return pos
    return None


def _map_position(api_position: str | None) -> str:
    """Map API-Sports position to our simpler labels."""
    if not api_position:
        return "Unknown"
    mapping = {
        "Attacker": "Forward",
        "Midfielder": "Midfielder",
        "Defender": "Defender",
        "Goalkeeper": "Goalkeeper",
    }
    return mapping.get(api_position, api_position)


def _merge_season_stats(stats: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """
    Merge multiple stat entries that share the same season into ONE row.

    A player may have multiple stat blocks per season from:
      - Different competitions (league, cup, Champions League)
      - Different teams (transfer mid-season, national team, etc.)

    We sum all numeric fields and keep the team info from the entry
    with the most minutes played (i.e. the player's primary club).
    """
    ADDITIVE_FIELDS = [
        "appearances", "goals", "assists",
        "yellow_cards", "red_cards", "minutes", "shots",
    ]

    merged: dict[str, dict[str, Any]] = {}
    # Track which team had the most minutes for each season
    best_minutes: dict[str, int] = {}

    for s in stats:
        key = s["season"]  # merge by season only — one row per season
        entry_minutes = s.get("minutes", 0) or 0

        if key not in merged:
            merged[key] = dict(s)  # shallow copy
            best_minutes[key] = entry_minutes
        else:
            existing = merged[key]
            for field in ADDITIVE_FIELDS:
                existing[field] = existing.get(field, 0) + (s.get(field, 0) or 0)
            # Keep team info from whichever entry has the most minutes
            if entry_minutes > best_minutes[key]:
                existing["team_id"] = s["team_id"]
                existing["team_name"] = s["team_name"]
                best_minutes[key] = entry_minutes

    return list(merged.values())


# ── Team endpoints ──────────────────────────────────────────────────────────

async def get_team_info(team_id: int) -> dict[str, Any]:
    """
    Fetch team details from the API-Sports `/teams` endpoint.

    Returns: {
      team_id, name, code, country, founded, logo,
      venue_name, venue_city, venue_capacity, venue_image
    }
    """
    data = await _api_get("teams", {"id": team_id})
    response_list = data.get("response", [])

    if not response_list:
        raise NotFoundException(f"Team with id '{team_id}' not found on API-Sports")

    item = response_list[0]
    team = item.get("team", {})
    venue = item.get("venue", {})

    return {
        "team_id": str(team.get("id", "")),
        "name": team.get("name", "Unknown"),
        "code": team.get("code", ""),
        "country": team.get("country", ""),
        "founded": team.get("founded"),
        "logo": team.get("logo", ""),
        "venue_name": venue.get("name", ""),
        "venue_city": venue.get("city", ""),
        "venue_capacity": venue.get("capacity"),
        "venue_image": venue.get("image", ""),
    }


async def get_team_squad(team_id: int) -> list[dict[str, Any]]:
    """
    Fetch the current squad for a team from API-Sports `/players/squads`.

    Returns a list of player dicts: { player_id, name, age, number, position, photo }
    """
    data = await _api_get("players/squads", {"team": team_id})
    response_list = data.get("response", [])

    if not response_list:
        return []

    players_raw = response_list[0].get("players", [])
    squad: list[dict[str, Any]] = []

    for p in players_raw:
        squad.append({
            "player_id": str(p.get("id", "")),
            "name": p.get("name", "Unknown"),
            "age": p.get("age"),
            "number": p.get("number"),
            "position": _map_position(p.get("position")),
            "photo": p.get("photo", ""),
        })

    logger.info("Fetched squad for team %d: %d players", team_id, len(squad))
    return squad
