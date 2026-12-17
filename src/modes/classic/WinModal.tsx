import { useState } from 'react';
import { Check, Shuffle, Share2 } from 'lucide-react';
import { Modal } from '../../components/Modal';
import { Countdown } from '../../components/Countdown';
import { CountUp } from '../../components/CountUp';
import { AuthorCard } from '../../components/AuthorCard';
import { ItemIcon, rarityClass } from '../../components/ItemIcon';
import type { RLItem } from '../../data/items';
import { translate, useLang, useT, type Text } from '../../lib/i18n';
import { ORIGIN_NAME, TYPE_NAME } from '../../pages/explore/labels';
import { liveStreak, type Stats } from '../../lib/storage';
import { buildShareText, copyToClipboard } from './share';
import { MAX_GUESSES } from '../shared/rules';
import type { Guess, Variant } from './useClassicGame';
import { ChallengeLink, resultTitle, SourceNextAction } from '../shared/ResultPanel';
import { sourceShareTitle, sourceShareUrl, type PlaySource } from '../shared/source';

interface Props {
  open: boolean;
  onClose: () => void;
  variant: Variant;
  /** Archive day or private match: no streak, different way out. */
  source?: PlaySource;
  /** Ran out of guesses: same panel, framed as the answer reveal. */
  lost?: boolean;
  secret: RLItem;
  guesses: Guess[];
  puzzle: number;
  day: number;
  stats: Stats;
  onPlayAgain: () => void;
  onGoPractice: () => void;
}

type CopyState = 'idle' | 'ok' | 'fail';
const SHARE_LABEL: Record<CopyState, Text> = {
  idle: { en: 'Share result', es: 'Compartir resultado' },
  ok: { en: 'Copied to clipboard', es: 'Copiado al portapapeles' },
  fail: { en: 'Copy failed, try again', es: 'No se pudo copiar, inténtalo de nuevo' },
};

export function WinSummary({
  variant,
  source,
  lost = false,
  secret,
  guesses,
  puzzle,
  day,
  stats,
  onPlayAgain,
  onGoPractice,
  showAuthor = false,
}: Omit<Props, 'open' | 'onClose'> & { showAuthor?: boolean }) {
  const t = useT();
  const lang = useLang();
  const [copied, setCopied] = useState<CopyState>('idle');
  const n = guesses.length;
  const isDaily = !source && variant === 'daily';
  const streak = isDaily ? liveStreak(stats, day) : stats.currentStreak;

  const share = async () => {
    const text = buildShareText({
      puzzle: variant === 'daily' ? puzzle : null,
      results: guesses.map((g) => g.result),
      lost,
      // keeps the /rocketdle/ base path
      url: source ? sourceShareUrl(source, 'classic') : window.location.href.split('#')[0]!,
      title: source ? sourceShareTitle(source, t({ en: 'Classic', es: 'Clásico' }), '🚀', lang) : undefined,
      lang,
    });
    const ok = await copyToClipboard(text);
    setCopied(ok ? 'ok' : 'fail');
    window.setTimeout(() => setCopied('idle'), 2200);
  };

  return (
    <div className="win">
      <div className="win__item">
        <span className="win__icon">
          <ItemIcon item={secret} size={76} />
        </span>
        <div>
          <p className="win__eyebrow">{lost
              ? t({ en: 'Out of guesses. The answer was', es: 'Sin intentos. La respuesta era' })
              : t({ en: 'The item was', es: 'El objeto era' })}</p>
          <p className="win__name">{secret.name}</p>
          <p className="win__meta">
            {lang === 'en' ? secret.type : translate(TYPE_NAME[secret.type], lang)}, <span className={`rarity-text ${rarityClass(secret.rarity)}`}>{secret.rarity}</span>
            {secret.year ? `, ${secret.year}` : ''}
            {secret.series ? ` · ${secret.series}` : secret.origin ? ` · ${lang === 'en' ? secret.origin : translate(ORIGIN_NAME[secret.origin], lang)}` : ''}
          </p>
        </div>
      </div>

      <dl className="win__stats">
        <div className="win__stat win__stat--blue">
          <dt>{t({ en: 'Guesses', es: 'Intentos' })}</dt>
          <dd>
            <CountUp value={n} />
          </dd>
        </div>
        {source ? (
          <div className="win__stat win__stat--orange">
            <dt>{t({ en: 'Turns to spare', es: 'Turnos de sobra' })}</dt>
            <dd>
              <CountUp value={MAX_GUESSES - n} />
            </dd>
          </div>
        ) : (
          <>
            <div className="win__stat win__stat--orange">
              <dt>{t({ en: 'Streak', es: 'Racha' })}</dt>
              <dd>
                <CountUp value={streak} />
              </dd>
            </div>
            <div className="win__stat">
              <dt>{t({ en: 'Best streak', es: 'Mejor racha' })}</dt>
              <dd>
                <CountUp value={stats.maxStreak} />
              </dd>
            </div>
          </>
        )}
      </dl>

      {isDaily && (
        <div className="win__next">
          <span>{t({ en: 'Next Rocketdle in', es: 'Siguiente Rocketdle en' })}</span>
          <Countdown />
        </div>
      )}

      <div className="win__actions">
        <button className={`btn btn--primary ${copied === 'ok' ? 'is-done' : ''}`} onClick={share}>
          <span className="btn__swap" key={copied}>
            {copied === 'ok' ? <Check size={18} /> : <Share2 size={18} />}
            {t(SHARE_LABEL[copied])}
          </span>
        </button>
        {source ? (
          <SourceNextAction source={source} modeId="classic" />
        ) : variant === 'practice' ? (
          <button className="btn btn--ghost" onClick={onPlayAgain}>
            <Shuffle size={18} /> {t({ en: 'Play another item', es: 'Jugar otro objeto' })}
          </button>
        ) : (
          <button className="btn btn--ghost" onClick={onGoPractice}>
            <Shuffle size={18} /> {t({ en: 'Keep playing in practice', es: 'Seguir en práctica' })}
          </button>
        )}
      </div>

      {isDaily && <ChallengeLink />}
      {showAuthor && <AuthorCard compact />}

      <p className="sr-only" aria-live="polite">
        {copied === 'ok' ? t({ en: 'Result copied to clipboard', es: 'Resultado copiado al portapapeles' }) : ''}
      </p>
    </div>
  );
}

export function WinModal({ open, onClose, ...rest }: Props) {
  const t = useT();
  return (
    <Modal open={open} onClose={onClose} title={t(resultTitle(!!rest.lost, rest.guesses.length))} className={rest.lost ? 'modal--lost' : 'modal--win'}>
      <WinSummary {...rest} showAuthor />
    </Modal>
  );
}
