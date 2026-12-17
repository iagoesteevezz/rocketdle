import { Countdown } from './Countdown';

interface Props {
  variant: 'daily' | 'practice';
  puzzle: number;
  guesses: number;
  streak: number;
  /** Label for the blue box; defaults to guess/guesses. */
  scoreLabel?: string;
  /** Label for the orange box; defaults to "streak". */
  streakLabel?: string;
}

/**
 * In-match style scoreboard: blue team box (your guesses), the clock in the middle
 * (time until the next puzzle) and the orange team box (your streak).
 * Numbers are keyed by value so they roll in whenever they change.
 */
export function Scoreboard({ variant, puzzle, guesses, streak, scoreLabel, streakLabel = 'streak' }: Props) {
  return (
    <div className="scoreboard" role="group" aria-label="Scoreboard">
      <div className="scoreboard__team scoreboard__team--blue">
        <span className="scoreboard__num" key={`g${guesses}`}>
          {guesses}
        </span>
        <span className="scoreboard__label">{scoreLabel ?? (guesses === 1 ? 'guess' : 'guesses')}</span>
      </div>
      <div className="scoreboard__clock">
        <span className="scoreboard__title">{variant === 'daily' ? `Rocketdle #${puzzle}` : 'Practice'}</span>
        {variant === 'daily' ? <Countdown /> : <span className="countdown">∞</span>}
      </div>
      <div className="scoreboard__team scoreboard__team--orange">
        <span className="scoreboard__num" key={`s${streak}`}>
          {streak}
        </span>
        <span className="scoreboard__label">{streakLabel}</span>
      </div>
    </div>
  );
}
