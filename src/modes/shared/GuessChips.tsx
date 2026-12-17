import { Check, X } from 'lucide-react';

export interface Chip {
  id: number;
  name: string;
  status: 'correct' | 'partial' | 'wrong';
  /** Short reason for a partial match, e.g. "same hitbox". */
  note?: string;
}

/** Wrong guesses as a row of chips, newest first; the newest one pops in. */
export function GuessChips({ chips, newestId }: { chips: Chip[]; newestId: number | null }) {
  if (chips.length === 0) return null;
  return (
    <ol className="chips" aria-label="Your guesses, newest first">
      {[...chips].reverse().map((c) => (
        <li key={c.id} className={`chip chip--${c.status} ${c.id === newestId ? 'is-new' : ''}`}>
          {c.status === 'correct' ? <Check size={15} aria-hidden="true" /> : <X size={15} aria-hidden="true" />}
          <span className="chip__name">{c.name}</span>
          {c.note && <span className="chip__note">{c.note}</span>}
          <span className="sr-only">
            {c.status === 'correct' ? 'correct' : c.status === 'partial' ? 'close' : 'wrong'}
          </span>
        </li>
      ))}
    </ol>
  );
}
