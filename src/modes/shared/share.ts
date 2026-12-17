import { translate } from '../../lib/i18n';
import type { Lang } from '../../lib/storage';
import type { Chip } from './GuessChips';
import { MAX_GUESSES } from './rules';

const EMOJI: Record<Chip['status'], string> = { correct: '🟩', partial: '🟨', wrong: '🟥', skip: '⏭️' };

/** Spoiler-free result for the guess-the-item modes: one square per turn, wrapped at 8. */
export function buildGuessShare(opts: {
  /** Mode name, already in `lang`. */
  mode: string;
  icon: string;
  puzzle: number | null;
  chips: Chip[];
  url: string;
  lost?: boolean;
  /** Overrides the first line (archive days, private matches). */
  title?: string;
  lang?: Lang;
}) {
  const { mode, icon, puzzle, chips, url, lost = false, lang = 'en' } = opts;
  const n = chips.length;
  const practice = translate({ en: 'Practice', es: 'Práctica' }, lang);
  const title = opts.title ?? (puzzle === null ? `Rocketdle · ${mode} (${practice}) ${icon}` : `Rocketdle #${puzzle} · ${mode} ${icon}`);
  const squares = chips.map((c) => EMOJI[c.status]);
  const rows: string[] = [];
  for (let i = 0; i < squares.length; i += 8) rows.push(squares.slice(i, i + 8).join(''));
  const line = lost
    ? translate({ en: `Missed it, ${n}/${MAX_GUESSES} ❌`, es: `No lo saqué, ${n}/${MAX_GUESSES} ❌` }, lang)
    : translate({ en: `Solved in ${n}/${MAX_GUESSES}`, es: `Resuelto en ${n}/${MAX_GUESSES}` }, lang) + (n === 1 ? ' 🎯' : '');
  return [title, line, '', ...rows, '', url].join('\n');
}
