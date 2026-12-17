import { describe, expect, it } from 'vitest';
import type { ResultsLog } from './results';
import { calendarWeeks, dayCell, dayCells, streakRuns, weekday } from './streaks';

const L = 20804; // launch day, a Thursday
const r = (won: boolean, via: 'daily' | 'archive' = 'daily') => ({ won, value: 3, via, at: 0 });

describe('dayCell', () => {
  const logs: Record<string, ResultsLog> = {
    classic: { [L]: r(true), [L + 1]: r(false) },
    rarer: { [L]: r(true), [L + 2]: r(true, 'archive') },
    silhouette: {},
  };

  it('splits done, solved and archive catch-ups', () => {
    expect(dayCell(logs, L)).toEqual({ day: L, done: ['classic', 'rarer'], solved: ['classic', 'rarer'], late: [] });
    expect(dayCell(logs, L + 1)).toEqual({ day: L + 1, done: ['classic'], solved: [], late: [] });
    expect(dayCell(logs, L + 2)).toEqual({ day: L + 2, done: [], solved: [], late: ['rarer'] });
  });

  it('covers every day of the range', () => {
    expect(dayCells(logs, L, L + 4).map((c) => c.day)).toEqual([L, L + 1, L + 2, L + 3, L + 4]);
  });
});

describe('streakRuns', () => {
  const active = (days: number[]) => (d: number) => days.includes(d);

  it('is zero with nothing played', () => {
    expect(streakRuns(active([]), L, L + 5)).toEqual({ current: 0, best: 0, runs: [] });
  });

  it('finds runs and the best one', () => {
    const s = streakRuns(active([L, L + 1, L + 2, L + 5, L + 6]), L, L + 10);
    expect(s.runs).toEqual([
      { start: L, end: L + 2, length: 3 },
      { start: L + 5, end: L + 6, length: 2 },
    ]);
    expect(s.best).toBe(3);
    expect(s.current).toBe(0);
  });

  it('keeps the current streak alive while today is still unplayed', () => {
    expect(streakRuns(active([L + 3, L + 4]), L, L + 5).current).toBe(2);
    expect(streakRuns(active([L + 3, L + 4, L + 5]), L, L + 5).current).toBe(3);
    expect(streakRuns(active([L + 3]), L, L + 5).current).toBe(0);
  });

  it('counts launch day alone', () => {
    expect(streakRuns(active([L]), L, L)).toMatchObject({ current: 1, best: 1 });
  });
});

describe('calendar', () => {
  it('knows launch day was a Thursday', () => {
    expect(weekday(L)).toBe(3);
    expect(weekday(L + 4)).toBe(0); // Monday 2026-12-21
  });

  it('pads the first and last week to whole Monday-first weeks', () => {
    const weeks = calendarWeeks(L, L + 5);
    expect(weeks).toEqual([
      [null, null, null, L, L + 1, L + 2, L + 3],
      [L + 4, L + 5, null, null, null, null, null],
    ]);
  });
});
