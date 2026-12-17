import { LAUNCH_DATE_UTC } from './seed';

/**
 * Versus links: a spoiler-free result card packed into the URL, so friends can compare a day
 * without a backend. Only outcomes travel (solved in n / missed / score), never an answer.
 *
 * Wire format (v1), base64url of UTF-8:  1|<day base36>|<entries>|<name>
 *   entries = comma-separated <mode letter><kind><value>, kind w = solved in value turns,
 *   l = missed after value turns, s = score out of 10 (Higher or Lower).
 * Decoding is tolerant: anything malformed is dropped instead of breaking the page.
 */

export const VERSUS_VERSION = 1;
export const NAME_MAX = 20;

export interface ModeOutcome {
  /** Solved (guess modes) / finished (Higher or Lower). */
  won: boolean;
  /** Turns used, or the score out of 10. */
  value: number;
}

export interface VersusCard {
  day: number;
  name: string;
  results: Record<string, ModeOutcome>;
}

/** One letter per mode keeps links short. New modes take a free letter; old links keep working. */
const LETTER: Record<string, string> = { classic: 'c', silhouette: 's', explosion: 'e', rarer: 'r' };
const MODE_BY_LETTER = Object.fromEntries(Object.entries(LETTER).map(([id, l]) => [l, id]));
/** Modes scored out of 10 instead of by turns. */
const SCORE_MODES = new Set(['rarer']);
const MAX_TURNS = 8;
const MAX_SCORE = 10;

const LAUNCH_DAY = Math.floor(LAUNCH_DATE_UTC / 86_400_000);
/** Generous upper bound so a corrupted day can't produce absurd dates. */
const MAX_DAY = LAUNCH_DAY + 365 * 50;

export function cleanName(raw: string): string {
  // Strip control characters and the field separator, collapse spaces.
  return Array.from(raw.replace(/[\u0000-\u001f\u007f|]/g, '').replace(/\s+/g, ' ').trim())
    .slice(0, NAME_MAX)
    .join('')
    .trim();
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(data: string): string | null {
  try {
    const b64 = data.replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

function validOutcome(modeId: string, o: ModeOutcome): boolean {
  if (!Number.isInteger(o.value)) return false;
  if (SCORE_MODES.has(modeId)) return o.won && o.value >= 0 && o.value <= MAX_SCORE;
  return o.value >= 1 && o.value <= MAX_TURNS && (o.won || o.value === MAX_TURNS);
}

export function encodeVersus(card: VersusCard): string {
  const entries = Object.entries(card.results)
    .filter(([id, o]) => LETTER[id] && validOutcome(id, o))
    .map(([id, o]) => `${LETTER[id]}${SCORE_MODES.has(id) ? 's' : o.won ? 'w' : 'l'}${o.value}`)
    .join(',');
  return toBase64Url([VERSUS_VERSION, card.day.toString(36), entries, cleanName(card.name)].join('|'));
}

export function decodeVersus(payload: string | undefined): VersusCard | null {
  if (!payload || payload.length > 400 || !/^[A-Za-z0-9_-]+$/.test(payload)) return null;
  const text = fromBase64Url(payload);
  if (!text) return null;
  const [version, dayRaw, entries = '', ...nameParts] = text.split('|');
  if (version !== String(VERSUS_VERSION) || !dayRaw || !/^[0-9a-z]+$/.test(dayRaw)) return null;
  const day = parseInt(dayRaw, 36);
  if (!Number.isFinite(day) || day < LAUNCH_DAY || day > MAX_DAY) return null;

  const results: Record<string, ModeOutcome> = {};
  for (const entry of entries.split(',')) {
    const m = /^([a-z])([wls])(\d{1,2})$/.exec(entry);
    if (!m) continue;
    const modeId = MODE_BY_LETTER[m[1]!];
    if (!modeId || results[modeId]) continue;
    const kind = m[2]!;
    if ((kind === 's') !== SCORE_MODES.has(modeId)) continue;
    const outcome = { won: kind !== 'l', value: Number(m[3]) };
    if (validOutcome(modeId, outcome)) results[modeId] = outcome;
  }
  return { day, name: cleanName(nameParts.join('|')), results };
}

export type Verdict = 'you' | 'them' | 'draw';

/**
 * Who took a mode. Guess modes: solving beats missing, then fewer turns wins.
 * Higher or Lower: the higher score. Null when either side hasn't finished it.
 */
export function compareOutcome(modeId: string, you: ModeOutcome | undefined, them: ModeOutcome | undefined): Verdict | null {
  if (!you || !them) return null;
  if (SCORE_MODES.has(modeId)) return you.value === them.value ? 'draw' : you.value > them.value ? 'you' : 'them';
  if (you.won !== them.won) return you.won ? 'you' : 'them';
  if (!you.won) return 'draw';
  return you.value === them.value ? 'draw' : you.value < them.value ? 'you' : 'them';
}

export const isScoreMode = (modeId: string) => SCORE_MODES.has(modeId);
export const versusModes = () => Object.keys(LETTER);
