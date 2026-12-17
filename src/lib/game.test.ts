import { describe, expect, it } from 'vitest';
import { ITEMS, ITEMS_BY_ID } from '../data/items';
import { compareItems } from '../modes/classic/compare';
import { buildShareText } from '../modes/classic/share';
import { searchItems } from './search';
import { msUntilNextUtcMidnight, pickForDay, puzzleNumber, utcDayNumber } from './seed';
import { EMPTY_STATS, liveStreak, recordWin } from './storage';

const byName = (name: string) => ITEMS.find((i) => i.name === name)!;

describe('daily seed', () => {
  it('is deterministic and UTC based', () => {
    const a = utcDayNumber(new Date('2026-12-17T00:00:01Z'));
    const b = utcDayNumber(new Date('2026-12-17T23:59:59Z'));
    expect(a).toBe(b);
    expect(puzzleNumber(a)).toBe(1);
    expect(pickForDay(ITEMS, a, 's').id).toBe(pickForDay(ITEMS, a, 's').id);
  });

  it('uses every item once per cycle and never repeats on consecutive days', () => {
    const start = 30_000;
    const len = ITEMS.length;
    const firstCycleStart = Math.ceil(start / len) * len;
    const ids = Array.from({ length: len }, (_, i) => pickForDay(ITEMS, firstCycleStart + i, 's').id);
    expect(new Set(ids).size).toBe(len);
    for (let d = start; d < start + len * 5; d++) {
      expect(pickForDay(ITEMS, d, 's').id).not.toBe(pickForDay(ITEMS, d + 1, 's').id);
    }
  });

  it('counts down to the next UTC midnight', () => {
    expect(msUntilNextUtcMidnight(new Date('2026-12-17T23:00:00Z'))).toBe(3_600_000);
  });
});

describe('compareItems', () => {
  it('marks an identical item fully correct', () => {
    const r = compareItems(byName('Fennec'), byName('Fennec'));
    expect(Object.values(r).every((c) => c.status === 'correct')).toBe(true);
  });

  it('gives arrows and partials for rarity and year', () => {
    // Octane: Body Common 2015 Starter  vs  Fennec: Body Import 2020 Item Shop
    const r = compareItems(byName('Octane'), byName('Fennec'));
    expect(r.type.status).toBe('correct');
    expect(r.rarity).toEqual({ status: 'wrong', direction: 'up' });
    expect(r.year).toEqual({ status: 'wrong', direction: 'up' });
    expect(r.source.status).toBe('wrong'); // Free vs Purchase

    const y = compareItems(byName('Dominus GT'), byName('Endo')); // 2016 vs 2017, Crate vs Crate
    expect(y.year).toEqual({ status: 'partial', direction: 'up' });
    expect(y.source.status).toBe('correct');
  });

  it('uses groups for partial type/source matches', () => {
    const r = compareItems(byName('Hellfire'), byName('Gold Rush')); // GE vs Boost, Crate vs Reward
    expect(r.type.status).toBe('partial');
    expect(r.source.status).toBe('wrong');
    const s = compareItems(byName('Interstellar'), byName('Zomba')); // Blueprint vs Crate
    expect(s.source.status).toBe('partial');
  });
});

describe('search', () => {
  it('matches prefixes, aliases and accents, and skips guessed items', () => {
    expect(searchItems(ITEMS, 'oct', new Set())[0]!.name).toBe('Octane');
    expect(searchItems(ITEMS, 'alpha boost', new Set()).map((i) => i.name)).toContain('Gold Rush');
    expect(searchItems(ITEMS, 'oct', new Set([23])).map((i) => i.name)).not.toContain('Octane');
  });
});

describe('stats', () => {
  it('extends a streak on consecutive days and resets after a gap', () => {
    let s = recordWin(EMPTY_STATS, 100, 3);
    s = recordWin(s, 101, 5);
    expect(s.currentStreak).toBe(2);
    expect(recordWin(s, 101, 9)).toBe(s); // same day twice is ignored
    expect(liveStreak(s, 102)).toBe(2);
    expect(liveStreak(s, 103)).toBe(0);
    s = recordWin(s, 105, 1);
    expect(s.currentStreak).toBe(1);
    expect(s.maxStreak).toBe(2);
  });
});

describe('share text', () => {
  it('builds a spoiler-free grid', () => {
    const secret = ITEMS_BY_ID.get(4284)!;
    const results = [compareItems(byName('Octane'), secret), compareItems(secret, secret)];
    const text = buildShareText({ puzzle: 7, results, url: 'https://x.test' });
    expect(text).toContain('Rocketdle #7');
    expect(text).toContain('Solved in 2 guesses');
    expect(text).toContain('🟩🟩🟩🟩🟩🟩');
    expect(text).not.toContain('Fennec');
  });
});
