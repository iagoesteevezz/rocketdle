import { SkipForward } from 'lucide-react';
import { MAX_GUESSES } from './rules';

/** "Skip this guess" + how many turns are left. Shared by every guess-the-item mode. */
export function SkipRow({ turns, onSkip }: { turns: number; onSkip: () => void }) {
  const left = MAX_GUESSES - turns;
  return (
    <div className="skip-row">
      <button className="btn btn--ghost btn--sm" onClick={onSkip}>
        <SkipForward size={16} /> Skip this guess
      </button>
      <span className={`skip-row__hint ${left <= 2 ? 'is-low' : ''}`}>
        No idea? Use up a turn without naming anything. {left} of {MAX_GUESSES} turns left.
      </span>
    </div>
  );
}
