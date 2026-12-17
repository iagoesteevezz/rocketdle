import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LEGACY_LAST_DAY } from '../data/items';
import { BODIES, EXPLOSIONS, RARER_POOL, rarerPoolForDay } from '../data/pools';
import { dailyAnswer } from '../modes/classic/useClassicGame';
import { buildRarerShare, DAILY_ROUNDS, dailyPairs, rank, rarerSide } from '../modes/rarer/rounds';
import { buildGuessShare } from '../modes/shared/share';
import { pickForDay } from './seed';

const publicFile = (url: string) => join(process.cwd(), 'public', url.replace(/^\/(rocketdle\/)?/, ''));

describe('mode pools', () => {
  it.each([
    ['bodies', BODIES],
    ['explosions', EXPLOSIONS],
    ['rarer', RARER_POOL],
  ] as const)('%s: unique ids and names, every image on disk', (_, pool) => {
    expect(pool.length).toBeGreaterThan(50);
    expect(new Set(pool.map((p) => p.id)).size).toBe(pool.length);
    if (pool !== RARER_POOL) expect(new Set(pool.map((p) => p.name.toLowerCase())).size).toBe(pool.length);
    for (const p of pool) {
      expect(existsSync(publicFile(p.image)), p.image).toBe(true);
      if (p.mask) expect(existsSync(publicFile(p.mask)), p.mask).toBe(true);
    }
  });

  it('keeps Limited out of Higher or Lower', () => {
    expect(RARER_POOL.some((p) => p.rarity === 'Limited')).toBe(false);
  });

  it('gives each mode its own daily answer sequence', () => {
    const day = 20804;
    expect(pickForDay(BODIES, day, 'rocketdle-silhouette').id).toBe(pickForDay(BODIES, day, 'rocketdle-silhouette').id);
    const week = Array.from({ length: 7 }, (_, i) => pickForDay(EXPLOSIONS, day + i, 'rocketdle-explosion').id);
    expect(new Set(week).size).toBe(7);
  });
});

describe('catalogue expansion keeps puzzles already played', () => {
  it('Classic on 2026-12-17 is still Gold Rush', () => {
    expect(dailyAnswer(LEGACY_LAST_DAY).name).toBe('Gold Rush');
  });

  it('Higher or Lower on 2026-12-17 still opens with Seal the Goal vs Road Hog XL', () => {
    const [a, b] = dailyPairs(rarerPoolForDay(LEGACY_LAST_DAY), LEGACY_LAST_DAY)[0]!;
    expect([a.name, b.name]).toEqual(['Seal the Goal', 'Road Hog XL']);
  });

  it('later days use the much bigger pools', () => {
    expect(rarerPoolForDay(LEGACY_LAST_DAY + 1).length).toBeGreaterThan(rarerPoolForDay(LEGACY_LAST_DAY).length * 3);
  });
});

describe('Higher or Lower rounds', () => {
  it('is deterministic, never ties and never repeats an item in a day', () => {
    for (const day of [20804, 20805, 21000]) {
      const pairs = dailyPairs(RARER_POOL, day);
      expect(pairs).toHaveLength(DAILY_ROUNDS);
      expect(pairs.map(([a, b]) => `${a.id}-${b.id}`)).toEqual(dailyPairs(RARER_POOL, day).map(([a, b]) => `${a.id}-${b.id}`));
      const ids = pairs.flatMap(([a, b]) => [a.id, b.id]);
      expect(new Set(ids).size).toBe(ids.length);
      for (const pair of pairs) {
        expect(rank(pair[0])).not.toBe(rank(pair[1]));
        const winner = pair[rarerSide(pair)];
        const loser = pair[1 - rarerSide(pair)]!;
        expect(rank(winner)).toBeGreaterThan(rank(loser));
      }
    }
  });

  it('shares a spoiler-free score line', () => {
    const text = buildRarerShare({ puzzle: 3, answers: [true, false, true], url: 'https://x.test/rocketdle/' });
    expect(text).toContain('Rocketdle #3 · Higher or Lower');
    expect(text).toContain('2/3');
    expect(text).toContain('🟩🟥🟩');
  });
});

describe('guess share', () => {
  it('counts turns out of 8, shows skips, and never names the items', () => {
    const chips = [
      { id: -1, name: 'Skipped', status: 'skip' },
      { id: 2, name: 'n2', status: 'wrong' },
      { id: 3, name: 'n3', status: 'correct' },
    ] as const;
    const text = buildGuessShare({ mode: 'Silhouette', icon: '🚗', puzzle: 5, chips: [...chips], url: 'u' });
    expect(text).toContain('Solved in 3/8');
    expect(text).toContain('⏭️🟥🟩');
    expect(text).not.toContain('n3');
  });

  it('says when the puzzle was missed', () => {
    const chips = Array.from({ length: 8 }, (_, i) => ({ id: i, name: `n${i}`, status: 'wrong' }) as const);
    const text = buildGuessShare({ mode: 'Goal Explosion', icon: '💥', puzzle: 5, chips: [...chips], url: 'u', lost: true });
    expect(text).toContain('Missed it, 8/8');
    expect(text).toContain('🟥'.repeat(8));
  });
});
