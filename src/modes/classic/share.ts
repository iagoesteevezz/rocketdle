import { ATTRIBUTES, type CellResult, type GuessResult } from './compare';
import { MAX_GUESSES } from '../shared/rules';

function emoji(cell: CellResult): string {
  if (cell.status === 'correct') return '🟩';
  if (cell.status === 'unknown') return '⬛';
  if (cell.direction) return cell.direction === 'up' ? '⬆️' : '⬇️';
  return cell.status === 'partial' ? '🟨' : '🟥';
}

const MAX_ROWS = 8;

/** Wordle-style spoiler-free grid. Rows are chronological (first guess on top). */
export function buildShareText(opts: {
  puzzle: number | null;
  /** One entry per turn; null = a skipped turn. */
  results: (GuessResult | null)[];
  /** Ran out of guesses without finding it. */
  lost?: boolean;
  url: string;
}): string {
  const { puzzle, results, url, lost = false } = opts;
  const n = results.length;
  const title = puzzle === null ? 'Rocketdle · Classic (Practice) 🚀' : `Rocketdle #${puzzle} · Classic 🚀`;
  const rows = results.map((r) => (r ? ATTRIBUTES.map((k) => emoji(r[k])).join('') : '⏭️ skipped'));
  const shown = rows.length > MAX_ROWS ? [...rows.slice(0, MAX_ROWS - 1), `… +${rows.length - MAX_ROWS} more`, rows.at(-1)!] : rows;
  const line = lost ? `Missed it, ${n}/${MAX_GUESSES} ❌` : `Solved in ${n}/${MAX_GUESSES}${n === 1 ? ' 🎯' : ''}`;
  return [title, line, '', ...shown, '', url].join('\n');
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for insecure contexts / older browsers.
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}
