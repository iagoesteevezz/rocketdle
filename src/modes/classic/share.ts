import { ATTRIBUTES, type CellResult, type GuessResult } from './compare';
import { translate } from '../../lib/i18n';
import type { Lang } from '../../lib/storage';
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
  /** Overrides the first line (archive days, private matches). */
  title?: string;
  lang?: Lang;
}): string {
  const { puzzle, results, url, lost = false, lang = 'en' } = opts;
  const tr = (en: string, es: string) => translate({ en, es }, lang);
  const n = results.length;
  const mode = tr('Classic', 'Clásico');
  const title = opts.title ?? (puzzle === null ? `Rocketdle · ${mode} (${tr('Practice', 'Práctica')}) 🚀` : `Rocketdle #${puzzle} · ${mode} 🚀`);
  const rows = results.map((r) => (r ? ATTRIBUTES.map((k) => emoji(r[k])).join('') : `⏭️ ${tr('skipped', 'saltado')}`));
  const shown = rows.length > MAX_ROWS ? [...rows.slice(0, MAX_ROWS - 1), `… +${rows.length - MAX_ROWS} ${tr('more', 'más')}`, rows.at(-1)!] : rows;
  const line = lost
    ? tr(`Missed it, ${n}/${MAX_GUESSES} ❌`, `No lo saqué, ${n}/${MAX_GUESSES} ❌`)
    : tr(`Solved in ${n}/${MAX_GUESSES}`, `Resuelto en ${n}/${MAX_GUESSES}`) + (n === 1 ? ' 🎯' : '');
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
