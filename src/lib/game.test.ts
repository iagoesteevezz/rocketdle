import { describe, expect, it } from 'vitest';
import { ITEMS, ITEMS_BY_ID, LEGACY_IDS, LEGACY_LAST_DAY } from '../data/items';
import { dailyAnswer } from '../modes/classic/useClassicGame';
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
    const pool = ITEMS.slice(0, 60);
    const start = 30_000;
    const len = pool.length;
    const firstCycleStart = Math.ceil(start / len) * len;
    const ids = Array.from({ length: len }, (_, i) => pickForDay(pool, firstCycleStart + i, 's').id);
    expect(new Set(ids).size).toBe(len);
    for (let d = start; d < start + len * 5; d++) {
      expect(pickForDay(pool, d, 's').id).not.toBe(pickForDay(pool, d + 1, 's').id);
    }
  });

  it('keeps days already played on the launch catalogue, then switches to the big one', () => {
    expect(ITEMS.filter((i) => LEGACY_IDS.has(i.id))).toHaveLength(LEGACY_IDS.size);
    for (let d = LEGACY_LAST_DAY - 3; d <= LEGACY_LAST_DAY; d++) expect(LEGACY_IDS.has(dailyAnswer(d).id)).toBe(true);
    // From the next day on, answers come from the full answer pool (Rare or better, not Limited).
    const later = Array.from({ length: 30 }, (_, i) => dailyAnswer(LEGACY_LAST_DAY + 1 + i));
    expect(later.every((i) => i.answer)).toBe(true);
    expect(later.some((i) => !LEGACY_IDS.has(i.id))).toBe(true);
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

  it('gives arrows and partials for rarity and release order', () => {
    // Octane (#23, Common) vs Fennec (#4284, Import): same type, secret rarer and added later
    const r = compareItems(byName('Octane'), byName('Fennec'));
    expect(r.type.status).toBe('correct');
    expect(r.rarity).toEqual({ status: 'wrong', direction: 'up' });
    expect(r.added).toEqual({ status: 'wrong', direction: 'up' });

    // Hellfire (#1908) vs Fireworks (#1905): added at the same time, secret slightly earlier
    const y = compareItems(byName('Hellfire'), byName('Fireworks'));
    expect(y.added).toEqual({ status: 'partial', direction: 'down' });
  });

  it('uses families for partial type matches', () => {
    expect(compareItems(byName('Hellfire'), byName('Gold Rush')).type.status).toBe('partial'); // GE vs Boost
    expect(compareItems(byName('Hellfire'), byName('Octane')).type.status).toBe('wrong'); // GE vs Body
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
    expect(text).toContain('🟩🟩🟩🟩🟩\n'); // one square per attribute (5)
    expect(text).not.toContain('Fennec');
  });
});
