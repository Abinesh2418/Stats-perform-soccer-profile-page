/**
 * App root component — sports-themed dark layout with routing.
 */

import React from "react";
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import PlayerProfilePage from "./pages/PlayerProfilePage";
import TeamDetailPage from "./pages/TeamDetailPage";

const App: React.FC = () => {
  return (
    <BrowserRouter>
      <div className="min-h-screen pitch-bg relative">
        {/* ── Top navigation bar ─────────────────────────────────────── */}
        <header className="relative z-10 border-b border-white/10">
          <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
            {/* Logo / brand */}
            <Link to="/" className="flex items-center gap-3 hover:opacity-90 transition-opacity">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-green-500 to-emerald-700 flex items-center justify-center text-xl shadow-lg glow-green">
                ⚽
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-wide text-white">
                  Stats<span className="gradient-text">Perform</span>
                </h1>
                <p className="text-[10px] text-slate-400 -mt-0.5 tracking-widest uppercase">
                  Player Analytics
                </p>
              </div>
            </Link>

            {/* Right side nav items */}
            <nav className="flex items-center gap-3 text-sm">
              <Link
                to="/"
                className="px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-white font-medium hover:bg-green-500/15 hover:border-green-500/30 transition-all"
              >
                Dashboard
              </Link>
              <span className="inline-block w-2 h-2 rounded-full bg-green-500 animate-pulse" title="Live" />
            </nav>
          </div>
        </header>

        {/* ── Page content ───────────────────────────────────────────── */}
        <main className="relative z-10">
          <Routes>
            <Route path="/" element={<PlayerProfilePage />} />
            <Route path="/teams/:teamId" element={<TeamDetailPage />} />
          </Routes>
        </main>

        {/* ── Footer ─────────────────────────────────────────────────── */}
        <footer className="relative z-10 border-t border-white/5 mt-12 py-6 text-center text-xs text-slate-500">
          © 2026 StatsPerform &middot; Soccer Player Analytics &middot; Built with React + FastAPI
        </footer>
      </div>
    </BrowserRouter>
  );
};

export default App;
