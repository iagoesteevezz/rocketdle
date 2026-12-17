import { readJSON, writeJSON } from './storage';

/**
 * Per-day results log, one entry per finished DAILY or ARCHIVE puzzle (never practice or private matches).
 * Stored under `results:<modeId>` as { [day]: DayResult }. Used by the streak calendar, the archive list,
 * "my statistics" and versus. Stats (storage.ts) remain the source of truth for streak counters.
 */
export interface DayResult {
  /** true = solved / finished. Higher or Lower always counts as finished (won=true) once all rounds are played. */
  won: boolean;
  /** Turns used (guess modes, skips included) or score out of 10 (Higher or Lower). */
  value: number;
  /** Played on its own day ('daily') or later from the archive ('archive'). */
  via: 'daily' | 'archive';
  /** ms timestamp when it was finished. */
  at: number;
}

export type ResultsLog = Record<string, DayResult>;

const key = (modeId: string) => `results:${modeId}`;

export function loadResults(modeId: string): ResultsLog {
  return readJSON<ResultsLog>(key(modeId), {});
}

/** Records a finished puzzle. Idempotent: the first result for a day wins. */
export function saveResult(modeId: string, day: number, result: Omit<DayResult, 'at'>): void {
  const log = loadResults(modeId);
  if (log[day]) return;
  writeJSON(key(modeId), { ...log, [day]: { ...result, at: Date.now() } });
}

export function resultFor(modeId: string, day: number): DayResult | null {
  return loadResults(modeId)[day] ?? null;
}
