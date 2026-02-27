/**
 * Shared TypeScript types for the player profile feature.
 * These mirror the backend Pydantic schemas.
 */

/** Stats for a single season */
export interface SeasonStats {
  season: string;
  team_id: string;
  team_name: string;
  appearances: number;
  goals: number;
  assists: number;
  yellow_cards: number;
  red_cards: number;
  minutes: number;
  shots: number;
  xg: number | null;
}

/** Full player profile returned by GET /api/v1/player/{id} */
export interface PlayerProfile {
  player_id: string;
  name: string;
  nationality: string;
  date_of_birth: string;
  position: string;
  current_team_id: string;
  current_team_name: string;
  headshot_url: string;
  seasons: SeasonStats[];
}

/** Request body for POST /api/v1/process */
export interface ProcessRequest {
  type: string;
  payload: Record<string, unknown>;
}

/** Response from POST /api/v1/process */
export interface ProcessResponse {
  type: string;
  insights: Record<string, unknown>;
  message: string;
}

/** Career totals (aggregated across all seasons) */
export interface CareerTotals {
  appearances: number;
  goals: number;
  assists: number;
  yellow_cards: number;
  red_cards: number;
  minutes: number;
  shots: number;
  xg: number | null;
}

/** Single result from player search endpoint */
export interface PlayerSearchResult {
  player_id: string;
  name: string;
  firstname: string;
  lastname: string;
  age: number | null;
  nationality: string;
  photo: string;
  current_team: string;
  current_team_id: string;
  current_team_logo: string;
}

/** Response wrapper from GET /api/v1/football/search */
export interface PlayerSearchResponse {
  query: string;
  count: number;
  results: PlayerSearchResult[];
}

/** Football API status */
export interface FootballAPIStatus {
  configured: boolean;
  api_url: string;
  plan: string;
}

/** Team detail from API-Sports */
export interface TeamInfo {
  team_id: string;
  name: string;
  code: string;
  country: string;
  founded: number | null;
  logo: string;
  venue_name: string;
  venue_city: string;
  venue_capacity: number | null;
  venue_image: string;
}

/** A single player in a team's squad */
export interface SquadPlayer {
  player_id: string;
  name: string;
  age: number | null;
  number: number | null;
  position: string;
  photo: string;
}

/** Full team detail response */
export interface TeamDetailResponse {
  team: TeamInfo;
  squad: SquadPlayer[];
}
