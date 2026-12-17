/** Versioned, crash-proof localStorage access. Storage can be missing (private mode, blocked cookies). */

export const STORAGE_PREFIX = 'rocketdle:v1:';
const PREFIX = STORAGE_PREFIX;

export function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? ({ ...fallback, ...JSON.parse(raw) } as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeJSON(key: string, value: unknown): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* quota or disabled storage: the game still works, it just won't persist */
  }
}

// ── Per-mode stats ───────────────────────────────────────────────────────────

export interface Stats {
  played: number;
  wins: number;
  currentStreak: number;
  maxStreak: number;
  /** day number of the last win, used to compute streak continuity */
  lastWonDay: number | null;
  /** guesses-needed → count */
  distribution: Record<string, number>;
  totalGuesses: number;
}

export const EMPTY_STATS: Stats = {
  played: 0,
  wins: 0,
  currentStreak: 0,
  maxStreak: 0,
  lastWonDay: null,
  distribution: {},
  totalGuesses: 0,
};

export const loadStats = (modeId: string) => readJSON<Stats>(`stats:${modeId}`, EMPTY_STATS);
export const saveStats = (modeId: string, s: Stats) => writeJSON(`stats:${modeId}`, s);

/** A streak survives as long as you won yesterday or today. */
export function liveStreak(stats: Stats, today: number): number {
  if (stats.lastWonDay === null) return 0;
  return today - stats.lastWonDay <= 1 ? stats.currentStreak : 0;
}

/** Ran out of guesses: the streak ends. Idempotent for a day already won. */
export function recordLoss(stats: Stats, day: number): Stats {
  if (stats.lastWonDay === day) return stats;
  return { ...stats, currentStreak: 0, lastWonDay: stats.lastWonDay };
}

export function recordWin(stats: Stats, day: number, guesses: number): Stats {
  if (stats.lastWonDay === day) return stats; // idempotent
  const streak = stats.lastWonDay === day - 1 ? stats.currentStreak + 1 : 1;
  const bucket = String(guesses);
  return {
    ...stats,
    wins: stats.wins + 1,
    currentStreak: streak,
    maxStreak: Math.max(stats.maxStreak, streak),
    lastWonDay: day,
    totalGuesses: stats.totalGuesses + guesses,
    distribution: { ...stats.distribution, [bucket]: (stats.distribution[bucket] ?? 0) + 1 },
  };
}

// ── Settings ─────────────────────────────────────────────────────────────────

export type ThemeId = 'arena' | 'champion' | 'neon';
export type Lang = 'en' | 'es';

export interface Settings {
  colorblind: boolean;
  reduceMotion: boolean;
  /** Visual theme, applied as <html data-theme>. */
  theme: ThemeId;
  /** UI language. */
  lang: Lang;
  /** Daily "new puzzle" reminder (browser notifications). */
  notify: boolean;
}

const browserLang = (): Lang => {
  try {
    return navigator.language?.toLowerCase().startsWith('es') ? 'es' : 'en';
  } catch {
    return 'en';
  }
};

export const DEFAULT_SETTINGS: Settings = {
  colorblind: false,
  reduceMotion: false,
  theme: 'arena',
  lang: browserLang(),
  notify: false,
};

export const loadSettings = () => readJSON<Settings>('settings', DEFAULT_SETTINGS);
export const saveSettings = (s: Settings) => writeJSON('settings', s);

/** Every Rocketdle key in this browser with its raw value (for the privacy page). */
export function storedKeys(): string[] {
  try {
    return Object.keys(localStorage).filter((k) => k.startsWith(STORAGE_PREFIX));
  } catch {
    return [];
  }
}
