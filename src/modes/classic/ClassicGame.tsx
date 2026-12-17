import { useEffect, useState } from 'react';
import { CalendarDays, Shuffle } from 'lucide-react';
import { CLASSIC_ITEMS } from '../../data/items';
import { ItemIcon, rarityClass } from '../../components/ItemIcon';
import { liveStreak } from '../../lib/storage';
import { motionEnabled, REVEAL_FLIP_MS, REVEAL_STAGGER_MS } from '../../lib/motion';
import { GoalBurst } from '../../components/GoalBurst';
import { Scoreboard } from '../../components/Scoreboard';
import { ATTRIBUTES } from './compare';
import { Clues } from './Clues';
import { GuessInput } from './GuessInput';
import { GuessTable, localItemLabel } from './GuessTable';
import { guessPool, useClassicGame, type Variant } from './useClassicGame';
import { MAX_GUESSES } from '../shared/rules';
import { SkipRow } from '../shared/SkipRow';
import { WinModal, WinSummary } from './WinModal';
import { SourceBar, SourceScoreboard } from '../shared/SourceBar';
import type { PlaySource } from '../shared/source';
import { translate, useLang, useT } from '../../lib/i18n';
import { TYPE_NAME } from '../../pages/explore/labels';

interface Props {
  variant: Variant;
  navigate: (path: string) => void;
  /** Archive day or private match instead of today's daily / practice. */
  source?: PlaySource;
}

const BURST_MS = 900;

export function ClassicGame({ variant, navigate, source }: Props) {
  const t = useT();
  const lang = useLang();
  const typeName = (type: keyof typeof TYPE_NAME) => (lang === 'en' ? type : translate(TYPE_NAME[type], lang));
  const ofMax = t({ en: `of ${MAX_GUESSES}`, es: `de ${MAX_GUESSES}` });
  const game = useClassicGame(variant, source);
  // Archive days search the pool their day had (launch days: the full catalogue); matches play like practice.
  const pool = source?.kind === 'archive' || (!source && variant === 'daily') ? guessPool(game.day) : CLASSIC_ITEMS;
  const isDaily = !source && variant === 'daily';
  const [winOpen, setWinOpen] = useState(false);
  const [burst, setBurst] = useState(false);
  /** True once the fresh-win sequence (flip → goal burst → modal) has played. */
  const [celebrated, setCelebrated] = useState(false);
  const freshWin = game.won && game.revealId === game.secret.id;
  const freshEnd = freshWin || game.freshLoss;

  // Win: flip → goal burst → modal. Loss: flip → modal with the answer (no burst).
  useEffect(() => {
    if (!freshEnd) return;
    const motion = motionEnabled();
    const flipDone = motion ? (ATTRIBUTES.length + 1) * REVEAL_STAGGER_MS + REVEAL_FLIP_MS : 0;
    const timers = [
      window.setTimeout(() => motion && freshWin && setBurst(true), flipDone),
      window.setTimeout(
        () => {
          setWinOpen(true);
          setCelebrated(true);
        },
        flipDone + (motion && freshWin ? BURST_MS * 0.55 : 200),
      ),
      window.setTimeout(() => setBurst(false), flipDone + BURST_MS + 400),
    ];
    return () => timers.forEach(window.clearTimeout);
  }, [freshEnd, freshWin]);

  useEffect(() => {
    setWinOpen(false);
    setCelebrated(false);
    setBurst(false);
  }, [variant, game.secret.id, source?.kind]);

  const showSummary = game.over && !winOpen && (!freshEnd || celebrated);
  const streak = isDaily ? liveStreak(game.stats, game.day) : game.stats.currentStreak;
  // Hold the scoreboard's streak until the celebration, so it doesn't spoil the reveal.
  const [shownStreak, setShownStreak] = useState(streak);
  useEffect(() => {
    if (!freshEnd || celebrated) setShownStreak(streak);
  }, [streak, freshEnd, celebrated]);

  const winProps = {
    variant,
    source,
    lost: game.lost,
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
      {source ? (
        <SourceScoreboard
          source={source}
          score={game.guesses.length}
          scoreLabel={ofMax}
          right={MAX_GUESSES - game.guesses.length}
          rightLabel={t({ en: 'left', es: 'quedan' })}
        />
      ) : (
        <Scoreboard
          variant={variant}
          puzzle={game.puzzle}
          guesses={game.guesses.length}
          scoreLabel={ofMax}
          streak={shownStreak}
        />
      )}

      <div className="game__intro">
        <h1 id="game-title" className="game__title">
          {isDaily
            ? t({ en: 'Guess today’s Rocket League item', es: 'Adivina el objeto de Rocket League de hoy' })
            : t({ en: 'Guess the Rocket League item', es: 'Adivina el objeto de Rocket League' })}
        </h1>
        <p className="game__subtitle">
          {source?.kind === 'archive'
            ? t({
                en: `That day’s secret item out of ${pool.length}. Replays never touch your streak.`,
                es: `El objeto secreto de ese día, entre ${pool.length}. Las repeticiones no tocan tu racha.`,
              })
            : source?.kind === 'match'
              ? t({
                  en: 'One secret item for everyone with this link. No stats, just bragging rights.',
                  es: 'Un objeto secreto para todos los que tengan este enlace. Sin estadísticas, solo para presumir.',
                })
              : variant === 'daily'
                ? t({
                    en: `One secret item out of ${pool.length}, the same for every player.`,
                    es: `Un objeto secreto entre ${pool.length}, el mismo para todos los jugadores.`,
                  })
                : t({
                    en: 'A random item every round. Practice never touches your daily streak.',
                    es: 'Un objeto al azar en cada ronda. La práctica nunca toca tu racha diaria.',
                  })}
        </p>
        {source ? (
          <SourceBar source={source} modeId="classic" />
        ) : (
          <div className="variant-switch" role="tablist" aria-label={t({ en: 'Game variant', es: 'Variante de juego' })}>
            <button role="tab" aria-selected={variant === 'daily'} onClick={() => navigate('/classic')}>
              <CalendarDays size={16} /> {t({ en: 'Daily', es: 'Diario' })}
            </button>
            <button role="tab" aria-selected={variant === 'practice'} onClick={() => navigate('/classic/practice')}>
              <Shuffle size={16} /> {t({ en: 'Practice', es: 'Práctica' })}
            </button>
          </div>
        )}
      </div>

      {showSummary ? (
        <div className={`card ${game.lost ? 'card--lost' : 'card--win'}`}>
          <WinSummary {...winProps} />
        </div>
      ) : (
        <GuessInput
          items={pool}
          exclude={game.guessedIds}
          onSubmit={game.submit}
          disabled={game.over}
          renderIcon={(item) => <ItemIcon item={item} size={36} />}
          renderLabel={(item) => localItemLabel(item, lang)}
          renderMeta={(item) => (
            <>
              {typeName(item.type)} · <span className={`rarity-text ${rarityClass(item.rarity)}`}>{item.rarity}</span>
            </>
          )}
        />
      )}

      {!game.over && <SkipRow turns={game.guesses.length} onSkip={game.skip} />}

      <Clues secret={game.secret} guesses={game.guesses.length} won={game.over} />

      {variant === 'practice' && !game.over && game.guesses.length > 0 && (
        <p className="game__count">
          <button className="link-btn" onClick={game.newPractice}>
            {t({ en: 'Give up and draw another item', es: 'Rendirse y sacar otro objeto' })}
          </button>
        </p>
      )}

      <GuessTable guesses={game.guesses} revealId={game.revealId} />

      {game.guesses.length === 0 && (
        <div className="legend" aria-label={t({ en: 'Color legend', es: 'Leyenda de colores' })}>
          <span>
            <i className="swatch swatch--correct" /> {t({ en: 'Exact match', es: 'Acierto exacto' })}
          </span>
          <span>
            <i className="swatch swatch--partial" /> {t({ en: 'Close', es: 'Cerca' })}
          </span>
          <span>
            <i className="swatch swatch--wrong" /> {t({ en: 'No match', es: 'Sin coincidencia' })}
          </span>
          <span>{t({ en: '↑ ↓ The secret is higher or lower', es: '↑ ↓ El secreto está por encima o por debajo' })}</span>
        </div>
      )}

      {isDaily && (
        <p className="game__yesterday">
          {t({ en: 'Yesterday’s item was', es: 'El objeto de ayer fue' })} <strong>{game.yesterday.name}</strong> ({typeName(game.yesterday.type)})
        </p>
      )}

      {burst && <GoalBurst />}
      <WinModal open={winOpen} onClose={() => setWinOpen(false)} {...winProps} />
    </section>
  );
}
