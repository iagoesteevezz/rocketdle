import type { ResultsLog } from './results';

/** One calendar day across every daily mode, built from the results log. */
export interface DayCell {
  day: number;
  /** Modes finished on the day itself (daily), solved or not. */
  done: string[];
  /** Modes solved on the day itself. */
  solved: string[];
  /** Modes caught up later from the archive (don't count for streaks). */
  late: string[];
}

export function dayCell(logs: Record<string, ResultsLog>, day: number): DayCell {
  const cell: DayCell = { day, done: [], solved: [], late: [] };
  for (const [mode, log] of Object.entries(logs)) {
    const r = log[day];
    if (!r) continue;
    if (r.via === 'archive') {
      cell.late.push(mode);
      continue;
    }
    cell.done.push(mode);
    if (r.won) cell.solved.push(mode);
  }
  return cell;
}

/** Cells for every day in [from, to], oldest first. */
export function dayCells(logs: Record<string, ResultsLog>, from: number, to: number): DayCell[] {
  const out: DayCell[] = [];
  for (let d = from; d <= to; d++) out.push(dayCell(logs, d));
  return out;
}

export interface Run {
  start: number;
  end: number;
  length: number;
}

export interface StreakSummary {
  /** Alive while today or yesterday counts (today may still be unplayed). */
  current: number;
  best: number;
  /** Every run of consecutive active days, oldest first. */
  runs: Run[];
}

/** Streak runs of `isActive` days between `from` and `today` (inclusive). */
export function streakRuns(isActive: (day: number) => boolean, from: number, today: number): StreakSummary {
  const runs: Run[] = [];
  let start: number | null = null;
  for (let d = from; d <= today; d++) {
    if (isActive(d)) {
      if (start === null) start = d;
    } else if (start !== null) {
      runs.push({ start, end: d - 1, length: d - start });
      start = null;
    }
  }
  if (start !== null) runs.push({ start, end: today, length: today - start + 1 });

  const last = runs.at(-1);
  const current = last && last.end >= today - 1 ? last.length : 0;
  const best = runs.reduce((m, r) => Math.max(m, r.length), 0);
  return { current, best, runs };
}

/** Monday-first weekday (0 = Monday … 6 = Sunday) of a UTC day number. Day 0 (1970-01-01) was a Thursday. */
export const weekday = (day: number) => (((day + 3) % 7) + 7) % 7;

/**
 * Calendar grid: weeks (columns) of 7 slots, Monday first. Slots before `from` or after `to` are null,
 * so the first and last week line up with the real weekdays.
 */
export function calendarWeeks(from: number, to: number): (number | null)[][] {
  const weeks: (number | null)[][] = [];
  const first = from - weekday(from);
  for (let monday = first; monday <= to; monday += 7) {
    weeks.push(Array.from({ length: 7 }, (_, i) => {
      const d = monday + i;
      return d >= from && d <= to ? d : null;
    }));
  }
  return weeks;
}
