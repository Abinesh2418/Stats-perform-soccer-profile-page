/**
 * Axios API client — configured from environment variable.
 * All HTTP calls to the backend go through this module.
 */

import axios from "axios";
import type {
  PlayerProfile,
  PlayerSearchResponse,
  FootballAPIStatus,
  ProcessRequest,
  ProcessResponse,
  TeamDetailResponse,
} from "../types/player";

// Base URL from Vite env (falls back to localhost for dev)
const BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

/** Pre-configured Axios instance */
const api = axios.create({
  baseURL: `${BASE_URL}/api/v1`,
  headers: { "Content-Type": "application/json" },
  timeout: 30_000,
});

// ── Local player endpoints ─────────────────────────────────────────────────

/** Fetch a player profile from local JSON data by ID */
export async function fetchPlayer(playerId: string): Promise<PlayerProfile> {
  const { data } = await api.get<PlayerProfile>(`/player/${playerId}`);
  return data;
}

// ── Football API endpoints (real v3.football.api-sports.io) ────────────────

/** Search players by name using the real football API */
export async function searchPlayers(
  query: string,
  league: number = 39,
  season?: number
): Promise<PlayerSearchResponse> {
  const params: Record<string, string | number> = { q: query, league };
  if (season) params.season = season;
  const { data } = await api.get<PlayerSearchResponse>("/football/search", { params });
  return data;
}

/** League option for the search dropdown */
export interface LeagueOption {
  id: number;
  name: string;
  country: string;
  logo: string;
}

/** Fetch available leagues for the search filter */
export async function getLeagues(): Promise<LeagueOption[]> {
  const { data } = await api.get<LeagueOption[]>("/football/leagues");
  return data;
}

/** Fetch a player profile from the real football API */
export async function fetchFootballPlayer(playerId: number): Promise<PlayerProfile> {
  const { data } = await api.get<PlayerProfile>(`/football/player/${playerId}`);
  return data;
}

/** Fetch a player's stats for a specific season from the real API */
export async function fetchFootballPlayerSeason(
  playerId: number,
  season: number
): Promise<PlayerProfile> {
  const { data } = await api.get<PlayerProfile>(
    `/football/player/${playerId}/season/${season}`
  );
  return data;
}

/** Check football API configuration status */
export async function getFootballStatus(): Promise<FootballAPIStatus> {
  const { data } = await api.get<FootballAPIStatus>("/football/status");
  return data;
}

/** Fetch team details including squad */
export async function fetchTeamDetail(teamId: number | string): Promise<TeamDetailResponse> {
  const { data } = await api.get<TeamDetailResponse>(`/football/team/${teamId}`);
  return data;
}

// ── Process / AI endpoints ─────────────────────────────────────────────────

/** Send a generic processing request */
export async function postProcess(
  request: ProcessRequest
): Promise<ProcessResponse> {
  const { data } = await api.post<ProcessResponse>("/process", request);
  return data;
}

export default api;
