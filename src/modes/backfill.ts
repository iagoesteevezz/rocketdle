import { BODIES, EXPLOSIONS } from '../data/pools';
import { resultFor, saveResult } from '../lib/results';
import { pickForDay, utcDayNumber } from '../lib/seed';
import { readJSON } from '../lib/storage';
import { dailyAnswer } from './classic/useClassicGame';
import { DAILY_ROUNDS } from './rarer/rounds';
import { MAX_GUESSES } from './shared/rules';
import { dailyKey, guessSalt } from './shared/useDailyGuess';

/** The daily answer id of a guess mode for a day (same picks the games make). */
function dailyAnswerId(modeId: string, day: number): number | null {
  if (modeId === 'classic') return dailyAnswer(day).id;
  if (modeId === 'silhouette') return pickForDay(BODIES, day, guessSalt(modeId)).id;
  if (modeId === 'explosion') return pickForDay(EXPLOSIONS, day, guessSalt(modeId)).id;
  return null;
}

/**
 * Today's finished dailies saved before the results log existed (or finished in a tab that never
 * logged) get written to the log, so the archive and versus pages see them. Idempotent.
 */
export function backfillTodayResults(day = utcDayNumber()): void {
  for (const modeId of ['classic', 'silhouette', 'explosion']) {
    if (resultFor(modeId, day)) continue;
    const save = readJSON<{ day: number; guesses: number[] }>(dailyKey(modeId), { day: -1, guesses: [] });
    if (save.day !== day || !Array.isArray(save.guesses)) continue;
    const answer = dailyAnswerId(modeId, day);
    const won = answer !== null && save.guesses.includes(answer);
    if (won || save.guesses.length >= MAX_GUESSES) {
      saveResult(modeId, day, { won, value: won ? save.guesses.indexOf(answer!) + 1 : save.guesses.length, via: 'daily' });
    }
  }
  if (!resultFor('rarer', day)) {
    const save = readJSON<{ day: number; answers: boolean[] }>('rarer:daily', { day: -1, answers: [] });
    if (save.day === day && Array.isArray(save.answers) && save.answers.length >= DAILY_ROUNDS) {
      saveResult('rarer', day, { won: true, value: save.answers.filter(Boolean).length, via: 'daily' });
    }
  }
}
