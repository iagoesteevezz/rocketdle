import { useRef } from 'react';
import { Lightbulb, Lock } from 'lucide-react';
import type { RLItem } from '../../data/items';
import { HINT_AT } from '../shared/rules';

/** Progressive hints so nobody gets stuck forever. Thresholds = guesses needed to unlock. */
const CLUES = [
  { at: HINT_AT[0], label: 'First letter', reveal: (i: RLItem) => `Starts with “${i.name[0]!.toUpperCase()}”` },
  {
    at: HINT_AT[1],
    label: 'Name shape',
    reveal: (i: RLItem) =>
      i.name
        .split('')
        .map((c) => (/[a-z0-9]/i.test(c) ? '_' : c === ' ' ? '  ' : c))
        .join(' '),
  },
];

export function Clues({ secret, guesses, won }: { secret: RLItem; guesses: number; won: boolean }) {
  // Clues already open when the screen loaded don't pop; only ones unlocked while playing do.
  const initial = useRef({ secret: secret.id, guesses, won });
  if (initial.current.secret !== secret.id) initial.current = { secret: secret.id, guesses, won };

  return (
    <div className="clues" aria-label="Clues">
      {CLUES.map((c) => {
        const unlocked = won || guesses >= c.at;
        const wasUnlocked = initial.current.won || initial.current.guesses >= c.at;
        const left = c.at - guesses;
        // Boost-meter style fill: how close you are to unlocking this clue.
        const fill = unlocked ? 1 : Math.min(1, guesses / c.at);
        return (
          <div
            key={c.label}
            className={`clue ${unlocked ? 'is-unlocked' : ''} ${unlocked && !wasUnlocked ? 'just-unlocked' : ''}`}
            style={{ '--fill': fill } as React.CSSProperties}
          >
            {unlocked ? <Lightbulb size={16} aria-hidden="true" /> : <Lock size={16} aria-hidden="true" />}
            <span className="clue__label">{c.label}</span>
            <span className="clue__value">
              {unlocked ? c.reveal(secret) : `in ${left} ${left === 1 ? 'guess' : 'guesses'}`}
            </span>
          </div>
        );
      })}
    </div>
  );
}
