"""
Pydantic schemas for player-related API responses.
These models define the shape of data the API returns.
"""

from pydantic import BaseModel, Field


class SeasonStats(BaseModel):
    """Stats for a single season."""
    season: str = Field(..., description="Season label, e.g. '2023-24'")
    team_id: str = Field(..., description="Team identifier")
    team_name: str = Field(..., description="Display name of the team")
    appearances: int = Field(0, ge=0)
    goals: int = Field(0, ge=0)
    assists: int = Field(0, ge=0)
    yellow_cards: int = Field(0, ge=0)
    red_cards: int = Field(0, ge=0)
    minutes: int = Field(0, ge=0)
    shots: int = Field(0, ge=0)
    xg: float | None = Field(None, description="Expected goals (optional)")


class PlayerProfile(BaseModel):
    """Full player profile returned by GET /player/{player_id}."""
    player_id: str
    name: str
    nationality: str
    date_of_birth: str = Field(..., description="ISO date string, e.g. '1990-06-15'")
    position: str
    current_team_id: str
    current_team_name: str
    headshot_url: str = Field("", description="URL to player headshot image")
    seasons: list[SeasonStats] = Field(default_factory=list)
