import { useCallback, useEffect, useMemo, useState } from 'react';
import { CLASSIC_ITEMS, ITEMS, ITEMS_BY_ID, LEGACY_IDS, LEGACY_LAST_DAY, type RLItem } from '../../data/items';
import { finishMatch, pickForMatch, touchMatch } from '../../lib/match';
import { saveResult } from '../../lib/results';
import { pickForDay, puzzleNumber, utcDayNumber } from '../../lib/seed';
import { loadStats, readJSON, recordLoss, recordWin, saveStats, writeJSON, type Stats } from '../../lib/storage';
import { isSkip, MAX_GUESSES, nextSkipId } from '../shared/rules';
import { sourceKey, type PlaySource } from '../shared/source';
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

/** A private match's secret: from the practice pool, fixed by the code. */
export const matchAnswer = (code: string) => pickForMatch(ANSWER_POOL, MODE_ID, code);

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

/**
 * One row of the table. A skipped turn has no item: it still counts as a guess (so hints come
 * sooner), but compares nothing. Skips are stored as negative ids (-1, -2, …) next to real ones.
 */
export interface Guess {
  id: number;
  item: RLItem | null;
  result: GuessResult | null;
}

export { isSkip } from '../shared/rules';

function randomPracticeItem(exclude: number[]): RLItem {
  const pool = ANSWER_POOL.filter((i) => !exclude.includes(i.id));
  return pool[Math.floor(Math.random() * pool.length)]!;
}

/**
 * Classic game state. With a `source` it plays an archive day (that day's exact answer and search
 * pool) or a private match, saved under its own key and never touching stats or streaks.
 */
export function useClassicGame(variant: Variant, source?: PlaySource) {
  const [today, setToday] = useState(() => utcDayNumber());

  // Roll over automatically if the tab stays open past UTC midnight.
  useEffect(() => {
    const id = window.setInterval(() => {
      const now = utcDayNumber();
      if (now !== today) setToday(now);
    }, 30_000);
    return () => window.clearInterval(id);
  }, [today]);

  const day = source?.kind === 'archive' ? source.day : today;
  const matchCode = source?.kind === 'match' ? source.code : null;
  const progressKey = source ? sourceKey(MODE_ID, source) : null;

  const daily = useMemo(() => dailyAnswer(day), [day]);
  const matchSecret = useMemo(() => (matchCode ? matchAnswer(matchCode) : null), [matchCode]);
  const [practiceSecret, setPracticeSecret] = useState<RLItem>(() => randomPracticeItem([daily.id]));
  const secret = matchSecret ?? (source || variant === 'daily' ? daily : practiceSecret);

  const [guessIds, setGuessIds] = useState<number[]>(() => loadGuesses(variant, day, progressKey));
  const [stats, setStats] = useState<Stats>(() => loadStats(variant === 'daily' ? MODE_ID : `${MODE_ID}-practice`));
  /** id of the guess that should play its reveal animation (only freshly-submitted ones). */
  const [revealId, setRevealId] = useState<number | null>(null);

  // Reload when switching variant or when the day rolls over.
  useEffect(() => {
    setGuessIds(loadGuesses(variant, day, progressKey));
    setStats(loadStats(variant === 'daily' ? MODE_ID : `${MODE_ID}-practice`));
    setRevealId(null);
  }, [variant, day, progressKey]);

  useEffect(() => {
    if (matchCode) touchMatch(MODE_ID, matchCode);
  }, [matchCode]);

  const guesses: Guess[] = useMemo(
    () =>
      guessIds.flatMap((id): Guess[] => {
        if (isSkip(id)) return [{ id, item: null, result: null }];
        const item = ITEMS_BY_ID.get(id);
        return item ? [{ id, item, result: compareItems(item, secret) }] : [];
      }),
    [guessIds, secret],
  );

  const won = guessIds.includes(secret.id);
  /** Out of turns without finding it: the answer gets revealed. */
  const lost = !won && guessIds.length >= MAX_GUESSES;
  const over = won || lost;

  /** Adds one turn (a real guess or a skip), saves it and updates the stats. */
  const record = useCallback(
    (id: number) => {
      const next = [...guessIds, id];
      setGuessIds(next);
      setRevealId(id);
      const solved = id === secret.id;
      const ended = solved || next.length >= MAX_GUESSES;

      if (progressKey) {
        writeJSON(progressKey, { guesses: next });
        if (ended && source?.kind === 'archive') saveResult(MODE_ID, day, { won: solved, value: next.length, via: 'archive' });
        if (ended && source?.kind === 'match') finishMatch(MODE_ID, source.code, { won: solved, value: next.length });
        return;
      }

      const statsKey = variant === 'daily' ? MODE_ID : `${MODE_ID}-practice`;
      let s = stats;
      if (guessIds.length === 0) s = { ...s, played: s.played + 1 };
      if (solved) {
        // Practice has no calendar, so each win just extends the streak.
        s = variant === 'daily' ? recordWin(s, day, next.length) : recordWin(s, (s.lastWonDay ?? 0) + 1, next.length);
      } else if (next.length >= MAX_GUESSES) {
        s = recordLoss(s, variant === 'daily' ? day : -1);
      }
      if (s !== stats) {
        setStats(s);
        saveStats(statsKey, s);
      }
      if (variant === 'daily') {
        writeJSON(`${MODE_ID}:daily`, { day, guesses: next } satisfies DailySave);
        if (ended) saveResult(MODE_ID, day, { won: solved, value: next.length, via: 'daily' });
      }
    },
    [guessIds, variant, stats, secret.id, day, progressKey, source],
  );

  const submit = useCallback(
    (item: RLItem) => {
      if (over || guessIds.includes(item.id)) return;
      record(item.id);
    },
    [over, guessIds, record],
  );

  /** Spend a turn without naming an item. */
  const skip = useCallback(() => {
    if (over) return;
    record(nextSkipId(guessIds));
  }, [over, guessIds, record]);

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
    lost,
    over,
    /** The last turn just ended the game by running out (drives the reveal). */
    freshLoss: lost && revealId === guessIds.at(-1),
    stats,
    revealId,
    submit,
    skip,
    newPractice,
    yesterday: useMemo(() => dailyAnswer(day - 1), [day]),
  };
}

function loadGuesses(variant: Variant, day: number, progressKey: string | null): number[] {
  if (progressKey) return readJSON<{ guesses: number[] }>(progressKey, { guesses: [] }).guesses;
  if (variant === 'practice') return [];
  const save = readJSON<DailySave>(`${MODE_ID}:daily`, { day, guesses: [] });
  return save.day === day ? save.guesses : [];
}
