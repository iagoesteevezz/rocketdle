import { describe, expect, it } from 'vitest';
import { LEGACY_LAST_DAY } from '../data/items';
import { BODIES, EXPLOSIONS, rarerPoolForDay } from '../data/pools';
import { dailyAnswer } from '../modes/classic/useClassicGame';
import { dailyPairs, rank } from '../modes/rarer/rounds';
import { answerFor, LAUNCH_DAY, pastDays } from './answers';
import { pickForDay, puzzleNumber } from './seed';

const DAYS = [LAUNCH_DAY, LAUNCH_DAY + 1, LAUNCH_DAY + 2, LAUNCH_DAY + 40, LAUNCH_DAY + 400];

describe('answerFor', () => {
  it('launch day is puzzle #1 and the legacy boundary', () => {
    expect(puzzleNumber(LAUNCH_DAY)).toBe(1);
    expect(LAUNCH_DAY).toBe(LEGACY_LAST_DAY);
  });

  it('Classic matches the game, legacy pool included', () => {
    expect(answerFor('classic', LEGACY_LAST_DAY).item.name).toBe('Gold Rush');
    for (const d of DAYS) expect(answerFor('classic', d).item.id).toBe(dailyAnswer(d).id);
  });

  it('Silhouette and Goal Explosion match useDailyGuess (salt rocketdle-<mode>)', () => {
    for (const d of DAYS) {
      expect(answerFor('silhouette', d).item.id).toBe(pickForDay(BODIES, d, 'rocketdle-silhouette').id);
      expect(answerFor('explosion', d).item.id).toBe(pickForDay(EXPLOSIONS, d, 'rocketdle-explosion').id);
    }
  });

  it('Higher or Lower gives the 10 daily matchups with the rarer side marked', () => {
    const { rounds } = answerFor('rarer', LEGACY_LAST_DAY);
    expect(rounds).toHaveLength(10);
    expect(rounds[0]!.pair.map((p) => p.name)).toEqual(['Seal the Goal', 'Road Hog XL']);
    for (const d of DAYS) {
      const expected = dailyPairs(rarerPoolForDay(d), d);
      const got = answerFor('rarer', d).rounds;
      expect(got.map((r) => r.pair.map((p) => p.id))).toEqual(expected.map((p) => p.map((x) => x.id)));
      for (const r of got) {
        const winner = r.pair[r.rarer];
        const loser = r.pair[1 - r.rarer]!;
        expect(rank(winner)).toBeGreaterThan(rank(loser));
      }
    }
  });
});

describe('pastDays', () => {
  it('is empty on launch day', () => {
    expect(pastDays(LAUNCH_DAY)).toEqual([]);
  });
  it('lists finished days newest first, never today', () => {
    expect(pastDays(LAUNCH_DAY + 3)).toEqual([LAUNCH_DAY + 2, LAUNCH_DAY + 1, LAUNCH_DAY]);
  });
});
