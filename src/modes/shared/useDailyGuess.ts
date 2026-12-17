import { useCallback, useEffect, useMemo, useState } from 'react';
import { pickForDay, puzzleNumber, utcDayNumber } from '../../lib/seed';
import { liveStreak, loadStats, readJSON, recordWin, saveStats, writeJSON, type Stats } from '../../lib/storage';

export type Variant = 'daily' | 'practice';

interface DailySave {
  day: number;
  guesses: number[];
}

export const dailyKey = (modeId: string) => `${modeId}:daily`;
export const statsKey = (modeId: string, variant: Variant) => (variant === 'daily' ? modeId : `${modeId}-practice`);

/** Hook for "guess the secret item" modes: daily seeded answer, saved guesses, stats and streaks. */
export function useDailyGuess<T extends { id: number }>(modeId: string, pool: readonly T[], variant: Variant) {
  const [day, setDay] = useState(() => utcDayNumber());

  useEffect(() => {
    const id = window.setInterval(() => {
      const now = utcDayNumber();
      if (now !== day) setDay(now);
    }, 30_000);
    return () => window.clearInterval(id);
  }, [day]);

  const salt = `rocketdle-${modeId}`;
  const daily = useMemo(() => pickForDay(pool, day, salt), [pool, day, salt]);
  const randomOther = useCallback(
    (exclude: number[]) => {
      const options = pool.filter((p) => !exclude.includes(p.id));
      return options[Math.floor(Math.random() * options.length)]!;
    },
    [pool],
  );
  const [practiceSecret, setPracticeSecret] = useState<T>(() => randomOther([daily.id]));
  const secret = variant === 'daily' ? daily : practiceSecret;

  const load = useCallback(() => {
    if (variant === 'practice') return [];
    const save = readJSON<DailySave>(dailyKey(modeId), { day, guesses: [] });
    return save.day === day ? save.guesses : [];
  }, [variant, modeId, day]);

  const [guessIds, setGuessIds] = useState<number[]>(load);
  const [stats, setStats] = useState<Stats>(() => loadStats(statsKey(modeId, variant)));
  const [revealId, setRevealId] = useState<number | null>(null);

  useEffect(() => {
    setGuessIds(load());
    setStats(loadStats(statsKey(modeId, variant)));
    setRevealId(null);
  }, [load, modeId, variant]);

  const byId = useMemo(() => new Map(pool.map((p) => [p.id, p])), [pool]);
  const guesses = useMemo(() => guessIds.map((id) => byId.get(id)).filter((p): p is T => !!p), [guessIds, byId]);
  const won = guessIds.includes(secret.id);

  const submit = useCallback(
    (item: T) => {
      if (won || guessIds.includes(item.id)) return;
      const next = [...guessIds, item.id];
      setGuessIds(next);
      setRevealId(item.id);

      let s = stats;
      if (guessIds.length === 0) s = { ...s, played: s.played + 1 };
      if (item.id === secret.id) {
        s = variant === 'daily' ? recordWin(s, day, next.length) : recordWin(s, (s.lastWonDay ?? 0) + 1, next.length);
      }
      if (s !== stats) {
        setStats(s);
        saveStats(statsKey(modeId, variant), s);
      }
      if (variant === 'daily') writeJSON(dailyKey(modeId), { day, guesses: next } satisfies DailySave);
    },
    [won, guessIds, stats, secret.id, variant, day, modeId],
  );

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
    stats,
    streak: variant === 'daily' ? liveStreak(stats, day) : stats.currentStreak,
    revealId,
    freshWin: won && revealId === secret.id,
    submit,
    newPractice,
    yesterday: useMemo(() => pickForDay(pool, day - 1, salt), [pool, day, salt]),
  };
}
