/**
 * TeamDetailPage — displays team info, venue, and squad.
 * Fetched live from API-Football via GET /api/v1/football/team/{id}.
 */

import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { fetchTeamDetail } from "../services/api";
import type { TeamInfo, SquadPlayer } from "../types/player";
import LoadingSpinner from "../components/LoadingSpinner";
import ErrorBox from "../components/ErrorBox";

// ─── Position ordering for squad sections ────────────────────────────────
const POSITION_ORDER = ["Goalkeeper", "Defender", "Midfielder", "Forward", "Unknown"];

function groupByPosition(squad: SquadPlayer[]): Record<string, SquadPlayer[]> {
  const groups: Record<string, SquadPlayer[]> = {};
  for (const p of squad) {
    const pos = p.position || "Unknown";
    if (!groups[pos]) groups[pos] = [];
    groups[pos].push(p);
  }
  return groups;
}

const FALLBACK_LOGO =
  "data:image/svg+xml," +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" fill="#64748b">
    <rect width="80" height="80" rx="16" fill="#1e293b"/>
    <circle cx="40" cy="40" r="22" fill="none" stroke="#475569" stroke-width="3"/>
    <circle cx="40" cy="40" r="8" fill="#475569"/>
  </svg>`);

const TeamDetailPage: React.FC = () => {
  const { teamId } = useParams<{ teamId: string }>();
  const [team, setTeam] = useState<TeamInfo | null>(null);
  const [squad, setSquad] = useState<SquadPlayer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!teamId || teamId === "undefined" || teamId === "null") {
      setError("No valid team ID provided.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");

    fetchTeamDetail(teamId)
      .then((resp) => {
        setTeam(resp.team);
        setSquad(resp.squad);
      })
      .catch((err) => {
        console.error("Team fetch error:", err);
        const msg =
          err?.response?.data?.detail ??
          err?.message ??
          "Failed to load team data.";
        setError(msg);
      })
      .finally(() => setLoading(false));
  }, [teamId]);

  const grouped = groupByPosition(squad);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      {/* Back link */}
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors mb-6"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
        Back to Player Search
      </Link>

      {loading && <LoadingSpinner />}
      {!loading && error && <ErrorBox message={error} />}

      {!loading && !error && team && (
        <>
          {/* ── Team Header Card ──────────────────────────────────── */}
          <div className="glass-card p-1 mb-8 overflow-hidden">
            <div className="relative rounded-[0.85rem] overflow-hidden bg-gradient-to-r from-[#0d47a1] via-[#1b5e20] to-[#1a237e] p-6 sm:p-8">
              {/* Decorative circles */}
              <div className="absolute top-0 right-0 w-56 h-56 border-2 border-white/10 rounded-full -translate-y-1/3 translate-x-1/4" />
              <div className="absolute bottom-0 left-8 w-36 h-36 border border-white/5 rounded-full translate-y-1/2" />

              <div className="relative flex items-center gap-6 sm:gap-8">
                {/* Team logo */}
                <div className="flex-shrink-0">
                  <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-2xl bg-white/10 p-3 backdrop-blur-sm border border-white/20">
                    <img
                      src={team.logo || FALLBACK_LOGO}
                      alt={`${team.name} logo`}
                      onError={(e) => { (e.target as HTMLImageElement).src = FALLBACK_LOGO; }}
                      className="w-full h-full object-contain"
                    />
                  </div>
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight truncate">
                    {team.name}
                  </h1>
                  {team.code && (
                    <span className="text-sm text-slate-300 font-mono">{team.code}</span>
                  )}

                  <div className="flex flex-wrap gap-2 mt-4">
                    {team.country && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-white/80 text-xs font-medium">
                        🌍 {team.country}
                      </span>
                    )}
                    {team.founded && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-white/80 text-xs font-medium">
                        📅 Est. {team.founded}
                      </span>
                    )}
                    {team.venue_name && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-white/80 text-xs font-medium">
                        🏟 {team.venue_name}
                      </span>
                    )}
                    {team.venue_city && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-white/80 text-xs font-medium">
                        📍 {team.venue_city}
                      </span>
                    )}
                    {team.venue_capacity && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-white/80 text-xs font-medium">
                        💺 {team.venue_capacity.toLocaleString()}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ── Venue Image ───────────────────────────────────────── */}
          {team.venue_image && (
            <div className="glass-card overflow-hidden mb-8">
              <img
                src={team.venue_image}
                alt={`${team.venue_name} stadium`}
                className="w-full h-48 sm:h-64 object-cover"
              />
            </div>
          )}

          {/* ── Squad ─────────────────────────────────────────────── */}
          {squad.length > 0 && (
            <div className="mb-8">
              <h2 className="text-sm font-bold uppercase tracking-widest text-slate-400 mb-4">
                👥 Squad ({squad.length} players)
              </h2>

              {POSITION_ORDER.filter((pos) => grouped[pos]?.length).map((pos) => (
                <div key={pos} className="mb-6">
                  <h3 className="text-xs font-semibold uppercase tracking-widest text-green-400 mb-3">
                    {pos}s
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {grouped[pos].map((p) => (
                      <Link
                        key={p.player_id}
                        to={`/?player=${p.player_id}`}
                        className="glass-card p-3 flex items-center gap-3 hover:bg-white/10 transition-all group"
                      >
                        <img
                          src={p.photo || FALLBACK_LOGO}
                          alt={p.name}
                          className="w-10 h-10 rounded-full object-cover bg-slate-700 flex-shrink-0 ring-2 ring-white/10 group-hover:ring-green-500/30 transition-all"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-white truncate group-hover:text-green-400 transition-colors">
                            {p.number != null ? `#${p.number} ` : ""}{p.name}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            {p.position}{p.age ? ` · ${p.age} yrs` : ""}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default TeamDetailPage;
