import { RARITIES } from '../../data/items';
import type { PoolItem } from '../../data/pools';
import { hashString, mulberry32 } from '../../lib/seed';

export const RARER_ID = 'rarer';
export const DAILY_ROUNDS = 10;

export type Pair = [PoolItem, PoolItem];

export const rank = (item: PoolItem) => RARITIES.indexOf(item.rarity);

/** Index (0 or 1) of the rarer item. Pairs never tie, so there is always one answer. */
export const rarerSide = ([a, b]: Pair): 0 | 1 => (rank(a) > rank(b) ? 0 : 1);

/** Draws a pair of different rarities, never reusing an item from `used`. */
export function drawPair(pool: readonly PoolItem[], rand: () => number, used: Set<number>): Pair {
  const pick = () => {
    for (let tries = 0; tries < 500; tries++) {
      const item = pool[Math.floor(rand() * pool.length)]!;
      if (!used.has(item.id)) return item;
    }
    return pool[Math.floor(rand() * pool.length)]!; // pool exhausted: allow repeats
  };
  for (;;) {
    const a = pick();
    const b = pick();
    if (a.id !== b.id && rank(a) !== rank(b)) {
      used.add(a.id);
      used.add(b.id);
      return [a, b];
    }
  }
}

/** Today's rounds, identical for every player. */
export function dailyPairs(pool: readonly PoolItem[], day: number): Pair[] {
  const rand = mulberry32(hashString(`rocketdle-rarer:${day}`));
  const used = new Set<number>();
  return Array.from({ length: DAILY_ROUNDS }, () => drawPair(pool, rand, used));
}

export function buildRarerShare(opts: { puzzle: number | null; answers: boolean[]; url: string }) {
  const { puzzle, answers, url } = opts;
  const score = answers.filter(Boolean).length;
  const title = puzzle === null ? 'Rocketdle · Higher or Lower (Practice) ⚖️' : `Rocketdle #${puzzle} · Higher or Lower ⚖️`;
  const line = puzzle === null ? `${score} in a row` : `${score}/${answers.length}`;
  const squares = answers.map((ok) => (ok ? '🟩' : '🟥')).join('');
  return [title, line, '', squares, '', url].join('\n');
}
