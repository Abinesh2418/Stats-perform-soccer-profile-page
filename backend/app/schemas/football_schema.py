"""
Schemas for the football API integration endpoints.
These models define search results and other football-specific responses.
"""

from pydantic import BaseModel, Field


class PlayerSearchResult(BaseModel):
    """Single search result from player search."""
    player_id: str
    name: str
    firstname: str = ""
    lastname: str = ""
    age: int | None = None
    nationality: str = ""
    photo: str = ""
    current_team: str = ""
    current_team_id: str = ""
    current_team_logo: str = ""


class PlayerSearchResponse(BaseModel):
    """Response wrapper for player search endpoint."""
    query: str
    count: int
    results: list[PlayerSearchResult]


class LeagueOption(BaseModel):
    """A selectable league for the search dropdown."""
    id: int
    name: str
    country: str
    logo: str = ""


class FootballAPIStatus(BaseModel):
    """Status info for the football API integration."""
    configured: bool = Field(..., description="Whether API key is set")
    api_url: str = "v3.football.api-sports.io"
    plan: str = "Free (100 req/day)"


class TeamInfo(BaseModel):
    """Team detail information from API-Sports."""
    team_id: str
    name: str
    code: str = ""
    country: str = ""
    founded: int | None = None
    logo: str = ""
    venue_name: str = ""
    venue_city: str = ""
    venue_capacity: int | None = None
    venue_image: str = ""


class SquadPlayer(BaseModel):
    """A single player in a team's squad."""
    player_id: str
    name: str
    age: int | None = None
    number: int | None = None
    position: str = ""
    photo: str = ""


class TeamDetailResponse(BaseModel):
    """Full team detail with squad."""
    team: TeamInfo
    squad: list[SquadPlayer] = []
