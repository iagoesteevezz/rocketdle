import type { RLItem } from '../data/items';
import { BODIES, EXPLOSIONS, rarerPoolForDay, type PoolItem } from '../data/pools';
import { dailyAnswer } from '../modes/classic/useClassicGame';
import { dailyPairs, rarerSide, type Pair } from '../modes/rarer/rounds';
import { LAUNCH_DATE_UTC, pickForDay } from './seed';

/**
 * "What was the answer on day N?", computed exactly the way each game picks it.
 * Only ever call this for days that are already over (never today's or a future day: spoilers).
 */
export type DayAnswer =
  | { mode: 'classic'; item: RLItem }
  | { mode: 'silhouette' | 'explosion'; item: PoolItem }
  | { mode: 'rarer'; rounds: { pair: Pair; rarer: 0 | 1 }[] };

/** Modes whose daily answer we can show, in display order. */
export const ANSWER_MODES = ['classic', 'silhouette', 'explosion', 'rarer'] as const;
export type AnswerMode = (typeof ANSWER_MODES)[number];

export const LAUNCH_DAY = Math.floor(LAUNCH_DATE_UTC / 86_400_000);

// Same salts as useDailyGuess (`rocketdle-<modeId>`).
const guessPick = (pool: readonly PoolItem[], modeId: string, day: number) => pickForDay(pool, day, `rocketdle-${modeId}`);

export function answerFor(modeId: 'classic', day: number): Extract<DayAnswer, { mode: 'classic' }>;
export function answerFor(modeId: 'silhouette' | 'explosion', day: number): Extract<DayAnswer, { mode: 'silhouette' | 'explosion' }>;
export function answerFor(modeId: 'rarer', day: number): Extract<DayAnswer, { mode: 'rarer' }>;
export function answerFor(modeId: AnswerMode, day: number): DayAnswer;
export function answerFor(modeId: AnswerMode, day: number): DayAnswer {
  switch (modeId) {
    case 'classic':
      return { mode: 'classic', item: dailyAnswer(day) };
    case 'silhouette':
      return { mode: 'silhouette', item: guessPick(BODIES, 'silhouette', day) };
    case 'explosion':
      return { mode: 'explosion', item: guessPick(EXPLOSIONS, 'explosion', day) };
    case 'rarer':
      return {
        mode: 'rarer',
        rounds: dailyPairs(rarerPoolForDay(day), day).map((pair) => ({ pair, rarer: rarerSide(pair) })),
      };
  }
}

/** Days whose answers may be shown: launch day up to (not including) today, newest first. */
export function pastDays(today: number): number[] {
  const out: number[] = [];
  for (let d = today - 1; d >= LAUNCH_DAY; d--) out.push(d);
  return out;
}
