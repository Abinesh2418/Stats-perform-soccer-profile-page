/**
 * PlayerSearch — search bar with league selector that queries the real API-Football API.
 * Shows a dropdown of matching players and lets the user select one.
 * Debounces input to avoid excessive API calls.
 *
 * API-Sports FREE plan requires a league alongside the search query,
 * so we provide a league dropdown defaulting to Premier League.
 */

import React, { useCallback, useEffect, useRef, useState } from "react";
import { searchPlayers, getLeagues, type LeagueOption } from "../services/api";
import type { PlayerSearchResult } from "../types/player";

interface Props {
  onSelect: (playerId: number) => void;
}

const DEBOUNCE_MS = 500;

/** Hardcoded fallback in case the /leagues call fails */
const DEFAULT_LEAGUES: LeagueOption[] = [
  { id: 39,  name: "Premier League",  country: "England", logo: "" },
  { id: 140, name: "La Liga",         country: "Spain",   logo: "" },
  { id: 135, name: "Serie A",         country: "Italy",   logo: "" },
  { id: 78,  name: "Bundesliga",      country: "Germany", logo: "" },
  { id: 61,  name: "Ligue 1",         country: "France",  logo: "" },
  { id: 253, name: "MLS",             country: "USA",     logo: "" },
];

const PlayerSearch: React.FC<Props> = ({ onSelect }) => {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PlayerSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [leagues, setLeagues] = useState<LeagueOption[]>(DEFAULT_LEAGUES);
  const [selectedLeague, setSelectedLeague] = useState<number>(39); // Premier League
  const containerRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();

  // Fetch leagues on mount
  useEffect(() => {
    getLeagues()
      .then((data) => { if (data.length) setLeagues(data); })
      .catch(() => { /* use fallback */ });
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Debounced search
  const doSearch = useCallback(async (q: string, league: number) => {
    if (q.trim().length < 3) {
      setResults([]);
      setOpen(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const resp = await searchPlayers(q, league);
      setResults(resp.results);
      setOpen(resp.results.length > 0);
      if (resp.results.length === 0) setOpen(true); // show "no results"
    } catch (err: unknown) {
      console.error("Search error:", err);
      let msg = "Search failed";
      if (err && typeof err === "object") {
        if ("response" in err) {
          msg = (err as { response?: { data?: { detail?: string } } }).response?.data
            ?.detail ?? "Search failed — server error";
        } else if ("message" in err) {
          msg = (err as { message: string }).message;
        }
      }
      setError(msg);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setQuery(val);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => doSearch(val, selectedLeague), DEBOUNCE_MS);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (results.length > 0) {
        // Select the first result on Enter
        handleSelect(results[0]);
      } else if (query.trim().length >= 3 && !loading) {
        // Trigger search immediately on Enter if no results yet
        doSearch(query, selectedLeague);
      }
    }
  };

  const handleLeagueChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const leagueId = Number(e.target.value);
    setSelectedLeague(leagueId);
    // Re-search if we already have a query
    if (query.trim().length >= 3) {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => doSearch(query, leagueId), 200);
    }
  };

  const handleSelect = (player: PlayerSearchResult) => {
    setQuery(player.name);
    setOpen(false);
    onSelect(Number(player.player_id));
  };

  return (
    <div ref={containerRef} className="relative w-full max-w-3xl">
      {/* Search row: league selector + search input */}
      <div className="flex gap-2 items-stretch">
        {/* League selector */}
        <div className="relative flex-shrink-0">
          <select
            value={selectedLeague}
            onChange={handleLeagueChange}
            className="h-full px-4 pr-8 py-3 rounded-xl bg-white/5 border border-white/10 text-white text-sm font-medium focus:outline-none focus:border-green-500/50 focus:ring-1 focus:ring-green-500/30 transition-all appearance-none cursor-pointer hover:bg-white/10"
            style={{ minWidth: "180px" }}
          >
            {leagues.map((l) => (
              <option key={l.id} value={l.id} className="bg-slate-800 text-white">
                {l.name}
              </option>
            ))}
          </select>
          {/* Custom dropdown arrow */}
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6" /></svg>
          </span>
        </div>

        {/* Search input */}
        <div className="relative flex-1">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" /></svg>
          </span>
          <input
            type="text"
            value={query}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder="Search player (e.g. Messi, Haaland)..."
            className="w-full pl-10 pr-20 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-green-500/50 focus:ring-1 focus:ring-green-500/30 transition-all"
          />
          {loading ? (
            <span className="absolute right-3 top-1/2 -translate-y-1/2">
              <span className="block w-5 h-5 border-2 border-green-500/30 border-t-green-400 rounded-full animate-spin" />
            </span>
          ) : (
            query.length >= 3 && (
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-slate-500 bg-white/5 border border-white/10 px-1.5 py-0.5 rounded font-mono">
                Enter ↵
              </span>
            )
          )}
        </div>
      </div>

      {/* Error */}
      {error && (
        <p className="text-xs text-red-400 mt-1 px-2">{error}</p>
      )}

      {/* Results dropdown */}
      {open && results.length > 0 && (
        <div className="absolute z-50 mt-2 w-full rounded-2xl bg-slate-800/95 backdrop-blur-xl border border-white/10 shadow-2xl shadow-black/40 max-h-96 overflow-y-auto">
          <div className="px-4 py-2 border-b border-white/5">
            <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">
              {results.length} player{results.length !== 1 ? "s" : ""} found
            </span>
          </div>
          {results.map((p, idx) => (
            <button
              key={p.player_id}
              onClick={() => handleSelect(p)}
              className={`flex items-center gap-3 w-full px-4 py-3 hover:bg-green-500/10 transition-all text-left border-b border-white/5 last:border-0 group ${
                idx === 0 ? "bg-white/[0.03]" : ""
              }`}
            >
              {/* Player photo */}
              <img
                src={p.photo || "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA0MCA0MCIgZmlsbD0iIzY0NzQ4YiI+PHJlY3Qgd2lkdGg9IjQwIiBoZWlnaHQ9IjQwIiByeD0iMjAiIGZpbGw9IiMxZTI5M2IiLz48Y2lyY2xlIGN4PSIyMCIgY3k9IjE0IiByPSI3IiBmaWxsPSIjNDc1NTY5Ii8+PHBhdGggZD0iTTggMzVjMC02IDUtMTIgMTItMTJzMTIgNiAxMiAxMiIgZmlsbD0iIzQ3NTU2OSIvPjwvc3ZnPg=="}
                alt={p.name}
                className="w-11 h-11 rounded-full object-cover bg-slate-700 flex-shrink-0 ring-2 ring-white/10 group-hover:ring-green-500/30 transition-all"
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-white truncate group-hover:text-green-400 transition-colors">
                  {p.name}
                </p>
                <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                  {p.current_team && (
                    <>
                      {p.current_team_logo && (
                        <img
                          src={p.current_team_logo}
                          alt=""
                          className="w-4 h-4 inline rounded-sm"
                        />
                      )}
                      <span className="font-medium">{p.current_team}</span>
                      <span className="text-slate-600">·</span>
                    </>
                  )}
                  <span>{p.nationality}</span>
                  {p.age && (
                    <>
                      <span className="text-slate-600">·</span>
                      <span>Age {p.age}</span>
                    </>
                  )}
                </div>
              </div>
              {idx === 0 && (
                <span className="text-[9px] text-slate-500 bg-white/5 border border-white/10 px-1.5 py-0.5 rounded font-mono flex-shrink-0">
                  Enter ↵
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* No results message */}
      {open && results.length === 0 && !loading && query.length >= 3 && (
        <div className="absolute z-50 mt-2 w-full rounded-2xl bg-slate-800/95 backdrop-blur-xl border border-white/10 shadow-2xl shadow-black/40 px-4 py-8 text-center">
          <p className="text-3xl mb-3">🔍</p>
          <p className="text-slate-300 text-sm font-medium">No players found for "{query}"</p>
          <p className="text-xs text-slate-500 mt-1">Try a different league or check the spelling</p>
        </div>
      )}
    </div>
  );
};

export default PlayerSearch;
