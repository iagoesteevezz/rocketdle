import { describe, expect, it } from 'vitest';
import { divisionDays, rankFor, replayStreak } from './rank';

const run = (won: number[], today: number, full: number[] = []) =>
  replayStreak((d) => won.includes(d), (d) => full.includes(d), 1, today);
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

describe('ranks', () => {
  it('maps streak days to Rocket League tiers and divisions', () => {
    expect(rankFor(0)).toBeNull();
    expect(rankFor(1)).toEqual({ tier: 0, division: 1 });
    expect(rankFor(6)).toEqual({ tier: 0, division: 3 });
    expect(rankFor(7)).toEqual({ tier: 1, division: 1 });
    expect(rankFor(500)).toEqual({ tier: 7, division: null });
    expect(divisionDays(0)).toEqual([1, 3, 5]);
  });

  it('counts won days and does not punish an unplayed today', () => {
    expect(run(range(1, 3), 4)).toMatchObject({ streak: 3, asleep: false });
  });

  it('loses only a one-day streak without freezes', () => {
    expect(run([1], 3)).toMatchObject({ streak: 0, asleep: false });
    expect(run([1, 2], 4)).toMatchObject({ streak: 2, asleep: true });
  });

  it('earns freezes on day 7 (new tier too) and spends them on missed days', () => {
    expect(run(range(1, 7), 8)).toMatchObject({ streak: 7, freezes: 2 });
    expect(run(range(1, 7), 10)).toMatchObject({ streak: 7, freezes: 0, asleep: false });
    expect(run(range(1, 7), 11)).toMatchObject({ streak: 7, asleep: true });
  });

  it('wakes intact with two freezes after finishing every mode', () => {
    expect(run([1, 2, 10], 11, [10])).toMatchObject({ streak: 2, freezes: 2, asleep: false });
    expect(run([1, 2, 10, 11], 12, [10])).toMatchObject({ streak: 3, asleep: false });
  });
});
