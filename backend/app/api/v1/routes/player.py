"""
Player routes — thin controller layer.
Delegates to player_service for data retrieval.
"""

import logging
from fastapi import APIRouter

from app.schemas.player_schema import PlayerProfile
from app.services import player_service

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get(
    "/player/{player_id}",
    response_model=PlayerProfile,
    summary="Get player profile and season stats",
)
async def get_player(player_id: str) -> PlayerProfile:
    """
    Fetch a player's profile including all season stats.
    Returns 404 if the player_id does not exist in the dataset.
    """
    logger.info("GET /player/%s", player_id)
    player_data = player_service.get_player_profile(player_id)
    return PlayerProfile(**player_data)
