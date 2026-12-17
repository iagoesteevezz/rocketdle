import type { Chip } from './GuessChips';

const EMOJI: Record<Chip['status'], string> = { correct: '🟩', partial: '🟨', wrong: '🟥' };

/** Spoiler-free result for the guess-the-item modes: one square per guess, wrapped at 8. */
export function buildGuessShare(opts: { mode: string; icon: string; puzzle: number | null; chips: Chip[]; url: string }) {
  const { mode, icon, puzzle, chips, url } = opts;
  const n = chips.length;
  const title = puzzle === null ? `Rocketdle · ${mode} (Practice) ${icon}` : `Rocketdle #${puzzle} · ${mode} ${icon}`;
  const squares = chips.map((c) => EMOJI[c.status]);
  const rows: string[] = [];
  for (let i = 0; i < squares.length; i += 8) rows.push(squares.slice(i, i + 8).join(''));
  return [title, `Solved in ${n} ${n === 1 ? 'guess' : 'guesses'}${n === 1 ? ' 🎯' : ''}`, '', ...rows, '', url].join('\n');
}
