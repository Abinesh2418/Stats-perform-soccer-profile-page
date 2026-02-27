/**
 * PlayerProfilePage — main page that orchestrates all components.
 *
 * Flow:
 *   1. Show search bar — user searches any real player via API-Football
 *   2. On selection (click or Enter), fetch player data from the live API
 *   3. Default the season selector to the most recent season
 *   4. Compute career totals from season data
 *   5. Render header, selector, stats table, and AI insights
 */

import React, { useCallback, useMemo, useState } from "react";
import { fetchFootballPlayer } from "../services/api";
import type { PlayerProfile, SeasonStats } from "../types/player";
import { computeCareerTotals, sortSeasonsDesc } from "../utils/format";

import PlayerSearch from "../components/PlayerSearch";
import PlayerHeader from "../components/PlayerHeader";
import SeasonSelector from "../components/SeasonSelector";
import StatsTable from "../components/StatsTable";
import AIInsights from "../components/AIInsights";
import LoadingSpinner from "../components/LoadingSpinner";
import ErrorBox from "../components/ErrorBox";

const PlayerProfilePage: React.FC = () => {
  // ── State ──────────────────────────────────────────────────────────────
  const [player, setPlayer] = useState<PlayerProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [selectedSeason, setSelectedSeason] = useState<string>("");

  // ── Load player helper ─────────────────────────────────────────────────
  const loadPlayer = useCallback((promise: Promise<PlayerProfile>) => {
    setLoading(true);
    setError("");
    setPlayer(null);

    promise
      .then((data) => {
        setPlayer(data);
        const sorted = sortSeasonsDesc(data.seasons);
        if (sorted.length > 0) {
          setSelectedSeason(sorted[0].season);
        } else {
          setSelectedSeason("");
        }
      })
      .catch((err) => {
        setError(
          err?.response?.data?.detail ?? "Failed to load player data."
        );
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  // ── Handle search selection ────────────────────────────────────────────
  const handlePlayerSelect = useCallback(
    (playerId: number) => {
      loadPlayer(fetchFootballPlayer(playerId));
    },
    [loadPlayer]
  );

  // ── Derived data ───────────────────────────────────────────────────────
  const sortedSeasons = useMemo(
    () => (player ? sortSeasonsDesc(player.seasons) : []),
    [player]
  );

  const seasonLabels = useMemo(
    () => sortedSeasons.map((s) => s.season),
    [sortedSeasons]
  );

  const currentSeasonStats: SeasonStats | null = useMemo(
    () => sortedSeasons.find((s) => s.season === selectedSeason) ?? null,
    [sortedSeasons, selectedSeason]
  );

  const careerTotals = useMemo(
    () => computeCareerTotals(player?.seasons ?? []),
    [player]
  );

  // ── Render ─────────────────────────────────────────────────────────────
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      {/* ── Search Bar ──────────────────────────────────────────────── */}
      <div className="mb-8">
        <PlayerSearch onSelect={handlePlayerSelect} />
      </div>

      {/* ── Loading State ───────────────────────────────────────────── */}
      {loading && <LoadingSpinner />}

      {/* ── Error State ─────────────────────────────────────────────── */}
      {!loading && error && <ErrorBox message={error} />}

      {/* ── Player Profile ──────────────────────────────────────────── */}
      {!loading && !error && player && (
        <>
          {/* Player hero header */}
          <PlayerHeader player={player} />

          {/* Quick stat cards row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
            {[
              { label: "Goals", value: careerTotals.goals, icon: "⚽", color: "from-green-500 to-emerald-600" },
              { label: "Assists", value: careerTotals.assists, icon: "🅰️", color: "from-blue-500 to-indigo-600" },
              { label: "Apps", value: careerTotals.appearances, icon: "👕", color: "from-purple-500 to-violet-600" },
              { label: "Minutes", value: careerTotals.minutes.toLocaleString(), icon: "⏱", color: "from-amber-500 to-orange-600" },
            ].map((stat) => (
              <div key={stat.label} className="glass-card p-4 text-center">
                <div className={`inline-flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br ${stat.color} text-lg mb-2 shadow-lg`}>
                  {stat.icon}
                </div>
                <p className="text-2xl font-extrabold text-white">{stat.value}</p>
                <p className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold">{stat.label}</p>
              </div>
            ))}
          </div>

          {/* Season selector tabs */}
          {sortedSeasons.length > 0 && (
            <SeasonSelector
              seasons={seasonLabels}
              selected={selectedSeason}
              onChange={setSelectedSeason}
            />
          )}

          {/* Stats table */}
          <StatsTable
            seasonStats={currentSeasonStats}
            careerTotals={careerTotals}
          />

          {/* AI Insights panel */}
          <AIInsights playerId={player.player_id} seasons={player.seasons} />
        </>
      )}

      {/* ── Empty State — prompt user to search ─────────────────────── */}
      {!loading && !error && !player && (
        <div className="text-center py-20">
          <p className="text-6xl mb-5">⚽</p>
          <h2 className="text-xl font-bold text-white mb-2">Search for a Player</h2>
          <p className="text-slate-400 text-sm max-w-md mx-auto">
            Select a league, type a player name, and press <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-white font-mono text-xs">Enter</kbd> or click a result to load their profile.
          </p>
        </div>
      )}
    </div>
  );
};

export default PlayerProfilePage;
