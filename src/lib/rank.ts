import type { Text } from './i18n';
import { loadResults, type ResultsLog } from './results';
import { utcDayNumber } from './seed';
import { dayCell } from './streaks';
import { LAUNCH_DAY } from './answers';
import { MODES } from '../modes/registry';

/** The eight Rocket League competitive tiers, reached by days of streak. */
export const TIERS: { id: string; name: Text; day: number; color: string }[] = [
  { id: 'bronze', name: { en: 'Bronze', es: 'Bronce' }, day: 1, color: '#c98a55' },
  { id: 'silver', name: { en: 'Silver', es: 'Plata' }, day: 7, color: '#c4ccda' },
  { id: 'gold', name: { en: 'Gold', es: 'Oro' }, day: 17, color: '#f2c14e' },
  { id: 'platinum', name: { en: 'Platinum', es: 'Platino' }, day: 35, color: '#6fdde8' },
  { id: 'diamond', name: { en: 'Diamond', es: 'Diamante' }, day: 70, color: '#4f8dff' },
  { id: 'champion', name: { en: 'Champion', es: 'Campeón' }, day: 140, color: '#b27bff' },
  { id: 'grand-champion', name: { en: 'Grand Champion', es: 'Gran Campeón' }, day: 250, color: '#ff5d6c' },
  { id: 'supersonic-legend', name: { en: 'Supersonic Legend', es: 'Leyenda Supersónica' }, day: 500, color: '#f4eaff' },
];

/** Divisions I–III of a tier, as the streak day each one starts. Supersonic Legend has none. */
export function divisionDays(tier: number): number[] {
  const from = TIERS[tier]!.day;
  const next = TIERS[tier + 1]?.day;
  if (!next) return [from];
  return [0, 1, 2].map((i) => from + Math.round(((next - from) * i) / 3));
}

/** Tier and division for a streak length; null while there is no streak. */
export function rankFor(streak: number): { tier: number; division: number | null } | null {
  if (streak < 1) return null;
  const tier = TIERS.reduce((best, t, i) => (streak >= t.day ? i : best), 0);
  if (tier === TIERS.length - 1) return { tier, division: null };
  const division = divisionDays(tier).reduce((best, d, i) => (streak >= d ? i + 1 : best), 1);
  return { tier, division };
}

export const ROMAN = ['', 'I', 'II', 'III'];

export interface RankState {
  streak: number;
  best: number;
  /** Each one covers a missed day by itself. */
  freezes: number;
  /** The streak is kept but paused until all modes are finished on the same day. */
  asleep: boolean;
}

/**
 * Replays every day from `from` to `today`:
 *  - winning at least one daily adds a day; every 7th day and every new tier grant a freeze
 *  - a missed day spends a freeze; without one, a streak of 2+ goes to sleep and a 1-day streak is lost
 *  - a sleeping streak wakes up intact, with 2 freezes, when all modes are finished on one day
 * Today only counts once it is won: it is never "missed" while it is still running.
 */
export function replayStreak(won: (day: number) => boolean, full: (day: number) => boolean, from: number, today: number): RankState {
  const s: RankState = { streak: 0, best: 0, freezes: 0, asleep: false };
  for (let d = from; d <= today; d++) {
    if (s.asleep) {
      if (full(d)) {
        s.asleep = false;
        s.freezes += 2;
      }
    } else if (won(d)) {
      s.streak++;
      s.best = Math.max(s.best, s.streak);
      if (s.streak % 7 === 0) s.freezes++;
      if (s.streak > 1 && TIERS.some((t) => t.day === s.streak)) s.freezes++;
    } else if (d < today && s.streak > 0) {
      if (s.freezes > 0) s.freezes--;
      else if (s.streak >= 2) s.asleep = true;
      else s.streak = 0;
    }
  }
  return s;
}

/** The player's rank right now, from this browser's results log (archive replays don't count). */
export function currentRank(today = utcDayNumber()): RankState {
  const modes = MODES.filter((m) => m.status === 'live').map((m) => m.id);
  const logs = Object.fromEntries(modes.map((m) => [m, loadResults(m)])) as Record<string, ResultsLog>;
  return replayStreak(
    (d) => dayCell(logs, d).solved.length > 0,
    (d) => dayCell(logs, d).done.length >= modes.length,
    LAUNCH_DAY,
    today,
  );
}
