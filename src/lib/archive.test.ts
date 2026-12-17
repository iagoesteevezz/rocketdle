import { beforeEach, describe, expect, it } from 'vitest';
import { BODIES } from '../data/pools';
import { backfillTodayResults } from '../modes/backfill';
import { dailyAnswer } from '../modes/classic/useClassicGame';
import { archiveKey, sourceKey, sourceShareTitle, sourceShareUrl } from '../modes/shared/source';
import { dailyKey, guessSalt } from '../modes/shared/useDailyGuess';
import { loadResults, saveResult } from './results';
import { pickForDay } from './seed';
import { writeJSON } from './storage';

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

const DAY = 20810;

describe('archive & match storage', () => {
  it('never shares a key with the daily save', () => {
    for (const mode of ['classic', 'silhouette', 'explosion', 'rarer']) {
      expect(archiveKey(mode, DAY)).not.toBe(dailyKey(mode));
      expect(sourceKey(mode, { kind: 'archive', day: DAY })).toBe(`${mode}:archive:${DAY}`);
      expect(sourceKey(mode, { kind: 'match', code: 'K7Q2XM' })).toBe(`${mode}:match:K7Q2XM`);
    }
  });

  it('share text names the archive day or the match and links back to it', () => {
    expect(sourceShareTitle({ kind: 'archive', day: 20804 }, 'Classic', '🚀')).toBe('Rocketdle #1 · Classic (Archive) 🚀');
    expect(sourceShareTitle({ kind: 'match', code: 'K7Q2XM' }, 'Silhouette', '🚗')).toContain('Private match K7Q2XM');
    expect(sourceShareUrl({ kind: 'archive', day: DAY }, 'classic', 'https://x/rocketdle/')).toBe(`https://x/rocketdle/#/archive/classic/${DAY}`);
    expect(sourceShareUrl({ kind: 'match', code: 'AB12CD' }, 'rarer', 'https://x/')).toBe('https://x/#/match/rarer/AB12CD');
  });
});

describe('results log', () => {
  it('first result for a day sticks', () => {
    saveResult('classic', DAY, { won: true, value: 3, via: 'daily' });
    saveResult('classic', DAY, { won: false, value: 8, via: 'archive' });
    expect(loadResults('classic')[DAY]).toMatchObject({ won: true, value: 3, via: 'daily' });
  });

  it('backfills finished dailies saved before the log existed', () => {
    const answer = dailyAnswer(DAY).id;
    writeJSON(dailyKey('classic'), { day: DAY, guesses: [-1, 999999, answer] });
    const body = pickForDay(BODIES, DAY, guessSalt('silhouette')).id;
    writeJSON(dailyKey('silhouette'), { day: DAY, guesses: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => (n === body ? -n : n)) });
    writeJSON(dailyKey('explosion'), { day: DAY, guesses: [1, 2] }); // still playing
    writeJSON('rarer:daily', { day: DAY, answers: [true, true, false, true, true, true, true, false, true, true] });

    backfillTodayResults(DAY);
    expect(loadResults('classic')[DAY]).toMatchObject({ won: true, value: 3, via: 'daily' });
    expect(loadResults('silhouette')[DAY]).toMatchObject({ won: false, value: 8 });
    expect(loadResults('explosion')[DAY]).toBeUndefined();
    expect(loadResults('rarer')[DAY]).toMatchObject({ won: true, value: 8 });
  });

  it('ignores saves from another day', () => {
    writeJSON(dailyKey('classic'), { day: DAY - 1, guesses: [dailyAnswer(DAY - 1).id] });
    backfillTodayResults(DAY);
    expect(loadResults('classic')).toEqual({});
  });
});
