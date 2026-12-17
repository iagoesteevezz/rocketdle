import { describe, expect, it } from 'vitest';
import { ITEMS, ITEMS_BY_ID, LEGACY_IDS, LEGACY_LAST_DAY, SEASONS } from '../data/items';
import { dailyAnswer, guessPool } from '../modes/classic/useClassicGame';
import { compareItems } from '../modes/classic/compare';
import { buildShareText } from '../modes/classic/share';
import { searchItems } from './search';
import { msUntilNextUtcMidnight, pickForDay, puzzleNumber, utcDayNumber } from './seed';
import { EMPTY_STATS, liveStreak, recordLoss, recordWin } from './storage';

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

  it('gives arrows and partials for rarity and year', () => {
    // Octane (Common, 2015, Starter) vs Fennec (Import, 2019, Totally Awesome crate)
    const r = compareItems(byName('Octane'), byName('Fennec'));
    expect(r.type.status).toBe('correct');
    expect(r.rarity).toEqual({ status: 'wrong', direction: 'up' });
    expect(r.year).toEqual({ status: 'wrong', direction: 'up' });
    expect(r.origin.status).toBe('wrong'); // Free vs Loot

    // Fennec (2019) vs Interstellar (2020, Momentum blueprint series): one year, both loot
    const y = compareItems(byName('Fennec'), byName('Interstellar'));
    expect(y.year).toEqual({ status: 'partial', direction: 'up' });
    expect(y.origin.status).toBe('correct');
  });

  it('uses families for partial type and origin matches', () => {
    expect(compareItems(byName('Hellfire'), byName('Gold Rush')).type.status).toBe('partial'); // GE vs Boost
    expect(compareItems(byName('Hellfire'), byName('Octane')).type.status).toBe('wrong'); // GE vs Body
    expect(compareItems(byName('Dominus'), byName('Walker World')).origin.status).toBe('unknown'); // no data
    const dlcVsCrate = compareItems(byName('Dominus'), byName('Fennec')); // DLC vs Crate
    expect(dlcVsCrate.origin.status).toBe('wrong');
  });

  it('never compares a missing year as a real value', () => {
    const r = compareItems(byName('Gold Rush'), byName('Fennec'));
    expect(r.year).toEqual({ status: 'unknown' });
  });

  it('places items in the right season, with arrows across Legacy and free-to-play seasons', () => {
    const label = (n: string) => SEASONS[byName(n).season!]!.label;
    expect(label('Octane')).toBe('Launch');
    expect(label('Zomba')).toBe('Legacy 3'); // 2016-12-07
    expect(label('Fennec')).toBe('Legacy 11'); // 2019-07-01
    expect(compareItems(byName('Fennec'), byName('Interstellar')).season).toEqual({ status: 'wrong', direction: 'up' });
    expect(compareItems(byName('Zomba'), byName('Octane')).season).toEqual({ status: 'wrong', direction: 'down' });
  });

  it('only picks daily answers that have every column', () => {
    for (let d = LEGACY_LAST_DAY + 1; d < LEGACY_LAST_DAY + 60; d++) {
      const a = dailyAnswer(d);
      expect(a.year && a.season !== undefined && a.origin && a.img).toBeTruthy();
    }
  });

  it('from the first new day on, Classic only offers items with every column', () => {
    const pool = guessPool(LEGACY_LAST_DAY + 1);
    expect(pool.length).toBeGreaterThan(500);
    expect(pool.every((i) => i.year && i.season !== undefined && i.origin)).toBe(true);
    // Launch days keep the full catalogue so their answer (Gold Rush, no date) stays guessable.
    expect(guessPool(LEGACY_LAST_DAY).some((i) => i.name === 'Gold Rush')).toBe(true);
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

  it('a lost puzzle ends the streak right away, and a win the next day starts again at 1', () => {
    let s = recordWin(recordWin(EMPTY_STATS, 100, 3), 101, 4); // streak 2
    s = recordLoss(s, 102);
    expect(liveStreak(s, 102)).toBe(0);
    expect(s.maxStreak).toBe(2);
    expect(s.wins).toBe(2);
    s = recordWin(s, 103, 2);
    expect(s.currentStreak).toBe(1);
  });
});

describe('share text', () => {
  it('builds a spoiler-free grid', () => {
    const secret = ITEMS_BY_ID.get(4284)!;
    const results = [compareItems(byName('Octane'), secret), compareItems(secret, secret)];
    const text = buildShareText({ puzzle: 7, results, url: 'https://x.test' });
    expect(text).toContain('Rocketdle #7');
    expect(text).toContain('Solved in 2/8');
    expect(text).toContain('🟩🟩🟩🟩🟩🟩🟩\n'); // one square per attribute (7)
    expect(text).not.toContain('Fennec');
  });

  it('counts skipped turns as guesses and shows them as a skip line', () => {
    const secret = ITEMS_BY_ID.get(4284)!;
    const text = buildShareText({ puzzle: 7, results: [null, null, compareItems(secret, secret)], url: 'u' });
    expect(text).toContain('Solved in 3/8');
    expect(text.match(/⏭️ skipped/g)).toHaveLength(2);
  });

  it('says when the puzzle was missed', () => {
    const secret = ITEMS_BY_ID.get(4284)!;
    const results = Array.from({ length: 8 }, () => compareItems(byName('Octane'), secret));
    const text = buildShareText({ puzzle: 7, results, url: 'u', lost: true });
    expect(text).toContain('Missed it, 8/8');
  });
});
