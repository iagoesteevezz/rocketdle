import type { CSSProperties } from 'react';
import { EXPLOSIONS, type PoolItem } from '../../data/pools';
import { rarityClass } from '../../components/ItemIcon';
import { hashString } from '../../lib/seed';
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

export function ExplosionGame({ variant, navigate, source }: { variant: Variant; navigate: (p: string) => void; source?: PlaySource }) {
  const t = useT();
  const lang = useLang();
  const modeName = t(modeById(EXPLOSION_ID)!.name);
  const g = useDailyGuess(EXPLOSION_ID, EXPLOSIONS, variant, source);
  const roundKey = `${source ? sourceKey(EXPLOSION_ID, source) : variant}-${g.secret.id}`;
  const { winOpen, setWinOpen, burst, celebrated } = useCelebration(g.freshWin, 800, roundKey, g.freshLoss);

  const step = g.over ? ZOOM.length - 1 : Math.min(g.turns, ZOOM.length - 1);
  const { x, y } = focus(g.secret.id);

  const chips = turnChips(g.turnIds, (id) => EXPLOSION_BY_ID.get(id), (e: PoolItem) => {
    if (e.id === g.secret.id) return { id: e.id, name: e.name, status: 'correct' };
    const sameRarity = e.rarity === g.secret.rarity;
    return { id: e.id, name: e.name, status: sameRarity ? 'partial' : 'wrong', note: sameRarity ? t({ en: 'same rarity', es: 'misma rareza' }) : undefined };
  });

  const freshEnd = g.freshWin || g.freshLoss;
  const showSummary = g.over && !winOpen && (!freshEnd || celebrated);
  const result = {
    variant,
    source,
    modeId: EXPLOSION_ID,
    visual: <img className="result-thumb result-thumb--cover" src={g.secret.image} alt="" width={88} height={88} />,
    eyebrow: g.lost
      ? t({ en: 'Out of guesses. The goal explosion was', es: 'Sin intentos. La explosión de gol era' })
      : t({ en: 'The goal explosion was', es: 'La explosión de gol era' }),
    name: g.secret.name,
    meta: <span className={`rarity-text ${rarityClass(g.secret.rarity)}`}>{g.secret.rarity}</span>,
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
        icon: '💥',
        puzzle: variant === 'daily' ? g.puzzle : null,
        chips,
        lost: g.lost,
        lang,
        url: source ? sourceShareUrl(source, EXPLOSION_ID) : absoluteUrl(),
        title: source ? sourceShareTitle(source, modeName, '💥', lang) : undefined,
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
      source={source}
      navigate={navigate}
      title={
        variant === 'daily' && !source
          ? t({ en: 'Name today’s goal explosion', es: 'Adivina la explosión de gol de hoy' })
          : t({ en: 'Name the goal explosion', es: 'Adivina la explosión de gol' })
      }
      subtitle={t({
        en: `${EXPLOSIONS.length} goal explosions, ${MAX_GUESSES} guesses. Every miss zooms the camera out.`,
        es: `${EXPLOSIONS.length} explosiones de gol, ${MAX_GUESSES} intentos. Cada fallo aleja la cámara.`,
      })}
      puzzle={g.puzzle}
      score={g.turns}
      scoreLabel={t({ en: `of ${MAX_GUESSES}`, es: `de ${MAX_GUESSES}` })}
      streak={g.streak}
      left={{ value: MAX_GUESSES - g.turns }}
      burst={burst}
    >
      <div className={`zoom-stage ${g.won ? 'is-revealed' : ''} ${g.lost ? 'is-lost' : ''}`} aria-label={g.over ? g.secret.name : t({ en: 'Zoomed-in frame of the secret goal explosion', es: 'Fotograma ampliado de la explosión de gol secreta' })} role="img">
        <img
          className="zoom-stage__img"
          src={g.secret.image}
          alt=""
          draggable={false}
          style={{ '--zoom': ZOOM[step], '--blur': `${BLUR[step]}px`, '--fx': `${x}%`, '--fy': `${y}%` } as CSSProperties}
        />
        <span className="zoom-stage__level" aria-hidden="true">
          {g.over ? t({ en: 'Full replay', es: 'Repetición completa' }) : `Zoom ×${ZOOM[step]!.toFixed(1)}`}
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
          noun={{ en: 'goal explosion', es: 'una explosión' }}
          renderMeta={(e) => <span className={`rarity-text ${rarityClass(e.rarity)}`}>{e.rarity}</span>}
        />
      )}

      {!g.over && <SkipRow turns={g.turns} onSkip={g.skip} />}

      <Hints
        roundKey={roundKey}
        misses={g.turns}
        won={g.over}
        hints={[
          { label: t({ en: 'Rarity', es: 'Rareza' }), at: HINT_AT[0], value: g.secret.rarity },
          {
            label: t({ en: 'First letter', es: 'Primera letra' }),
            at: HINT_AT[1],
            value: t({ en: `Starts with “${g.secret.name[0]!.toUpperCase()}”`, es: `Empieza por «${g.secret.name[0]!.toUpperCase()}»` }),
          },
        ]}
      />

      <GuessChips chips={chips} newestId={g.revealId} />

      {variant === 'daily' && !source && (
        <p className="game__yesterday">
          {t({ en: 'Yesterday’s goal explosion was', es: 'La explosión de gol de ayer fue' })} <strong>{g.yesterday.name}</strong>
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
