/**
 * LoadingSpinner — animated soccer-themed spinner.
 */

import React from "react";

const LoadingSpinner: React.FC = () => (
  <div className="flex flex-col items-center justify-center py-10 gap-3">
    <div className="relative">
      <div
        className="w-10 h-10 border-[3px] border-green-500/30 border-t-green-400 rounded-full animate-spin"
        role="status"
        aria-label="Loading"
      />
      <span className="absolute inset-0 flex items-center justify-center text-sm">⚽</span>
    </div>
    <span className="text-slate-400 text-xs tracking-wider uppercase">Loading data…</span>
  </div>
);

export default LoadingSpinner;
