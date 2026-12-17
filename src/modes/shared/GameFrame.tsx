import type { ReactNode } from 'react';
import { CalendarDays, Shuffle } from 'lucide-react';
import { Scoreboard } from '../../components/Scoreboard';
import { GoalBurst } from '../../components/GoalBurst';
import { useT } from '../../lib/i18n';
import { SourceBar, SourceScoreboard } from './SourceBar';
import type { PlaySource } from './source';
import type { Variant } from './useDailyGuess';

interface Props {
  modeId: string;
  variant: Variant;
  /** Archive day or private match: swaps the scoreboard clock and the Daily / Practice switch. */
  source?: PlaySource;
  navigate: (path: string) => void;
  title: string;
  subtitle: string;
  puzzle: number;
  score: number;
  scoreLabel?: string;
  streak: number;
  streakLabel?: string;
  /** Orange box for sourced games (no streak at stake there): turns or rounds left. */
  left?: { value: number; label?: string };
  burst?: boolean;
  children: ReactNode;
}

/** Scoreboard, heading and the Daily / Practice switch: the frame every mode shares. */
export function GameFrame({ modeId, variant, source, navigate, title, subtitle, puzzle, score, scoreLabel, streak, streakLabel, left, burst, children }: Props) {
  const t = useT();
  return (
    <section className="game" aria-labelledby="game-title">
      {source ? (
        <SourceScoreboard
          source={source}
          score={score}
          scoreLabel={scoreLabel ?? ''}
          right={left?.value ?? 0}
          rightLabel={left?.label ?? t({ en: 'left', es: 'quedan' })}
        />
      ) : (
        <Scoreboard variant={variant} puzzle={puzzle} guesses={score} streak={streak} scoreLabel={scoreLabel} streakLabel={streakLabel} />
      )}
      <div className="game__intro">
        <h1 id="game-title" className="game__title">
          {title}
        </h1>
        <p className="game__subtitle">{subtitle}</p>
        {source ? (
          <SourceBar source={source} modeId={modeId} />
        ) : (
          <div className="variant-switch" role="tablist" aria-label={t({ en: 'Game variant', es: 'Variante de juego' })}>
            <button role="tab" aria-selected={variant === 'daily'} onClick={() => navigate(`/${modeId}`)}>
              <CalendarDays size={16} /> {t({ en: 'Daily', es: 'Diario' })}
            </button>
            <button role="tab" aria-selected={variant === 'practice'} onClick={() => navigate(`/${modeId}/practice`)}>
              <Shuffle size={16} /> {t({ en: 'Practice', es: 'Práctica' })}
            </button>
          </div>
        )}
      </div>
      {children}
      {burst && <GoalBurst />}
    </section>
  );
}
