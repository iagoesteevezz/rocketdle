import type { CSSProperties } from 'react';
import { BODIES, type PoolItem } from '../../data/pools';
import { rarityClass } from '../../components/ItemIcon';
import { GuessInput } from '../classic/GuessInput';
import { GameFrame } from '../shared/GameFrame';
import { GuessChips, type Chip } from '../shared/GuessChips';
import { Hints } from '../shared/Hints';
import { ResultModal, ResultPanel } from '../shared/ResultPanel';
import { buildGuessShare } from '../shared/share';
import { useCelebration } from '../shared/useCelebration';
import { useDailyGuess, type Variant } from '../shared/useDailyGuess';

export const SILHOUETTE_ID = 'silhouette';

/** Misses after which the colours start showing through the silhouette. */
const GHOST_AT = 7;

export function SilhouetteGame({ variant, navigate }: { variant: Variant; navigate: (p: string) => void }) {
  const g = useDailyGuess(SILHOUETTE_ID, BODIES, variant);
  const roundKey = `${variant}-${g.secret.id}`;
  const { winOpen, setWinOpen, burst, celebrated } = useCelebration(g.freshWin, 900, roundKey);

  const misses = g.guesses.filter((x) => x.id !== g.secret.id).length;
  const chips: Chip[] = g.guesses.map((x) => {
    if (x.id === g.secret.id) return { id: x.id, name: x.name, status: 'correct' };
    const sameHitbox = !!x.hitbox && x.hitbox === g.secret.hitbox;
    return { id: x.id, name: x.name, status: sameHitbox ? 'partial' : 'wrong', note: sameHitbox ? 'same hitbox' : undefined };
  });

  const showSummary = g.won && !winOpen && (!g.freshWin || celebrated);
  const result = {
    variant,
    visual: <img className="result-thumb" src={g.secret.image} alt="" width={88} height={88} />,
    eyebrow: 'The car was',
    name: g.secret.name,
    meta: (
      <>
        {g.secret.hitbox ?? 'Unknown'} hitbox, <span className={`rarity-text ${rarityClass(g.secret.rarity)}`}>{g.secret.rarity}</span>
      </>
    ),
    stats: [
      { label: 'Guesses', value: g.guesses.length, tone: 'blue' as const },
      { label: 'Streak', value: g.streak, tone: 'orange' as const },
      { label: 'Best streak', value: g.stats.maxStreak },
    ],
    shareText: () =>
      buildGuessShare({ mode: 'Silhouette', icon: '🚗', puzzle: variant === 'daily' ? g.puzzle : null, chips, url: location.href.split('#')[0]! }),
    onPlayAgain: () => {
      setWinOpen(false);
      g.newPractice();
    },
    onGoPractice: () => {
      setWinOpen(false);
      navigate(`/${SILHOUETTE_ID}/practice`);
    },
  };

  return (
    <GameFrame
      modeId={SILHOUETTE_ID}
      variant={variant}
      navigate={navigate}
      title={variant === 'daily' ? 'Name today’s car from its shadow' : 'Name the car from its shadow'}
      subtitle={`${BODIES.length} car bodies. Yellow means your guess shares its hitbox.`}
      puzzle={g.puzzle}
      score={g.guesses.length}
      streak={g.streak}
      burst={burst}
    >
      <div
        className={`sil-stage ${g.won ? 'is-revealed' : ''} ${misses >= GHOST_AT ? 'is-ghost' : ''}`}
        style={{ '--mask': `url("${g.secret.mask}")` } as CSSProperties}
      >
        <img className="sil-stage__color" src={g.secret.image} alt={g.won ? g.secret.name : ''} draggable={false} />
        <div className="sil-stage__shadow" aria-hidden="true" />
        <span className="sil-stage__floor" aria-hidden="true" />
        {!g.won && <span className="sr-only">Silhouette of the secret car</span>}
      </div>

      {showSummary ? (
        <div className="card card--win">
          <ResultPanel {...result} />
        </div>
      ) : (
        <GuessInput<PoolItem>
          items={BODIES}
          exclude={g.guessedIds}
          onSubmit={g.submit}
          disabled={g.won}
          noun="car"
          renderMeta={(b) => (
            <>
              {b.hitbox ?? '—'} hitbox · <span className={`rarity-text ${rarityClass(b.rarity)}`}>{b.rarity}</span>
            </>
          )}
        />
      )}

      <Hints
        roundKey={roundKey}
        misses={misses}
        won={g.won}
        hints={[
          { label: 'Hitbox', at: 3, value: g.secret.hitbox ?? 'Unknown' },
          { label: 'Rarity', at: 5, value: g.secret.rarity },
          { label: 'Colours', at: GHOST_AT, value: 'Showing through' },
        ]}
      />

      <GuessChips chips={chips} newestId={g.revealId} />

      {variant === 'daily' && (
        <p className="game__yesterday">
          Yesterday’s car was <strong>{g.yesterday.name}</strong>
        </p>
      )}

      <ResultModal open={winOpen} onClose={() => setWinOpen(false)} title={g.guesses.length === 1 ? 'First-touch goal!' : 'Goal!'} {...result} />
    </GameFrame>
  );
}
