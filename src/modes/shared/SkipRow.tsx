import { SkipForward } from 'lucide-react';
import { useT } from '../../lib/i18n';
import { MAX_GUESSES } from './rules';

/** "Skip this guess" + how many turns are left. Shared by every guess-the-item mode. */
export function SkipRow({ turns, onSkip }: { turns: number; onSkip: () => void }) {
  const t = useT();
  const left = MAX_GUESSES - turns;
  return (
    <div className="skip-row">
      <button className="btn btn--ghost btn--sm" onClick={onSkip}>
        <SkipForward size={16} /> {t({ en: 'Skip this guess', es: 'Saltar este intento' })}
      </button>
      <span className={`skip-row__hint ${left <= 2 ? 'is-low' : ''}`}>
        {t({
          en: `No idea? Use up a turn without naming anything. ${left} of ${MAX_GUESSES} turns left.`,
          es: `¿Ni idea? Gasta un turno sin decir nada. ${left === 1 ? 'Te queda 1' : `Te quedan ${left}`} de ${MAX_GUESSES} turnos.`,
        })}
      </span>
    </div>
  );
}
