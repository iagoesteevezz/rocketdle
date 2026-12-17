import { MODES } from '../modes/registry';
import { loadResults } from './results';

/**
 * Starting figure of the "puzzles solved" counter. It is a chosen seed, not a measurement: the site
 * has no server, so each browser only adds its own solved puzzles on top of it.
 */
export const SOLVED_BASE = 23_156;

export function solvedTotal(): number {
  return MODES.reduce((total, m) => total + Object.values(loadResults(m.id)).filter((r) => r.won).length, SOLVED_BASE);
}
