import type { CSSProperties } from 'react';
import { EXPLOSIONS, type PoolItem } from '../../data/pools';
import { rarityClass } from '../../components/ItemIcon';
import { hashString } from '../../lib/seed';
import { GuessInput } from '../classic/GuessInput';
import { GameFrame } from '../shared/GameFrame';
import { GuessChips, turnChips } from '../shared/GuessChips';
import { Hints } from '../shared/Hints';
import { ResultModal, ResultPanel } from '../shared/ResultPanel';
import { HINT_AT, MAX_GUESSES } from '../shared/rules';
import { buildGuessShare } from '../shared/share';
import { SkipRow } from '../shared/SkipRow';
import { useCelebration } from '../shared/useCelebration';
import { useDailyGuess, type Variant } from '../shared/useDailyGuess';

export const EXPLOSION_ID = 'explosion';

const EXPLOSION_BY_ID = new Map(EXPLOSIONS.map((e) => [e.id, e]));

/** Zoom and blur per number of misses: every miss pulls the camera back. */
const ZOOM = [3.4, 2.75, 2.25, 1.85, 1.5, 1.25, 1.08, 1];
const BLUR = [7, 5, 3.5, 2.5, 1.5, 1, 0.5, 0];

/** Where the zoomed camera looks, stable per item so a reload shows the same frame. */
function focus(id: number) {
  const h = hashString(`focus-${id}`);
  return { x: 28 + (h % 45), y: 28 + ((h >>> 8) % 45) };
}

export function ExplosionGame({ variant, navigate }: { variant: Variant; navigate: (p: string) => void }) {
  const g = useDailyGuess(EXPLOSION_ID, EXPLOSIONS, variant);
  const roundKey = `${variant}-${g.secret.id}`;
  const { winOpen, setWinOpen, burst, celebrated } = useCelebration(g.freshWin, 800, roundKey, g.freshLoss);

  const step = g.over ? ZOOM.length - 1 : Math.min(g.turns, ZOOM.length - 1);
  const { x, y } = focus(g.secret.id);

  const chips = turnChips(g.turnIds, (id) => EXPLOSION_BY_ID.get(id), (e: PoolItem) => {
    if (e.id === g.secret.id) return { id: e.id, name: e.name, status: 'correct' };
    const sameRarity = e.rarity === g.secret.rarity;
    return { id: e.id, name: e.name, status: sameRarity ? 'partial' : 'wrong', note: sameRarity ? 'same rarity' : undefined };
  });

  const freshEnd = g.freshWin || g.freshLoss;
  const showSummary = g.over && !winOpen && (!freshEnd || celebrated);
  const result = {
    variant,
    visual: <img className="result-thumb result-thumb--cover" src={g.secret.image} alt="" width={88} height={88} />,
    eyebrow: g.lost ? 'Out of guesses. The goal explosion was' : 'The goal explosion was',
    name: g.secret.name,
    meta: <span className={`rarity-text ${rarityClass(g.secret.rarity)}`}>{g.secret.rarity}</span>,
    stats: [
      { label: 'Guesses', value: g.turns, tone: 'blue' as const },
      { label: 'Streak', value: g.streak, tone: 'orange' as const },
      { label: 'Best streak', value: g.stats.maxStreak },
    ],
    shareText: () =>
      buildGuessShare({
        mode: 'Goal Explosion',
        icon: '💥',
        puzzle: variant === 'daily' ? g.puzzle : null,
        chips,
        lost: g.lost,
        url: location.href.split('#')[0]!,
      }),
    onPlayAgain: () => {
      setWinOpen(false);
      g.newPractice();
    },
    onGoPractice: () => {
      setWinOpen(false);
      navigate(`/${EXPLOSION_ID}/practice`);
    },
  };

  return (
    <GameFrame
      modeId={EXPLOSION_ID}
      variant={variant}
      navigate={navigate}
      title={variant === 'daily' ? 'Name today’s goal explosion' : 'Name the goal explosion'}
      subtitle={`${EXPLOSIONS.length} goal explosions, ${MAX_GUESSES} guesses. Every miss zooms the camera out.`}
      puzzle={g.puzzle}
      score={g.turns}
      scoreLabel={`of ${MAX_GUESSES}`}
      streak={g.streak}
      burst={burst}
    >
      <div className={`zoom-stage ${g.won ? 'is-revealed' : ''} ${g.lost ? 'is-lost' : ''}`} aria-label={g.over ? g.secret.name : 'Zoomed-in frame of the secret goal explosion'} role="img">
        <img
          className="zoom-stage__img"
          src={g.secret.image}
          alt=""
          draggable={false}
          style={{ '--zoom': ZOOM[step], '--blur': `${BLUR[step]}px`, '--fx': `${x}%`, '--fy': `${y}%` } as CSSProperties}
        />
        <span className="zoom-stage__level" aria-hidden="true">
          {g.over ? 'Full replay' : `Zoom ×${ZOOM[step]!.toFixed(1)}`}
        </span>
      </div>

      {showSummary ? (
        <div className={`card ${g.lost ? 'card--lost' : 'card--win'}`}>
          <ResultPanel {...result} />
        </div>
      ) : (
        <GuessInput<PoolItem>
          items={EXPLOSIONS}
          exclude={g.guessedIds}
          onSubmit={g.submit}
          disabled={g.over}
          noun="goal explosion"
          renderMeta={(e) => <span className={`rarity-text ${rarityClass(e.rarity)}`}>{e.rarity}</span>}
        />
      )}

      {!g.over && <SkipRow turns={g.turns} onSkip={g.skip} />}

      <Hints
        roundKey={roundKey}
        misses={g.turns}
        won={g.over}
        hints={[
          { label: 'Rarity', at: HINT_AT[0], value: g.secret.rarity },
          { label: 'First letter', at: HINT_AT[1], value: `Starts with “${g.secret.name[0]!.toUpperCase()}”` },
        ]}
      />

      <GuessChips chips={chips} newestId={g.revealId} />

      {variant === 'daily' && (
        <p className="game__yesterday">
          Yesterday’s goal explosion was <strong>{g.yesterday.name}</strong>
        </p>
      )}

      <ResultModal
        open={winOpen}
        onClose={() => setWinOpen(false)}
        lost={g.lost}
        title={g.lost ? 'Saved by the keeper' : g.turns === 1 ? 'First-touch goal!' : 'Goal!'}
        {...result}
      />
    </GameFrame>
  );
}
