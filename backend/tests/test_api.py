"""
Backend tests — run with: pytest tests/ -v

Tests cover:
  - Health check endpoint
  - Player retrieval (valid + 404)
  - Process endpoint (valid + unknown type)
  - AI service deterministic logic
  - Football API routes (status, search validation)
  - Football API service mapper functions
"""

import pytest
from fastapi.testclient import TestClient
from unittest.mock import AsyncMock, patch

from app.main import app

client = TestClient(app)


# ── Health ──────────────────────────────────────────────────────────────────

class TestHealth:
    def test_health_returns_ok(self):
        resp = client.get("/health")
        assert resp.status_code == 200
        assert resp.json() == {"status": "ok"}


# ── Player endpoint ─────────────────────────────────────────────────────────

class TestPlayerEndpoint:
    def test_get_player_1_returns_profile(self):
        """Player '1' exists in sample data."""
        resp = client.get("/api/v1/player/1")
        assert resp.status_code == 200
        data = resp.json()
        assert data["player_id"] == "1"
        assert data["name"] == "Marcus Rivera"
        assert len(data["seasons"]) >= 1

    def test_get_player_returns_all_season_fields(self):
        """Each season object should have the required fields."""
        resp = client.get("/api/v1/player/1")
        season = resp.json()["seasons"][0]
        required = ["season", "appearances", "goals", "assists",
                     "yellow_cards", "red_cards", "minutes"]
        for field in required:
            assert field in season, f"Missing field: {field}"

    def test_get_unknown_player_returns_404(self):
        """Non-existent player should return 404."""
        resp = client.get("/api/v1/player/9999")
        assert resp.status_code == 404
        assert "not found" in resp.json()["detail"].lower()


# ── Process endpoint ────────────────────────────────────────────────────────

class TestProcessEndpoint:
    SAMPLE_SEASONS = [
        {"season": "2022-23", "goals": 28, "assists": 9,
         "appearances": 34, "minutes": 2890, "yellow_cards": 5,
         "red_cards": 0, "shots": 112, "xg": 24.3,
         "team_id": "101", "team_name": "FC Barcelona"},
        {"season": "2023-24", "goals": 22, "assists": 11,
         "appearances": 30, "minutes": 2610, "yellow_cards": 3,
         "red_cards": 1, "shots": 95, "xg": 20.1,
         "team_id": "101", "team_name": "FC Barcelona"},
    ]

    def test_process_player_insights_returns_200(self):
        resp = client.post("/api/v1/process", json={
            "type": "player_insights",
            "payload": {"player_id": "1", "seasons": self.SAMPLE_SEASONS},
        })
        assert resp.status_code == 200
        data = resp.json()
        assert data["type"] == "player_insights"
        assert "career_totals" in data["insights"]
        assert "career_best_season" in data["insights"]

    def test_process_career_totals_are_correct(self):
        resp = client.post("/api/v1/process", json={
            "type": "player_insights",
            "payload": {"player_id": "1", "seasons": self.SAMPLE_SEASONS},
        })
        totals = resp.json()["insights"]["career_totals"]
        assert totals["goals"] == 50   # 28 + 22
        assert totals["assists"] == 20  # 9 + 11
        assert totals["appearances"] == 64  # 34 + 30

    def test_process_best_season_is_highest_goals(self):
        resp = client.post("/api/v1/process", json={
            "type": "player_insights",
            "payload": {"player_id": "1", "seasons": self.SAMPLE_SEASONS},
        })
        best = resp.json()["insights"]["career_best_season"]
        assert best["season"] == "2022-23"
        assert best["goals"] == 28

    def test_process_per_90_computed(self):
        resp = client.post("/api/v1/process", json={
            "type": "player_insights",
            "payload": {"player_id": "1", "seasons": self.SAMPLE_SEASONS},
        })
        per_90 = resp.json()["insights"]["per_90_stats"]
        assert len(per_90) == 2
        assert per_90[0]["goals_per_90"] == round((28 / 2890) * 90, 2)

    def test_process_unknown_type_returns_400(self):
        resp = client.post("/api/v1/process", json={
            "type": "unknown_type",
            "payload": {},
        })
        assert resp.status_code == 400

    def test_process_empty_seasons_returns_no_insights(self):
        resp = client.post("/api/v1/process", json={
            "type": "player_insights",
            "payload": {"player_id": "1", "seasons": []},
        })
        assert resp.status_code == 200
        assert resp.json()["insights"] == {}


# ── AI service unit tests ───────────────────────────────────────────────────

class TestAIServiceUnit:
    """Direct unit tests for the service functions."""

    def test_aggregate_totals(self):
        from app.services.ai_service import _aggregate_totals
        seasons = [
            {"goals": 10, "assists": 5, "appearances": 20,
             "minutes": 1800, "yellow_cards": 2, "red_cards": 0, "shots": 30, "xg": 8.5},
            {"goals": 15, "assists": 8, "appearances": 25,
             "minutes": 2200, "yellow_cards": 3, "red_cards": 1, "shots": 45, "xg": 12.0},
        ]
        totals = _aggregate_totals(seasons)
        assert totals["goals"] == 25
        assert totals["assists"] == 13
        assert totals["xg"] == 20.5

    def test_find_best_season_tiebreak(self):
        from app.services.ai_service import _find_best_season
        seasons = [
            {"season": "2021-22", "goals": 20, "assists": 5, "appearances": 30, "minutes": 2500},
            {"season": "2022-23", "goals": 20, "assists": 8, "appearances": 28, "minutes": 2400},
        ]
        best = _find_best_season(seasons)
        # Tie on goals → most recent wins
        assert best["season"] == "2022-23"

    def test_compute_per_90_zero_minutes(self):
        from app.services.ai_service import _compute_per_90
        seasons = [
            {"season": "2022-23", "goals": 10, "minutes": 0},
        ]
        result = _compute_per_90(seasons)
        assert result[0]["goals_per_90"] is None
        assert "note" in result[0]


# ── Football API endpoint tests ─────────────────────────────────────────────

class TestFootballEndpoints:
    """Tests for the /football/* routes."""

    def test_football_status_returns_configured(self):
        """Status endpoint should return API configuration state."""
        resp = client.get("/api/v1/football/status")
        assert resp.status_code == 200
        data = resp.json()
        assert "configured" in data
        assert data["api_url"] == "v3.football.api-sports.io"
        assert "plan" in data

    def test_football_search_requires_min_3_chars(self):
        """Search query must be at least 3 characters."""
        resp = client.get("/api/v1/football/search?q=ab")
        assert resp.status_code == 422  # Validation error

    def test_football_search_requires_query(self):
        """Search requires the q parameter."""
        resp = client.get("/api/v1/football/search")
        assert resp.status_code == 422


# ── Football API service mapper tests ───────────────────────────────────────

class TestFootballServiceMappers:
    """Unit tests for the response mapper functions."""

    def test_map_season_stats_basic(self):
        from app.services.football_api_service import _map_season_stats
        stat_block = {
            "team": {"id": 85, "name": "Paris Saint Germain"},
            "league": {"id": 61, "name": "Ligue 1"},
            "games": {"appearences": 30, "minutes": 2500, "lineups": 28},
            "goals": {"total": 15, "assists": 7},
            "shots": {"total": 80},
            "cards": {"yellow": 3, "red": 0},
        }
        result = _map_season_stats(stat_block, 2023)
        assert result is not None
        assert result["season"] == "2023-24"
        assert result["team_name"] == "Paris Saint Germain"
        assert result["goals"] == 15
        assert result["assists"] == 7
        assert result["appearances"] == 30
        assert result["yellow_cards"] == 3
        assert result["minutes"] == 2500

    def test_map_season_stats_skips_zero_appearances(self):
        from app.services.football_api_service import _map_season_stats
        stat_block = {
            "team": {"id": 1},
            "games": {"appearences": 0, "minutes": 0},
            "goals": {"total": 0, "assists": 0},
            "shots": {"total": 0},
            "cards": {"yellow": 0, "red": 0},
        }
        result = _map_season_stats(stat_block, 2023)
        assert result is None

    def test_map_season_stats_handles_none_values(self):
        from app.services.football_api_service import _map_season_stats
        stat_block = {
            "team": {"id": 85, "name": "Team"},
            "games": {"appearences": 5, "minutes": None},
            "goals": {"total": None, "assists": None},
            "shots": {"total": None},
            "cards": {"yellow": None, "red": None},
        }
        result = _map_season_stats(stat_block, 2024)
        assert result is not None
        assert result["goals"] == 0
        assert result["assists"] == 0
        assert result["minutes"] == 0

    def test_map_position(self):
        from app.services.football_api_service import _map_position
        assert _map_position("Attacker") == "Forward"
        assert _map_position("Midfielder") == "Midfielder"
        assert _map_position("Defender") == "Defender"
        assert _map_position("Goalkeeper") == "Goalkeeper"
        assert _map_position("") == "Unknown"

    def test_extract_current_team(self):
        from app.services.football_api_service import _extract_current_team
        seasons = [
            {"team_id": "85", "team_name": "PSG", "season": "2024-25"},
            {"team_id": "50", "team_name": "Man City", "season": "2023-24"},
        ]
        result = _extract_current_team(seasons)
        assert result["team_name"] == "PSG"

    def test_extract_current_team_empty(self):
        from app.services.football_api_service import _extract_current_team
        result = _extract_current_team([])
        assert result["team_name"] == "Unknown"
