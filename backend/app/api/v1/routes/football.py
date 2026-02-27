"""
Football API routes — endpoints that call the real v3.football.api-sports.io API.

Endpoints:
  GET  /football/search?q=name         — search players by name
  GET  /football/player/{player_id}    — full profile + multi-season stats
  GET  /football/player/{player_id}/season/{season} — stats for one season
  GET  /football/status                — API configuration status
"""

import logging
from fastapi import APIRouter, Query

from app.schemas.player_schema import PlayerProfile
from app.schemas.football_schema import (
    PlayerSearchResponse,
    PlayerSearchResult,
    FootballAPIStatus,
    LeagueOption,
    TeamInfo,
    SquadPlayer,
    TeamDetailResponse,
)
from app.services import football_api_service
from app.core.config import settings
from app.core.exceptions import AppException

logger = logging.getLogger(__name__)
router = APIRouter()


# ── Top leagues (static list to avoid wasting API quota) ──────────────────
TOP_LEAGUES = [
    LeagueOption(id=39,  name="Premier League",  country="England",  logo="https://media.api-sports.io/football/leagues/39.png"),
    LeagueOption(id=140, name="La Liga",          country="Spain",    logo="https://media.api-sports.io/football/leagues/140.png"),
    LeagueOption(id=135, name="Serie A",          country="Italy",    logo="https://media.api-sports.io/football/leagues/135.png"),
    LeagueOption(id=78,  name="Bundesliga",       country="Germany",  logo="https://media.api-sports.io/football/leagues/78.png"),
    LeagueOption(id=61,  name="Ligue 1",          country="France",   logo="https://media.api-sports.io/football/leagues/61.png"),
    LeagueOption(id=2,   name="UEFA Champions League", country="World", logo="https://media.api-sports.io/football/leagues/2.png"),
    LeagueOption(id=253, name="Major League Soccer", country="USA",   logo="https://media.api-sports.io/football/leagues/253.png"),
    LeagueOption(id=71,  name="Brasileirão",      country="Brazil",   logo="https://media.api-sports.io/football/leagues/71.png"),
]


@router.get(
    "/football/leagues",
    response_model=list[LeagueOption],
    summary="Get available leagues for search",
)
async def get_leagues() -> list[LeagueOption]:
    """Return the list of popular leagues available for player search."""
    return TOP_LEAGUES


@router.get(
    "/football/search",
    response_model=PlayerSearchResponse,
    summary="Search players by name (real API)",
)
async def search_players(
    q: str = Query(..., min_length=3, description="Player name to search"),
    season: int | None = Query(None, description="Season year (e.g. 2024)"),
    league: int = Query(39, description="League ID (required by API-Sports free plan)"),
) -> PlayerSearchResponse:
    """
    Search players by name using the API-Football v3 API.
    A league ID is required — defaults to Premier League (39).
    Returns up to 10 matching players with basic info.
    """
    logger.info("GET /football/search  q=%s  season=%s  league=%d", q, season, league)

    results = await football_api_service.search_players(q, league=league, season=season)

    return PlayerSearchResponse(
        query=q,
        count=len(results),
        results=[PlayerSearchResult(**r) for r in results],
    )


@router.get(
    "/football/player/{player_id}",
    response_model=PlayerProfile,
    summary="Get player profile from real API",
)
async def get_football_player(player_id: int) -> PlayerProfile:
    """
    Fetch a player's full profile + stats across recent seasons
    from the API-Football v3 API.

    This returns data in the same PlayerProfile shape as the local endpoint,
    making it a drop-in replacement for the frontend.
    """
    logger.info("GET /football/player/%d", player_id)
    profile_data = await football_api_service.get_player_stats(player_id)
    return PlayerProfile(**profile_data)


@router.get(
    "/football/player/{player_id}/season/{season}",
    response_model=PlayerProfile,
    summary="Get player stats for a specific season",
)
async def get_football_player_season(player_id: int, season: int) -> PlayerProfile:
    """Fetch a player's stats for a specific season from the real API."""
    logger.info("GET /football/player/%d/season/%d", player_id, season)
    profile_data = await football_api_service.get_player_season(player_id, season)
    return PlayerProfile(**profile_data)


@router.get(
    "/football/status",
    response_model=FootballAPIStatus,
    summary="Football API integration status",
)
async def football_status() -> FootballAPIStatus:
    """Check whether the Football API is configured."""
    return FootballAPIStatus(
        configured=bool(settings.API_FOOTBALL_KEY),
    )


@router.get(
    "/football/team/{team_id}",
    response_model=TeamDetailResponse,
    summary="Get team details and squad",
)
async def get_team_detail(team_id: int) -> TeamDetailResponse:
    """
    Fetch team info and current squad from the API-Football v3 API.
    Returns team details (name, logo, venue, etc.) plus the full squad list.
    """
    logger.info("GET /football/team/%d", team_id)

    try:
        team_data = await football_api_service.get_team_info(team_id)
        squad_data = await football_api_service.get_team_squad(team_id)
    except Exception as exc:
        logger.exception("Error fetching team %d", team_id)
        raise AppException(
            f"Failed to fetch team data: {exc}", status_code=502
        ) from exc

    return TeamDetailResponse(
        team=TeamInfo(**team_data),
        squad=[SquadPlayer(**p) for p in squad_data],
    )
