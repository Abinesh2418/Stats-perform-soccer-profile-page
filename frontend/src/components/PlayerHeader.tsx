/**
 * PlayerHeader — Hero-style player card with gradient overlay,
 * glowing headshot ring, team badge link, and position pill.
 * Falls back to SVG silhouette if the headshot URL fails.
 */

import React, { useState } from "react";
import { Link } from "react-router-dom";
import type { PlayerProfile } from "../types/player";
import { computeAge } from "../utils/format";

// SVG silhouette fallback
const FALLBACK_SILHOUETTE =
  "data:image/svg+xml," +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" fill="#64748b">
    <rect width="120" height="120" rx="60" fill="#1e293b"/>
    <circle cx="60" cy="42" r="20" fill="#475569"/>
    <path d="M25 105c0-19 16-35 35-35s35 16 35 35" fill="#475569"/>
  </svg>`);

interface Props {
  player: PlayerProfile;
}

const PlayerHeader: React.FC<Props> = ({ player }) => {
  const [imgSrc, setImgSrc] = useState(player.headshot_url || FALLBACK_SILHOUETTE);
  const handleImgError = () => setImgSrc(FALLBACK_SILHOUETTE);
  const age = computeAge(player.date_of_birth);

  return (
    <div className="glass-card p-1 mb-8 overflow-hidden">
      {/* Inner gradient banner */}
      <div className="relative rounded-[0.85rem] overflow-hidden bg-gradient-to-r from-[#1a237e] via-[#1b5e20] to-[#0d47a1] p-6 sm:p-8">
        {/* Decorative pitch lines */}
        <div className="absolute top-0 right-0 w-48 h-48 border-2 border-white/10 rounded-full -translate-y-1/2 translate-x-1/3" />
        <div className="absolute bottom-0 left-12 w-32 h-32 border border-white/5 rounded-full translate-y-1/2" />

        <div className="relative flex items-center gap-6 sm:gap-8">
          {/* Headshot with glow ring */}
          <div className="relative flex-shrink-0">
            <div className="absolute -inset-1 rounded-full bg-gradient-to-r from-amber-400 to-green-400 blur-sm opacity-60" />
            <img
              src={imgSrc}
              alt={`${player.name} headshot`}
              onError={handleImgError}
              className="relative w-24 h-24 sm:w-32 sm:h-32 rounded-full object-cover border-3 border-white/20 bg-slate-800"
            />
            {/* Position badge */}
            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full bg-amber-500 text-black shadow-lg">
              {player.position}
            </span>
          </div>

          {/* Player info */}
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight truncate">
              {player.name}
            </h1>

            {/* Team link — only link if team_id is present */}
            {player.current_team_id ? (
              <Link
                to={`/teams/${player.current_team_id}`}
                className="inline-flex items-center gap-2 mt-2 text-amber-300 hover:text-amber-200 transition-colors font-semibold text-sm"
              >
                <span className="w-5 h-5 rounded bg-white/10 flex items-center justify-center text-xs">🏟</span>
                {player.current_team_name}
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            ) : (
              <div className="inline-flex items-center gap-2 mt-2 text-slate-400 text-sm">
                <span className="w-5 h-5 rounded bg-white/10 flex items-center justify-center text-xs">🏟</span>
                {player.current_team_name || "Unknown team"}
              </div>
            )}

            {/* Meta pills */}
            <div className="flex flex-wrap gap-2 mt-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-white/80 text-xs font-medium">
                🌍 {player.nationality}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-white/80 text-xs font-medium">
                🎂 {age} years
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-white/80 text-xs font-medium">
                📋 #{player.player_id}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PlayerHeader;
