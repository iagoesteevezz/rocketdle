import type { Chip } from './GuessChips';
import { MAX_GUESSES } from './rules';

const EMOJI: Record<Chip['status'], string> = { correct: '🟩', partial: '🟨', wrong: '🟥', skip: '⏭️' };

/** Spoiler-free result for the guess-the-item modes: one square per turn, wrapped at 8. */
export function buildGuessShare(opts: { mode: string; icon: string; puzzle: number | null; chips: Chip[]; url: string; lost?: boolean }) {
  const { mode, icon, puzzle, chips, url, lost = false } = opts;
  const n = chips.length;
  const title = puzzle === null ? `Rocketdle · ${mode} (Practice) ${icon}` : `Rocketdle #${puzzle} · ${mode} ${icon}`;
  const squares = chips.map((c) => EMOJI[c.status]);
  const rows: string[] = [];
  for (let i = 0; i < squares.length; i += 8) rows.push(squares.slice(i, i + 8).join(''));
  const line = lost ? `Missed it, ${n}/${MAX_GUESSES} ❌` : `Solved in ${n}/${MAX_GUESSES}${n === 1 ? ' 🎯' : ''}`;
  return [title, line, '', ...rows, '', url].join('\n');
}
