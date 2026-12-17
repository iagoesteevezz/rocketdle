import { Check, SkipForward, X } from 'lucide-react';
import { useT, type Text } from '../../lib/i18n';

export interface Chip {
  id: number;
  name: string;
  status: 'correct' | 'partial' | 'wrong' | 'skip';
  /** Short reason for a partial match, e.g. "same hitbox". */
  note?: string;
}

const SR_LABEL: Record<Chip['status'], Text> = {
  correct: { en: 'correct', es: 'correcto' },
  partial: { en: 'close', es: 'cerca' },
  wrong: { en: 'wrong', es: 'fallo' },
  skip: { en: 'skipped', es: 'saltado' },
};

function ChipIcon({ status }: { status: Chip['status'] }) {
  if (status === 'correct') return <Check size={15} aria-hidden="true" />;
  if (status === 'skip') return <SkipForward size={15} aria-hidden="true" />;
  return <X size={15} aria-hidden="true" />;
}

/** Turns as a row of chips, newest first; the newest one pops in. */
export function GuessChips({ chips, newestId }: { chips: Chip[]; newestId: number | null }) {
  const t = useT();
  if (chips.length === 0) return null;
  return (
    <ol className="chips" aria-label={t({ en: 'Your guesses, newest first', es: 'Tus intentos, del más reciente al más antiguo' })}>
      {[...chips].reverse().map((c) => (
        <li key={c.id} className={`chip chip--${c.status} ${c.id === newestId ? 'is-new' : ''}`}>
          <ChipIcon status={c.status} />
          <span className="chip__name">{c.status === 'skip' ? t({ en: 'Skipped', es: 'Saltado' }) : c.name}</span>
          {c.note && <span className="chip__note">{c.note}</span>}
          <span className="sr-only">{t(SR_LABEL[c.status])}</span>
        </li>
      ))}
    </ol>
  );
}

/** Builds the chip list from the turn order: real guesses use `chipFor`, skips become a skip chip. */
export function turnChips<T extends { id: number }>(
  turnIds: readonly number[],
  byId: (id: number) => T | undefined,
  chipFor: (item: T) => Chip,
): Chip[] {
  return turnIds.flatMap((id) => {
    if (id < 0) return [{ id, name: 'Skipped', status: 'skip' as const }];
    const item = byId(id);
    return item ? [chipFor(item)] : [];
  });
}
