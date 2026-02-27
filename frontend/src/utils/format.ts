/**
 * Pure formatting / computation utilities.
 * No side effects — safe to use anywhere.
 */

import type { SeasonStats, CareerTotals } from "../types/player";

/**
 * Compute age from an ISO date-of-birth string.
 */
export function computeAge(dob: string): number {
  const birth = new Date(dob);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return Math.max(age, 0);
}

/**
 * Aggregate season stats into a single career-totals object.
 */
export function computeCareerTotals(seasons: SeasonStats[]): CareerTotals {
  const totals: CareerTotals = {
    appearances: 0,
    goals: 0,
    assists: 0,
    yellow_cards: 0,
    red_cards: 0,
    minutes: 0,
    shots: 0,
    xg: null,
  };

  let xgSum = 0;
  let hasXg = false;

  for (const s of seasons) {
    totals.appearances += s.appearances;
    totals.goals += s.goals;
    totals.assists += s.assists;
    totals.yellow_cards += s.yellow_cards;
    totals.red_cards += s.red_cards;
    totals.minutes += s.minutes;
    totals.shots += s.shots;
    if (s.xg !== null) {
      xgSum += s.xg;
      hasXg = true;
    }
  }

  if (hasXg) {
    totals.xg = Math.round(xgSum * 100) / 100;
  }

  return totals;
}

/**
 * Sort seasons in descending order (most recent first).
 */
export function sortSeasonsDesc(seasons: SeasonStats[]): SeasonStats[] {
  return [...seasons].sort((a, b) => b.season.localeCompare(a.season));
}
