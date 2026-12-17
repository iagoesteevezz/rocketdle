import { beforeEach, describe, expect, it } from 'vitest';
import { BODIES, EXPLOSIONS, RARER_POOL } from '../data/pools';
import { ANSWER_POOL } from '../modes/classic/useClassicGame';
import { matchPairs } from '../modes/rarer/rounds';
import { finishMatch, loadRecentMatches, newMatchCode, parseMatchCode, pickForMatch, RECENT_LIMIT, touchMatch } from './match';
import { mulberry32 } from './seed';

// Minimal in-memory localStorage for the recent list.
const mem = new Map<string, string>();
beforeEach(() => {
  mem.clear();
  globalThis.localStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
    clear: () => mem.clear(),
    key: () => null,
    length: 0,
  } as Storage;
});

describe('match codes', () => {
  it('are 6 unambiguous characters and parse case-insensitively', () => {
    const rand = mulberry32(42);
    for (let i = 0; i < 200; i++) {
      const code = newMatchCode(rand);
      expect(code).toMatch(/^[A-HJKMNP-Z2-9]{6}$/);
      expect(parseMatchCode(code.toLowerCase())).toBe(code);
    }
    expect(parseMatchCode('ab')).toBeNull();
    expect(parseMatchCode('../x')).toBeNull();
    expect(parseMatchCode(undefined)).toBeNull();
  });
});

describe('match secrets', () => {
  it('are the same for a code on every device, and differ between codes', () => {
    for (const [mode, pool] of [
      ['classic', ANSWER_POOL],
      ['silhouette', BODIES],
      ['explosion', EXPLOSIONS],
    ] as [string, readonly { id: number }[]][]) {
      const a = pickForMatch(pool, mode, 'K7Q2XM');
      expect(pickForMatch([...pool].reverse(), mode, 'K7Q2XM').id).toBe(a.id);
      const ids = new Set(['AAAAAA', 'BBBBBB', 'CCCCCC', 'DDDDDD', 'EEEEEE'].map((c) => pickForMatch(pool, mode, c).id));
      expect(ids.size).toBeGreaterThan(1);
    }
  });

  it('Higher or Lower matches give 10 fixed pairs', () => {
    const a = matchPairs(RARER_POOL, 'K7Q2XM').map(([x, y]) => `${x.id}-${y.id}`);
    expect(a).toHaveLength(10);
    expect(matchPairs(RARER_POOL, 'K7Q2XM').map(([x, y]) => `${x.id}-${y.id}`)).toEqual(a);
    expect(matchPairs(RARER_POOL, 'ZZZZZZ').map(([x, y]) => `${x.id}-${y.id}`)).not.toEqual(a);
  });
});

describe('recent matches', () => {
  it('keeps the newest first, results stick, and the list is capped', () => {
    touchMatch('classic', 'AAAAAA', 1);
    touchMatch('rarer', 'BBBBBB', 2);
    finishMatch('classic', 'AAAAAA', { won: true, value: 3 }, 3);
    finishMatch('classic', 'AAAAAA', { won: false, value: 8 }, 4);
    touchMatch('rarer', 'BBBBBB', 5);
    const list = loadRecentMatches();
    expect(list.map((m) => m.code)).toEqual(['BBBBBB', 'AAAAAA']);
    expect(list[1]!.result).toEqual({ won: true, value: 3 });
    touchMatch('classic', 'AAAAAA', 6);
    expect(loadRecentMatches()[0]!.result).toEqual({ won: true, value: 3 });

    for (let i = 0; i < 20; i++) touchMatch('classic', `CODE${i}`, 10 + i);
    expect(loadRecentMatches()).toHaveLength(RECENT_LIMIT);
  });
});
