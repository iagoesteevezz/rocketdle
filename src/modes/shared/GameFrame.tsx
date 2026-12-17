import type { ReactNode } from 'react';
import { CalendarDays, Shuffle } from 'lucide-react';
import { Scoreboard } from '../../components/Scoreboard';
import { GoalBurst } from '../../components/GoalBurst';
import type { Variant } from './useDailyGuess';

interface Props {
  modeId: string;
  variant: Variant;
  navigate: (path: string) => void;
  title: string;
  subtitle: string;
  puzzle: number;
  score: number;
  scoreLabel?: string;
  streak: number;
  streakLabel?: string;
  burst?: boolean;
  children: ReactNode;
}

/** Scoreboard, heading and the Daily / Practice switch: the frame every mode shares. */
export function GameFrame({ modeId, variant, navigate, title, subtitle, puzzle, score, scoreLabel, streak, streakLabel, burst, children }: Props) {
  return (
    <section className="game" aria-labelledby="game-title">
      <Scoreboard variant={variant} puzzle={puzzle} guesses={score} streak={streak} scoreLabel={scoreLabel} streakLabel={streakLabel} />
      <div className="game__intro">
        <h1 id="game-title" className="game__title">
          {title}
        </h1>
        <p className="game__subtitle">{subtitle}</p>
        <div className="variant-switch" role="tablist" aria-label="Game variant">
          <button role="tab" aria-selected={variant === 'daily'} onClick={() => navigate(`/${modeId}`)}>
            <CalendarDays size={16} /> Daily
          </button>
          <button role="tab" aria-selected={variant === 'practice'} onClick={() => navigate(`/${modeId}/practice`)}>
            <Shuffle size={16} /> Practice
          </button>
        </div>
      </div>
      {children}
      {burst && <GoalBurst />}
    </section>
  );
}
