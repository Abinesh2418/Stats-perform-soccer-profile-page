/**
 * AIInsights — glass-card component that fetches and displays
 * AI-generated scouting insights with a pulsing indicator.
 */

import React, { useEffect, useState } from "react";
import { postProcess } from "../services/api";
import type { SeasonStats } from "../types/player";
import LoadingSpinner from "./LoadingSpinner";

interface Props {
  playerId: string;
  seasons: SeasonStats[];
}

const AIInsights: React.FC<Props> = ({ playerId, seasons }) => {
  const [message, setMessage] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    if (!seasons.length) return;

    let cancelled = false;
    setLoading(true);
    setError("");

    postProcess({
      type: "player_insights",
      payload: { player_id: playerId, seasons },
    })
      .then((res) => {
        if (!cancelled) setMessage(res.message || "No insights available.");
      })
      .catch((err) => {
        if (!cancelled)
          setError(err?.response?.data?.detail ?? "Failed to load AI insights.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [playerId, seasons]);

  return (
    <div className="glass-card overflow-hidden">
      {/* Header with AI badge */}
      <div className="px-6 py-3 bg-gradient-to-r from-purple-500/10 to-blue-500/10 border-b border-white/10 flex items-center gap-3">
        <span className="flex items-center gap-2">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-purple-500" />
          </span>
          <span className="text-sm font-bold uppercase tracking-widest text-slate-300">
            🤖 AI Scouting Report
          </span>
        </span>
      </div>

      <div className="px-6 py-5">
        {loading && <LoadingSpinner />}

        {error && (
          <div className="flex items-center gap-3 text-red-400">
            <span className="text-lg">⚠️</span>
            <p className="text-sm">{error}</p>
          </div>
        )}

        {!loading && !error && (
          <p className="text-slate-300 leading-relaxed whitespace-pre-line text-sm">
            {message || "No insights available."}
          </p>
        )}
      </div>
    </div>
  );
};

export default AIInsights;
