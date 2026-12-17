import { useEffect, useState } from 'react';
import { CalendarDays, Shuffle, SkipForward } from 'lucide-react';
import { CLASSIC_ITEMS, itemLabel } from '../../data/items';
import { ItemIcon, rarityClass } from '../../components/ItemIcon';
import { liveStreak } from '../../lib/storage';
import { motionEnabled, REVEAL_FLIP_MS, REVEAL_STAGGER_MS } from '../../lib/motion';
import { GoalBurst } from '../../components/GoalBurst';
import { Scoreboard } from '../../components/Scoreboard';
import { ATTRIBUTES } from './compare';
import { Clues } from './Clues';
import { GuessInput } from './GuessInput';
import { GuessTable } from './GuessTable';
import { guessPool, useClassicGame, type Variant } from './useClassicGame';
import { WinModal, WinSummary } from './WinModal';

interface Props {
  variant: Variant;
  navigate: (path: string) => void;
}

const BURST_MS = 900;

export function ClassicGame({ variant, navigate }: Props) {
  const game = useClassicGame(variant);
  const pool = variant === 'daily' ? guessPool(game.day) : CLASSIC_ITEMS;
  const [winOpen, setWinOpen] = useState(false);
  const [burst, setBurst] = useState(false);
  /** True once the fresh-win sequence (flip → goal burst → modal) has played. */
  const [celebrated, setCelebrated] = useState(false);
  const freshWin = game.won && game.revealId === game.secret.id;

  useEffect(() => {
    if (!freshWin) return;
    const motion = motionEnabled();
    const flipDone = motion ? (ATTRIBUTES.length + 1) * REVEAL_STAGGER_MS + REVEAL_FLIP_MS : 0;
    const timers = [
      window.setTimeout(() => motion && setBurst(true), flipDone),
      window.setTimeout(
        () => {
          setWinOpen(true);
          setCelebrated(true);
        },
        flipDone + (motion ? BURST_MS * 0.55 : 0),
      ),
      window.setTimeout(() => setBurst(false), flipDone + BURST_MS + 400),
    ];
    return () => timers.forEach(window.clearTimeout);
  }, [freshWin]);

  useEffect(() => {
    setWinOpen(false);
    setCelebrated(false);
    setBurst(false);
  }, [variant, game.secret.id]);

  const showSummary = game.won && !winOpen && (!freshWin || celebrated);
  const streak = variant === 'daily' ? liveStreak(game.stats, game.day) : game.stats.currentStreak;
  // Hold the scoreboard's streak until the celebration, so it doesn't spoil the reveal.
  const [shownStreak, setShownStreak] = useState(streak);
  useEffect(() => {
    if (!freshWin || celebrated) setShownStreak(streak);
  }, [streak, freshWin, celebrated]);

  const winProps = {
    variant,
    secret: game.secret,
    guesses: game.guesses,
    puzzle: game.puzzle,
    day: game.day,
    stats: game.stats,
    onPlayAgain: () => {
      setWinOpen(false);
      game.newPractice();
    },
    onGoPractice: () => {
      setWinOpen(false);
      navigate('/classic/practice');
    },
  };

  return (
    <section className="game" aria-labelledby="game-title">
      <Scoreboard variant={variant} puzzle={game.puzzle} guesses={game.guesses.length} streak={shownStreak} />

      <div className="game__intro">
        <h1 id="game-title" className="game__title">
          {variant === 'daily' ? 'Guess today’s Rocket League item' : 'Guess the Rocket League item'}
        </h1>
        <p className="game__subtitle">
          {variant === 'daily'
            ? `One secret item out of ${pool.length}, the same for every player.`
            : 'A random item every round. Practice never touches your daily streak.'}
        </p>
        <div className="variant-switch" role="tablist" aria-label="Game variant">
          <button role="tab" aria-selected={variant === 'daily'} onClick={() => navigate('/classic')}>
            <CalendarDays size={16} /> Daily
          </button>
          <button role="tab" aria-selected={variant === 'practice'} onClick={() => navigate('/classic/practice')}>
            <Shuffle size={16} /> Practice
          </button>
        </div>
      </div>

      {showSummary ? (
        <div className="card card--win">
          <WinSummary {...winProps} />
        </div>
      ) : (
        <GuessInput
          items={pool}
          exclude={game.guessedIds}
          onSubmit={game.submit}
          disabled={game.won}
          renderIcon={(item) => <ItemIcon item={item} size={36} />}
          renderLabel={itemLabel}
          renderMeta={(item) => (
            <>
              {item.type} · <span className={`rarity-text ${rarityClass(item.rarity)}`}>{item.rarity}</span>
            </>
          )}
        />
      )}

      {!game.won && (
        <div className="skip-row">
          <button className="btn btn--ghost btn--sm" onClick={game.skip}>
            <SkipForward size={16} /> Skip this guess
          </button>
          <span className="skip-row__hint">No idea? Use up a turn without naming an item. Hints unlock sooner.</span>
        </div>
      )}

      <Clues secret={game.secret} guesses={game.guesses.length} won={game.won} />

      {variant === 'practice' && !game.won && game.guesses.length > 0 && (
        <p className="game__count">
          <button className="link-btn" onClick={game.newPractice}>
            Give up and draw another item
          </button>
        </p>
      )}

      <GuessTable guesses={game.guesses} revealId={game.revealId} />

      {game.guesses.length === 0 && (
        <div className="legend" aria-label="Color legend">
          <span>
            <i className="swatch swatch--correct" /> Exact match
          </span>
          <span>
            <i className="swatch swatch--partial" /> Close
          </span>
          <span>
            <i className="swatch swatch--wrong" /> No match
          </span>
          <span>↑ ↓ The secret is higher or lower</span>
        </div>
      )}

      {variant === 'daily' && (
        <p className="game__yesterday">
          Yesterday’s item was <strong>{game.yesterday.name}</strong> ({game.yesterday.type})
        </p>
      )}

      {burst && <GoalBurst />}
      <WinModal open={winOpen} onClose={() => setWinOpen(false)} {...winProps} />
    </section>
  );
}
