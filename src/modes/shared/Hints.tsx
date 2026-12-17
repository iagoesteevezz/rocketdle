import { useRef } from 'react';
import { Lightbulb, Lock } from 'lucide-react';
import { useT } from '../../lib/i18n';

export interface Hint {
  label: string;
  /** Misses needed to unlock it. */
  at: number;
  value: string;
}

/** Progressive hints as pills; each fills up like a boost meter until it unlocks. */
export function Hints({ hints, misses, won, roundKey }: { hints: Hint[]; misses: number; won: boolean; roundKey: unknown }) {
  // Only hints unlocked while playing pop; ones already open on load don't.
  const t = useT();
  const initial = useRef({ key: roundKey, misses, won });
  if (initial.current.key !== roundKey) initial.current = { key: roundKey, misses, won };

  return (
    <div className="clues" aria-label={t({ en: 'Hints', es: 'Pistas' })}>
      {hints.map((h) => {
        const unlocked = won || misses >= h.at;
        const wasUnlocked = initial.current.won || initial.current.misses >= h.at;
        const left = h.at - misses;
        return (
          <div
            key={h.label}
            className={`clue ${unlocked ? 'is-unlocked' : ''} ${unlocked && !wasUnlocked ? 'just-unlocked' : ''}`}
            style={{ '--fill': unlocked ? 1 : Math.min(1, misses / h.at) } as React.CSSProperties}
          >
            {unlocked ? <Lightbulb size={16} aria-hidden="true" /> : <Lock size={16} aria-hidden="true" />}
            <span className="clue__label">{h.label}</span>
            <span className="clue__value">{unlocked ? h.value : t({ en: `in ${left} ${left === 1 ? 'miss' : 'misses'}`, es: `en ${left} ${left === 1 ? 'fallo' : 'fallos'}` })}</span>
          </div>
        );
      })}
    </div>
  );
}
