import { hashString } from './seed';
import { readJSON, writeJSON } from './storage';

/**
 * Private matches: a custom puzzle shared by link. The secret is derived from the mode and a short
 * random code, so everyone who opens #/match/<mode>/<code> gets the same one without a backend.
 * Matches never touch daily stats, streaks or the results log.
 */

/** No 0/O, 1/I/L: codes get read out loud and typed on phones. */
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 6;

export function newMatchCode(rand: () => number = Math.random): string {
  let code = '';
  for (let i = 0; i < CODE_LENGTH; i++) code += ALPHABET[Math.floor(rand() * ALPHABET.length)];
  return code;
}

/** Normalises a code from a URL (case-insensitive). Returns null when it can't be a match code. */
export function parseMatchCode(raw: string | undefined): string | null {
  if (!raw) return null;
  const code = raw.trim().toUpperCase();
  return /^[A-Z0-9]{4,12}$/.test(code) ? code : null;
}

export const matchSeed = (modeId: string, code: string) => hashString(`rocketdle-match:${modeId}:${code}`);

/** The match secret: the same item for a given mode + code, on every device. */
export function pickForMatch<T extends { id: number }>(pool: readonly T[], modeId: string, code: string): T {
  if (pool.length === 0) throw new Error('pickForMatch: empty pool');
  const sorted = [...pool].sort((a, b) => a.id - b.id);
  return sorted[matchSeed(modeId, code) % sorted.length]!;
}

/** Where a match's progress is saved. */
export const matchKey = (modeId: string, code: string) => `${modeId}:match:${code}`;

// ── Recently played matches ──────────────────────────────────────────────────

export interface RecentMatch {
  modeId: string;
  code: string;
  /** Last time it was opened (ms). */
  at: number;
  /** Set once the match is finished. Guess modes: turns used; Higher or Lower: score. */
  result?: { won: boolean; value: number };
}

const RECENT_KEY = 'matches:recent';
export const RECENT_LIMIT = 12;

export function loadRecentMatches(): RecentMatch[] {
  const list = readJSON<{ list: RecentMatch[] }>(RECENT_KEY, { list: [] }).list;
  return Array.isArray(list) ? list.filter((m) => m && typeof m.code === 'string' && typeof m.modeId === 'string') : [];
}

function saveRecent(list: RecentMatch[]) {
  writeJSON(RECENT_KEY, { list: list.slice(0, RECENT_LIMIT) });
}

/** Moves a match to the top of the recent list (adding it if new), keeping its result. */
export function touchMatch(modeId: string, code: string, now = Date.now()): void {
  const list = loadRecentMatches();
  const prev = list.find((m) => m.modeId === modeId && m.code === code);
  const rest = list.filter((m) => m !== prev);
  saveRecent([{ modeId, code, at: now, ...(prev?.result ? { result: prev.result } : {}) }, ...rest]);
}

/** Stores the outcome of a match. The first result sticks. */
export function finishMatch(modeId: string, code: string, result: { won: boolean; value: number }, now = Date.now()): void {
  const list = loadRecentMatches();
  const prev = list.find((m) => m.modeId === modeId && m.code === code);
  if (prev?.result) return;
  const rest = list.filter((m) => m !== prev);
  saveRecent([{ modeId, code, at: prev?.at ?? now, result }, ...rest]);
}

/** Full shareable URL of a match, keeping the site's base path. */
export function matchUrl(modeId: string, code: string, base = location.href.split('#')[0]!): string {
  return `${base}#/match/${modeId}/${code}`;
}
