import { useCallback, useEffect, useMemo, useState } from 'react';
import { CLASSIC_ITEMS, ITEMS, ITEMS_BY_ID, LEGACY_IDS, LEGACY_LAST_DAY, type RLItem } from '../../data/items';
import { pickForDay, puzzleNumber, utcDayNumber } from '../../lib/seed';
import { loadStats, readJSON, recordWin, saveStats, writeJSON, type Stats } from '../../lib/storage';
import { compareItems, type GuessResult } from './compare';

export const MODE_ID = 'classic';
const SALT = 'rocketdle-classic';

/**
 * Classic only plays items with every column on record (CLASSIC_ITEMS). Answers are the fair
 * ones among them: Rare or better, not Limited, with a picture to reveal.
 */
export const ANSWER_POOL: readonly RLItem[] = CLASSIC_ITEMS.filter((i) => i.answer && i.img !== null);
/** The launch catalogue, kept so days already played never change their answer. */
const LEGACY_POOL: readonly RLItem[] = ITEMS.filter((i) => LEGACY_IDS.has(i.id));

export const dailyAnswer = (day: number) => pickForDay(day <= LEGACY_LAST_DAY ? LEGACY_POOL : ANSWER_POOL, day, SALT);

/**
 * What the search offers. Launch days answered with items that may lack a date, so they keep the
 * full catalogue; every later day only offers items with all Classic columns.
 */
export const guessPool = (day: number): readonly RLItem[] => (day <= LEGACY_LAST_DAY ? ITEMS : CLASSIC_ITEMS);

export type Variant = 'daily' | 'practice';

interface DailySave {
  day: number;
  guesses: number[];
}

export interface Guess {
  item: RLItem;
  result: GuessResult;
}

function randomPracticeItem(exclude: number[]): RLItem {
  const pool = ANSWER_POOL.filter((i) => !exclude.includes(i.id));
  return pool[Math.floor(Math.random() * pool.length)]!;
}

export function useClassicGame(variant: Variant) {
  const [day, setDay] = useState(() => utcDayNumber());

  // Roll over automatically if the tab stays open past UTC midnight.
  useEffect(() => {
    const id = window.setInterval(() => {
      const now = utcDayNumber();
      if (now !== day) setDay(now);
    }, 30_000);
    return () => window.clearInterval(id);
  }, [day]);

  const daily = useMemo(() => dailyAnswer(day), [day]);
  const [practiceSecret, setPracticeSecret] = useState<RLItem>(() => randomPracticeItem([daily.id]));
  const secret = variant === 'daily' ? daily : practiceSecret;

  const [guessIds, setGuessIds] = useState<number[]>(() => loadGuesses(variant, day));
  const [stats, setStats] = useState<Stats>(() => loadStats(variant === 'daily' ? MODE_ID : `${MODE_ID}-practice`));
  /** id of the guess that should play its reveal animation (only freshly-submitted ones). */
  const [revealId, setRevealId] = useState<number | null>(null);

  // Reload when switching variant or when the day rolls over.
  useEffect(() => {
    setGuessIds(loadGuesses(variant, day));
    setStats(loadStats(variant === 'daily' ? MODE_ID : `${MODE_ID}-practice`));
    setRevealId(null);
  }, [variant, day]);

  const guesses: Guess[] = useMemo(
    () =>
      guessIds
        .map((id) => ITEMS_BY_ID.get(id))
        .filter((i): i is RLItem => !!i)
        .map((item) => ({ item, result: compareItems(item, secret) })),
    [guessIds, secret],
  );

  const won = guessIds.includes(secret.id);

  const submit = useCallback(
    (item: RLItem) => {
      if (won || guessIds.includes(item.id)) return;
      const next = [...guessIds, item.id];
      setGuessIds(next);
      setRevealId(item.id);

      const statsKey = variant === 'daily' ? MODE_ID : `${MODE_ID}-practice`;
      let s = stats;
      if (guessIds.length === 0) s = { ...s, played: s.played + 1 };
      if (item.id === secret.id) {
        // Practice has no calendar, so each win just extends the streak.
        s = variant === 'daily' ? recordWin(s, day, next.length) : recordWin(s, (s.lastWonDay ?? 0) + 1, next.length);
      }
      if (s !== stats) {
        setStats(s);
        saveStats(statsKey, s);
      }
      if (variant === 'daily') writeJSON(`${MODE_ID}:daily`, { day, guesses: next } satisfies DailySave);
    },
    [won, guessIds, variant, stats, secret.id, day],
  );

  const newPractice = useCallback(() => {
    setPracticeSecret((prev) => randomPracticeItem([daily.id, prev.id]));
    setGuessIds([]);
    setRevealId(null);
  }, [daily.id]);

  return {
    day,
    puzzle: puzzleNumber(day),
    secret,
    guesses,
    guessedIds: useMemo(() => new Set(guessIds), [guessIds]),
    won,
    stats,
    revealId,
    submit,
    newPractice,
    yesterday: useMemo(() => dailyAnswer(day - 1), [day]),
  };
}

function loadGuesses(variant: Variant, day: number): number[] {
  if (variant === 'practice') return [];
  const save = readJSON<DailySave>(`${MODE_ID}:daily`, { day, guesses: [] });
  return save.day === day ? save.guesses : [];
}
