"""
Player service — responsible for loading and returning player data.

Supports two data sources:
  1. Local JSON file (demo data, always available)
  2. Real API-Football v3 API (when API key is configured)

The route layer calls get_player_profile() which tries the real API first
for numeric IDs, then falls back to local JSON.
"""

import json
import logging
import os
from typing import Any

from app.core.config import settings
from app.core.exceptions import NotFoundException
from app.services import football_api_service

logger = logging.getLogger(__name__)


def _load_player_data() -> dict[str, Any]:
    """
    Load player_stats.json from the data directory.
    Returns the parsed JSON as a dict keyed by player_id.
    """
    filepath = os.path.join(settings.DATA_DIR, "player_stats.json")
    logger.info("Loading player data from %s", filepath)

    if not os.path.isfile(filepath):
        logger.error("Player data file not found: %s", filepath)
        raise FileNotFoundError(f"Data file missing: {filepath}")

    with open(filepath, "r", encoding="utf-8") as f:
        data = json.load(f)

    return data


def get_player_profile(player_id: str) -> dict[str, Any]:
    """
    Fetch a single player's profile + season stats from local JSON.
    Raises NotFoundException if the player_id is not in the dataset.
    """
    logger.info("Fetching profile for player_id=%s (local JSON)", player_id)
    data = _load_player_data()

    # The JSON file is expected to have a "players" key with a dict keyed by id
    players: dict[str, Any] = data.get("players", {})

    if player_id not in players:
        logger.warning("Player %s not found in local data", player_id)
        raise NotFoundException(f"Player with id '{player_id}' not found")

    player = players[player_id]
    logger.info("Found player: %s", player.get("name", "unknown"))
    return player


async def get_player_profile_smart(player_id: str) -> dict[str, Any]:
    """
    Smart player profile fetch — tries real API first for numeric IDs,
    falls back to local JSON data.
    """
    # Try real API for numeric player IDs when API key is configured
    if player_id.isdigit() and settings.API_FOOTBALL_KEY:
        try:
            logger.info("Trying real API for player_id=%s", player_id)
            return await football_api_service.get_player_stats(int(player_id))
        except Exception as exc:
            logger.warning("Real API failed for player %s: %s — falling back to JSON", player_id, exc)

    # Fallback to local JSON
    return get_player_profile(player_id)
