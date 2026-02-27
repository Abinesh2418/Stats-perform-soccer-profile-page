/**
 * StatsTable — dark glass-morphism table with color-coded stat icons,
 * highlighted season row, and golden career-totals row.
 */

import React from "react";
import type { SeasonStats, CareerTotals } from "../types/player";

interface Props {
  seasonStats: SeasonStats | null;
  careerTotals: CareerTotals;
}

/** Column config — emoji icons add visual flair for a sports dashboard */
const COLUMNS: { label: string; key: string; icon: string; highlight?: boolean }[] = [
  { label: "Apps", key: "appearances", icon: "👕" },
  { label: "Goals", key: "goals", icon: "⚽", highlight: true },
  { label: "Assists", key: "assists", icon: "🅰️", highlight: true },
  { label: "Yellow", key: "yellow_cards", icon: "🟨" },
  { label: "Red", key: "red_cards", icon: "🟥" },
  { label: "Minutes", key: "minutes", icon: "⏱" },
  { label: "Shots", key: "shots", icon: "🎯" },
  { label: "xG", key: "xg", icon: "📊" },
];

function getVal(obj: Record<string, unknown>, key: string): string {
  const v = obj[key as keyof typeof obj];
  if (v === null || v === undefined) return "—";
  if (typeof v === "number") return Number.isInteger(v) ? String(v) : v.toFixed(2);
  return String(v);
}

const StatsTable: React.FC<Props> = ({ seasonStats, careerTotals }) => {
  return (
    <div className="space-y-6 mb-8">
      {/* ── Season Stats Table ──────────────────────────────────────── */}
      <div className="glass-card overflow-hidden">
        {/* Header bar */}
        <div className="px-6 py-3 bg-white/5 border-b border-white/10 flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-widest text-slate-300">
            📈 Season Statistics
          </h3>
          {seasonStats && (
            <span className="text-xs text-green-400 font-semibold">
              {seasonStats.season}
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-[11px] uppercase tracking-wider text-slate-400">
                <th className="px-5 py-3 text-left font-semibold">Period</th>
                {COLUMNS.map((c) => (
                  <th key={c.key} className="px-3 py-3 text-center font-semibold">
                    <span className="block text-base leading-none mb-0.5">{c.icon}</span>
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {seasonStats ? (
                <tr className="border-t border-white/5 hover:bg-white/5 transition-colors">
                  <td className="px-5 py-4 font-semibold text-white">
                    {seasonStats.season}
                  </td>
                  {COLUMNS.map((c) => {
                    const val = getVal(seasonStats as unknown as Record<string, unknown>, c.key);
                    return (
                      <td key={c.key} className="px-3 py-4 text-center">
                        <span className={`text-base font-bold ${
                          c.highlight && val !== "—" && Number(val) > 0
                            ? "text-green-400"
                            : "text-slate-200"
                        }`}>
                          {val}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ) : (
                <tr>
                  <td colSpan={COLUMNS.length + 1} className="px-5 py-8 text-center text-slate-500 text-sm">
                    Select a season above to view stats
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Career Totals Table ─────────────────────────────────────── */}
      <div className="glass-card overflow-hidden">
        {/* Header bar */}
        <div className="px-6 py-3 bg-amber-500/5 border-b border-amber-500/20 flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-widest text-amber-300">
            🏆 Career Totals
          </h3>
          <span className="text-xs text-amber-400/60 font-medium">All Seasons Combined</span>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-[11px] uppercase tracking-wider text-slate-400">
                {COLUMNS.map((c) => (
                  <th key={c.key} className="px-3 py-3 text-center font-semibold">
                    <span className="block text-base leading-none mb-0.5">{c.icon}</span>
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="bg-amber-500/5">
                {COLUMNS.map((c) => (
                  <td key={c.key} className="px-3 py-4 text-center">
                    <span className="text-base font-extrabold text-amber-300">
                      {getVal(careerTotals as unknown as Record<string, unknown>, c.key)}
                    </span>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default StatsTable;
