import { useCallback, useEffect, useMemo, useState } from 'react';
import { finishMatch, pickForMatch, touchMatch } from '../../lib/match';
import { saveResult } from '../../lib/results';
import { pickForDay, puzzleNumber, utcDayNumber } from '../../lib/seed';
import { liveStreak, loadStats, readJSON, recordLoss, recordWin, saveStats, writeJSON, type Stats } from '../../lib/storage';
import { MAX_GUESSES, nextSkipId } from './rules';
import { sourceKey, type PlaySource } from './source';

export type Variant = 'daily' | 'practice';

interface DailySave {
  day: number;
  guesses: number[];
}

export const dailyKey = (modeId: string) => `${modeId}:daily`;
export const statsKey = (modeId: string, variant: Variant) => (variant === 'daily' ? modeId : `${modeId}-practice`);
export const guessSalt = (modeId: string) => `rocketdle-${modeId}`;

/**
 * Hook for "guess the secret item" modes: daily seeded answer, saved guesses, stats and streaks.
 * With a `source` it plays an archive day or a private match instead: same rules, progress saved
 * under its own key, no stats or streak changes.
 */
export function useDailyGuess<T extends { id: number }>(modeId: string, pool: readonly T[], variant: Variant, source?: PlaySource) {
  const [today, setToday] = useState(() => utcDayNumber());

  useEffect(() => {
    const id = window.setInterval(() => {
      const now = utcDayNumber();
      if (now !== today) setToday(now);
    }, 30_000);
    return () => window.clearInterval(id);
  }, [today]);

  const day = source?.kind === 'archive' ? source.day : today;
  const matchCode = source?.kind === 'match' ? source.code : null;
  const salt = guessSalt(modeId);
  const daily = useMemo(() => pickForDay(pool, day, salt), [pool, day, salt]);
  const matchSecret = useMemo(() => (matchCode ? pickForMatch(pool, modeId, matchCode) : null), [pool, modeId, matchCode]);
  const randomOther = useCallback(
    (exclude: number[]) => {
      const options = pool.filter((p) => !exclude.includes(p.id));
      return options[Math.floor(Math.random() * options.length)]!;
    },
    [pool],
  );
  const [practiceSecret, setPracticeSecret] = useState<T>(() => randomOther([daily.id]));
  const secret = matchSecret ?? (source || variant === 'daily' ? daily : practiceSecret);
  /** Stats and streaks only move for today's daily. */
  const countsStats = !source && variant === 'daily';
  const progressKey = source ? sourceKey(modeId, source) : null;

  const load = useCallback(() => {
    if (progressKey) return readJSON<{ guesses: number[] }>(progressKey, { guesses: [] }).guesses;
    if (variant === 'practice') return [];
    const save = readJSON<DailySave>(dailyKey(modeId), { day, guesses: [] });
    return save.day === day ? save.guesses : [];
  }, [progressKey, variant, modeId, day]);

  const [guessIds, setGuessIds] = useState<number[]>(load);
  const [stats, setStats] = useState<Stats>(() => loadStats(statsKey(modeId, variant)));
  const [revealId, setRevealId] = useState<number | null>(null);

  useEffect(() => {
    setGuessIds(load());
    setStats(loadStats(statsKey(modeId, variant)));
    setRevealId(null);
  }, [load, modeId, variant]);

  useEffect(() => {
    if (matchCode) touchMatch(modeId, matchCode);
  }, [modeId, matchCode]);

  const byId = useMemo(() => new Map(pool.map((p) => [p.id, p])), [pool]);
  const guesses = useMemo(() => guessIds.map((id) => byId.get(id)).filter((p): p is T => !!p), [guessIds, byId]);
  const won = guessIds.includes(secret.id);
  const lost = !won && guessIds.length >= MAX_GUESSES;
  const over = won || lost;

  /** Adds one turn (a guess or a skip), saves it and updates the stats. */
  const record = useCallback(
    (id: number) => {
      const next = [...guessIds, id];
      setGuessIds(next);
      setRevealId(id);
      const solved = id === secret.id;
      const ended = solved || next.length >= MAX_GUESSES;

      if (progressKey) {
        writeJSON(progressKey, { guesses: next });
        if (ended && source?.kind === 'archive') saveResult(modeId, day, { won: solved, value: next.length, via: 'archive' });
        if (ended && source?.kind === 'match') finishMatch(modeId, source.code, { won: solved, value: next.length });
        return;
      }

      let s = stats;
      if (guessIds.length === 0) s = { ...s, played: s.played + 1 };
      if (solved) {
        s = variant === 'daily' ? recordWin(s, day, next.length) : recordWin(s, (s.lastWonDay ?? 0) + 1, next.length);
      } else if (next.length >= MAX_GUESSES) {
        s = recordLoss(s, variant === 'daily' ? day : -1);
      }
      if (s !== stats) {
        setStats(s);
        saveStats(statsKey(modeId, variant), s);
      }
      if (variant === 'daily') {
        writeJSON(dailyKey(modeId), { day, guesses: next } satisfies DailySave);
        if (ended) saveResult(modeId, day, { won: solved, value: next.length, via: 'daily' });
      }
    },
    [guessIds, stats, secret.id, variant, day, modeId, progressKey, source],
  );

  const submit = useCallback(
    (item: T) => {
      if (over || guessIds.includes(item.id)) return;
      record(item.id);
    },
    [over, guessIds, record],
  );

  /** Spend a turn without naming anything. */
  const skip = useCallback(() => {
    if (!over) record(nextSkipId(guessIds));
  }, [over, guessIds, record]);

  const newPractice = useCallback(() => {
    setPracticeSecret((prev) => randomOther([daily.id, prev.id]));
    setGuessIds([]);
    setRevealId(null);
  }, [daily.id, randomOther]);

  return {
    day,
    puzzle: puzzleNumber(day),
    secret,
    guesses,
    guessedIds: useMemo(() => new Set(guessIds), [guessIds]),
    won,
    lost,
    over,
    /** Every turn in order, skips included (negative ids). */
    turnIds: guessIds,
    turns: guessIds.length,
    stats,
    streak: countsStats ? liveStreak(stats, day) : stats.currentStreak,
    revealId,
    freshWin: won && revealId === secret.id,
    freshLoss: lost && revealId === guessIds.at(-1),
    submit,
    skip,
    newPractice,
    yesterday: useMemo(() => pickForDay(pool, day - 1, salt), [pool, day, salt]),
  };
}
