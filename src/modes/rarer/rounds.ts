import { translate } from '../../lib/i18n';
import type { Lang } from '../../lib/storage';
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
  return seededPairs(pool, `rocketdle-rarer:${day}`);
}

/** A private match's rounds: fixed by its code, drawn from the practice pool. */
export function matchPairs(pool: readonly PoolItem[], code: string): Pair[] {
  return seededPairs(pool, `rocketdle-rarer-match:${code}`);
}

function seededPairs(pool: readonly PoolItem[], seed: string): Pair[] {
  const rand = mulberry32(hashString(seed));
  const used = new Set<number>();
  return Array.from({ length: DAILY_ROUNDS }, () => drawPair(pool, rand, used));
}

export function buildRarerShare(opts: { puzzle: number | null; answers: boolean[]; url: string; title?: string; lang?: Lang }) {
  const { puzzle, answers, url, lang = 'en' } = opts;
  const tr = (en: string, es: string) => translate({ en, es }, lang);
  const mode = tr('Higher or Lower', 'Más o menos');
  const score = answers.filter(Boolean).length;
  const title =
    opts.title ?? (puzzle === null ? `Rocketdle · ${mode} (${tr('Practice', 'Práctica')}) ⚖️` : `Rocketdle #${puzzle} · ${mode} ⚖️`);
  // Practice is an endless run; daily, archive and match games are 10 fixed rounds.
  const line = puzzle === null && !opts.title ? tr(`${score} in a row`, `${score} seguidos`) : `${score}/${answers.length}`;
  const squares = answers.map((ok) => (ok ? '🟩' : '🟥')).join('');
  return [title, line, '', squares, '', url].join('\n');
}
