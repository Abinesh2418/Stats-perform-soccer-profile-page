/**
 * SeasonSelector — pill-style season tabs for quick switching.
 * Active season gets a vibrant green highlight.
 */

import React from "react";

interface Props {
  seasons: string[];
  selected: string;
  onChange: (season: string) => void;
}

const SeasonSelector: React.FC<Props> = ({ seasons, selected, onChange }) => {
  return (
    <div className="mb-6">
      <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-3">
        Select Season
      </h3>
      <div className="flex flex-wrap gap-2">
        {seasons.map((s) => {
          const isActive = s === selected;
          return (
            <button
              key={s}
              onClick={() => onChange(s)}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition-all duration-200 border ${
                isActive
                  ? "bg-gradient-to-r from-green-500 to-emerald-600 text-white border-green-400 shadow-lg shadow-green-500/20"
                  : "bg-white/5 text-slate-300 border-white/10 hover:bg-white/10 hover:text-white"
              }`}
            >
              📅 {s}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default SeasonSelector;
