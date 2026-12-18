import type { CSSProperties } from 'react';
import { BODIES, type PoolItem } from '../../data/pools';
import { rarityClass } from '../../components/ItemIcon';
import { GuessInput } from '../classic/GuessInput';
import { GameFrame } from '../shared/GameFrame';
import { GuessChips, turnChips } from '../shared/GuessChips';
import { Hints } from '../shared/Hints';
import { ResultModal, ResultPanel, resultTitle } from '../shared/ResultPanel';
import { useLang, useT } from '../../lib/i18n';
import { modeById } from '../registry';
import { HINT_AT, MAX_GUESSES } from '../shared/rules';
import { buildGuessShare } from '../shared/share';
import { SkipRow } from '../shared/SkipRow';
import { useCelebration } from '../shared/useCelebration';
import { useDailyGuess, type Variant } from '../shared/useDailyGuess';
import { sourceKey, sourceShareTitle, sourceShareUrl, type PlaySource } from '../shared/source';
import { absoluteUrl } from '../../lib/urls';

export const SILHOUETTE_ID = 'silhouette';

const BODY_BY_ID = new Map(BODIES.map((b) => [b.id, b]));

export function SilhouetteGame({ variant, navigate, source }: { variant: Variant; navigate: (p: string) => void; source?: PlaySource }) {
  const t = useT();
  const lang = useLang();
  const modeName = t(modeById(SILHOUETTE_ID)!.name);
  const g = useDailyGuess(SILHOUETTE_ID, BODIES, variant, source);
  const roundKey = `${source ? sourceKey(SILHOUETTE_ID, source) : variant}-${g.secret.id}`;
  const { winOpen, setWinOpen, burst, celebrated } = useCelebration(g.freshWin, 900, roundKey, g.freshLoss);

  const chips = turnChips(g.turnIds, (id) => BODY_BY_ID.get(id), (x: PoolItem) => {
    if (x.id === g.secret.id) return { id: x.id, name: x.name, status: 'correct' };
    const sameHitbox = !!x.hitbox && x.hitbox === g.secret.hitbox;
    return { id: x.id, name: x.name, status: sameHitbox ? 'partial' : 'wrong', note: sameHitbox ? t({ en: 'same hitbox', es: 'misma hitbox' }) : undefined };
  });

  const freshEnd = g.freshWin || g.freshLoss;
  const showSummary = g.over && !winOpen && (!freshEnd || celebrated);
  const result = {
    variant,
    source,
    modeId: SILHOUETTE_ID,
    visual: <img className="result-thumb" src={g.secret.image} alt="" width={88} height={88} />,
    eyebrow: g.lost ? t({ en: 'Out of guesses. The car was', es: 'Sin intentos. El coche era' }) : t({ en: 'The car was', es: 'El coche era' }),
    name: g.secret.name,
    meta: (
      <>
        {t({ en: `${g.secret.hitbox ?? 'Unknown'} hitbox`, es: `Hitbox ${g.secret.hitbox ?? 'desconocida'}` })}, <span className={`rarity-text ${rarityClass(g.secret.rarity)}`}>{g.secret.rarity}</span>
      </>
    ),
    stats: source
      ? [
          { label: t({ en: 'Guesses', es: 'Intentos' }), value: g.turns, tone: 'blue' as const },
          { label: t({ en: 'Turns to spare', es: 'Turnos de sobra' }), value: MAX_GUESSES - g.turns, tone: 'orange' as const },
        ]
      : [
          { label: t({ en: 'Guesses', es: 'Intentos' }), value: g.turns, tone: 'blue' as const },
          { label: t({ en: 'Streak', es: 'Racha' }), value: g.streak, tone: 'orange' as const },
          { label: t({ en: 'Best streak', es: 'Mejor racha' }), value: g.stats.maxStreak },
        ],
    shareText: () =>
      buildGuessShare({
        mode: modeName,
        icon: '🚗',
        puzzle: variant === 'daily' ? g.puzzle : null,
        chips,
        lost: g.lost,
        lang,
        url: source ? sourceShareUrl(source, SILHOUETTE_ID) : absoluteUrl(),
        title: source ? sourceShareTitle(source, modeName, '🚗', lang) : undefined,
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
      source={source}
      navigate={navigate}
      title={
        variant === 'daily' && !source
          ? t({ en: 'Name today’s car from its shadow', es: 'Adivina el coche de hoy por su sombra' })
          : t({ en: 'Name the car from its shadow', es: 'Adivina el coche por su sombra' })
      }
      subtitle={t({
        en: `${BODIES.length} car bodies, ${MAX_GUESSES} guesses. Yellow means your guess shares its hitbox.`,
        es: `${BODIES.length} coches, ${MAX_GUESSES} intentos. Amarillo significa que tu intento comparte su hitbox.`,
      })}
      puzzle={g.puzzle}
      score={g.turns}
      scoreLabel={t({ en: `of ${MAX_GUESSES}`, es: `de ${MAX_GUESSES}` })}
      streak={g.streak}
      left={{ value: MAX_GUESSES - g.turns }}
      burst={burst}
    >
      <div
        className={`sil-stage ${g.over ? 'is-revealed' : ''} ${g.turns >= HINT_AT[1] ? 'is-ghost' : ''}`}
        style={{ '--mask': `url("${g.secret.mask}")` } as CSSProperties}
      >
        <img className="sil-stage__color" src={g.secret.image} alt={g.over ? g.secret.name : ''} draggable={false} />
        <div className="sil-stage__shadow" aria-hidden="true" />
        <span className="sil-stage__floor" aria-hidden="true" />
        {!g.over && <span className="sr-only">{t({ en: 'Silhouette of the secret car', es: 'Silueta del coche secreto' })}</span>}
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
          noun={{ en: 'car', es: 'un coche' }}
          renderMeta={(b) => (
            <>
              {lang === 'en' ? `${b.hitbox ?? '—'} hitbox` : `Hitbox ${b.hitbox ?? '—'}`} · <span className={`rarity-text ${rarityClass(b.rarity)}`}>{b.rarity}</span>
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
          { label: t({ en: 'Hitbox', es: 'Hitbox' }), at: HINT_AT[0], value: g.secret.hitbox ?? t({ en: 'Unknown', es: 'Desconocida' }) },
          { label: t({ en: 'Colours', es: 'Colores' }), at: HINT_AT[1], value: t({ en: 'Showing through', es: 'Ya se ven' }) },
        ]}
      />

      <GuessChips chips={chips} newestId={g.revealId} />

      {variant === 'daily' && !source && (
        <p className="game__yesterday">
          {t({ en: 'Yesterday’s car was', es: 'El coche de ayer fue' })} <strong>{g.yesterday.name}</strong>
        </p>
      )}

      <ResultModal
        open={winOpen}
        onClose={() => setWinOpen(false)}
        lost={g.lost}
        title={t(resultTitle(g.lost, g.turns))}
        {...result}
      />
    </GameFrame>
  );
}
