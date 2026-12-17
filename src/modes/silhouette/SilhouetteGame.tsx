import type { CSSProperties } from 'react';
import { BODIES, type PoolItem } from '../../data/pools';
import { rarityClass } from '../../components/ItemIcon';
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

export const SILHOUETTE_ID = 'silhouette';

const BODY_BY_ID = new Map(BODIES.map((b) => [b.id, b]));

export function SilhouetteGame({ variant, navigate }: { variant: Variant; navigate: (p: string) => void }) {
  const g = useDailyGuess(SILHOUETTE_ID, BODIES, variant);
  const roundKey = `${variant}-${g.secret.id}`;
  const { winOpen, setWinOpen, burst, celebrated } = useCelebration(g.freshWin, 900, roundKey, g.freshLoss);

  const chips = turnChips(g.turnIds, (id) => BODY_BY_ID.get(id), (x: PoolItem) => {
    if (x.id === g.secret.id) return { id: x.id, name: x.name, status: 'correct' };
    const sameHitbox = !!x.hitbox && x.hitbox === g.secret.hitbox;
    return { id: x.id, name: x.name, status: sameHitbox ? 'partial' : 'wrong', note: sameHitbox ? 'same hitbox' : undefined };
  });

  const freshEnd = g.freshWin || g.freshLoss;
  const showSummary = g.over && !winOpen && (!freshEnd || celebrated);
  const result = {
    variant,
    visual: <img className="result-thumb" src={g.secret.image} alt="" width={88} height={88} />,
    eyebrow: g.lost ? 'Out of guesses. The car was' : 'The car was',
    name: g.secret.name,
    meta: (
      <>
        {g.secret.hitbox ?? 'Unknown'} hitbox, <span className={`rarity-text ${rarityClass(g.secret.rarity)}`}>{g.secret.rarity}</span>
      </>
    ),
    stats: [
      { label: 'Guesses', value: g.turns, tone: 'blue' as const },
      { label: 'Streak', value: g.streak, tone: 'orange' as const },
      { label: 'Best streak', value: g.stats.maxStreak },
    ],
    shareText: () =>
      buildGuessShare({
        mode: 'Silhouette',
        icon: '🚗',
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
      navigate(`/${SILHOUETTE_ID}/practice`);
    },
  };

  return (
    <GameFrame
      modeId={SILHOUETTE_ID}
      variant={variant}
      navigate={navigate}
      title={variant === 'daily' ? 'Name today’s car from its shadow' : 'Name the car from its shadow'}
      subtitle={`${BODIES.length} car bodies, ${MAX_GUESSES} guesses. Yellow means your guess shares its hitbox.`}
      puzzle={g.puzzle}
      score={g.turns}
      scoreLabel={`of ${MAX_GUESSES}`}
      streak={g.streak}
      burst={burst}
    >
      <div
        className={`sil-stage ${g.over ? 'is-revealed' : ''} ${g.turns >= HINT_AT[1] ? 'is-ghost' : ''}`}
        style={{ '--mask': `url("${g.secret.mask}")` } as CSSProperties}
      >
        <img className="sil-stage__color" src={g.secret.image} alt={g.over ? g.secret.name : ''} draggable={false} />
        <div className="sil-stage__shadow" aria-hidden="true" />
        <span className="sil-stage__floor" aria-hidden="true" />
        {!g.over && <span className="sr-only">Silhouette of the secret car</span>}
      </div>

      {showSummary ? (
        <div className={`card ${g.lost ? 'card--lost' : 'card--win'}`}>
          <ResultPanel {...result} />
        </div>
      ) : (
        <GuessInput<PoolItem>
          items={BODIES}
          exclude={g.guessedIds}
          onSubmit={g.submit}
          disabled={g.over}
          noun="car"
          renderMeta={(b) => (
            <>
              {b.hitbox ?? '—'} hitbox · <span className={`rarity-text ${rarityClass(b.rarity)}`}>{b.rarity}</span>
            </>
          )}
        />
      )}

      {!g.over && <SkipRow turns={g.turns} onSkip={g.skip} />}

      <Hints
        roundKey={roundKey}
        misses={g.turns}
        won={g.over}
        hints={[
          { label: 'Hitbox', at: HINT_AT[0], value: g.secret.hitbox ?? 'Unknown' },
          { label: 'Colours', at: HINT_AT[1], value: 'Showing through' },
        ]}
      />

      <GuessChips chips={chips} newestId={g.revealId} />

      {variant === 'daily' && (
        <p className="game__yesterday">
          Yesterday’s car was <strong>{g.yesterday.name}</strong>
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
