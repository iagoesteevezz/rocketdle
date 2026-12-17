import { useRef } from 'react';
import { Lightbulb, Lock } from 'lucide-react';
import type { RLItem } from '../../data/items';
import { useT, type Text } from '../../lib/i18n';
import { HINT_AT } from '../shared/rules';

/** Progressive hints so nobody gets stuck forever. Thresholds = guesses needed to unlock. */
const CLUES = [
  {
    at: HINT_AT[0],
    label: { en: 'First letter', es: 'Primera letra' } as Text,
    reveal: (i: RLItem): Text => {
      const c = i.name[0]!.toUpperCase();
      return { en: `Starts with “${c}”`, es: `Empieza por «${c}»` };
    },
  },
  {
    at: HINT_AT[1],
    label: { en: 'Name shape', es: 'Forma del nombre' } as Text,
    reveal: (i: RLItem): Text => {
      const shape = i.name
        .split('')
        .map((c) => (/[a-z0-9]/i.test(c) ? '_' : c === ' ' ? '  ' : c))
        .join(' ');
      return { en: shape, es: shape };
    },
  },
];

export function Clues({ secret, guesses, won }: { secret: RLItem; guesses: number; won: boolean }) {
  // Clues already open when the screen loaded don't pop; only ones unlocked while playing do.
  const t = useT();
  const initial = useRef({ secret: secret.id, guesses, won });
  if (initial.current.secret !== secret.id) initial.current = { secret: secret.id, guesses, won };

  return (
    <div className="clues" aria-label={t({ en: 'Clues', es: 'Pistas' })}>
      {CLUES.map((c) => {
        const unlocked = won || guesses >= c.at;
        const wasUnlocked = initial.current.won || initial.current.guesses >= c.at;
        const left = c.at - guesses;
        // Boost-meter style fill: how close you are to unlocking this clue.
        const fill = unlocked ? 1 : Math.min(1, guesses / c.at);
        return (
          <div
            key={c.label.en}
            className={`clue ${unlocked ? 'is-unlocked' : ''} ${unlocked && !wasUnlocked ? 'just-unlocked' : ''}`}
            style={{ '--fill': fill } as React.CSSProperties}
          >
            {unlocked ? <Lightbulb size={16} aria-hidden="true" /> : <Lock size={16} aria-hidden="true" />}
            <span className="clue__label">{t(c.label)}</span>
            <span className="clue__value">
              {unlocked ? t(c.reveal(secret)) : t({ en: `in ${left} ${left === 1 ? 'guess' : 'guesses'}`, es: `en ${left} ${left === 1 ? 'intento' : 'intentos'}` })}
            </span>
          </div>
        );
      })}
    </div>
  );
}
