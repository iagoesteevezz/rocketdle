import { useState, type ReactNode } from 'react';
import { CalendarDays, Check, Plus, Share2, Shuffle, Swords } from 'lucide-react';
import { AuthorCard } from '../../components/AuthorCard';
import { Countdown } from '../../components/Countdown';
import { CountUp } from '../../components/CountUp';
import { Modal } from '../../components/Modal';
import { useT, type Text } from '../../lib/i18n';
import { copyToClipboard } from '../classic/share';
import type { PlaySource } from './source';
import type { Variant } from './useDailyGuess';
import './source.css';

export interface ResultProps {
  variant: Variant;
  /** Archive day or private match: different ways out, no countdown. */
  source?: PlaySource;
  /** Needed with `source` (links back to the right mode). */
  modeId?: string;
  visual: ReactNode;
  eyebrow: string;
  name: string;
  meta?: ReactNode;
  stats: { label: string; value: number; tone?: 'blue' | 'orange' }[];
  shareText: () => string;
  onPlayAgain: () => void;
  onGoPractice: () => void;
}

type CopyState = 'idle' | 'ok' | 'fail';
const SHARE_LABEL: Record<CopyState, Text> = {
  idle: { en: 'Share result', es: 'Compartir resultado' },
  ok: { en: 'Copied to clipboard', es: 'Copiado al portapapeles' },
  fail: { en: 'Copy failed, try again', es: 'No se pudo copiar, inténtalo de nuevo' },
};

/** Result modal heading, shared by every guess mode: a save, a first-touch goal or a goal. */
export function resultTitle(lost: boolean, turns: number): Text {
  if (lost) return { en: 'Saved by the keeper', es: '¡Paradón!' };
  return turns === 1 ? { en: 'First-touch goal!', es: '¡Gol al primer toque!' } : { en: 'Goal!', es: '¡Gol!' };
}

/** "Challenge a friend" → versus page. Shown under every finished daily. */
export function ChallengeLink() {
  const t = useT();
  return (
    <p className="win__challenge">
      <a href="#/versus">
        <Swords size={16} aria-hidden="true" />
        {t({ en: 'Challenge a friend', es: 'Reta a un amigo' })}
      </a>
      <span className="muted">{t({ en: 'compare results, no spoilers', es: 'comparad resultados, sin spoilers' })}</span>
    </p>
  );
}

/** Second button for archive days and private matches. */
export function SourceNextAction({ source, modeId }: { source: PlaySource; modeId: string }) {
  const t = useT();
  return source.kind === 'archive' ? (
    <a className="btn btn--ghost" href="#/archive">
      <CalendarDays size={18} /> {t({ en: 'Back to past days', es: 'Volver al archivo' })}
    </a>
  ) : (
    <a className="btn btn--ghost" href={`#/match/${modeId}`}>
      <Plus size={18} /> {t({ en: 'New match', es: 'Nueva partida' })}
    </a>
  );
}

/** Result content shared by every mode: what it was, the numbers, share, next. */
export function ResultPanel({
  variant,
  source,
  modeId = '',
  visual,
  eyebrow,
  name,
  meta,
  stats,
  shareText,
  onPlayAgain,
  onGoPractice,
  showAuthor = false,
}: ResultProps & { showAuthor?: boolean }) {
  const t = useT();
  const [copied, setCopied] = useState<CopyState>('idle');
  const share = async () => {
    const ok = await copyToClipboard(shareText());
    setCopied(ok ? 'ok' : 'fail');
    window.setTimeout(() => setCopied('idle'), 2200);
  };
  const isDaily = !source && variant === 'daily';

  return (
    <div className="win">
      <div className="win__item">
        <span className="win__icon">{visual}</span>
        <div>
          <p className="win__eyebrow">{eyebrow}</p>
          <p className="win__name">{name}</p>
          {meta && <p className="win__meta">{meta}</p>}
        </div>
      </div>

      <dl className="win__stats">
        {stats.map((s) => (
          <div key={s.label} className={`win__stat ${s.tone ? `win__stat--${s.tone}` : ''}`}>
            <dt>{s.label}</dt>
            <dd>
              <CountUp value={s.value} />
            </dd>
          </div>
        ))}
      </dl>

      {isDaily && (
        <div className="win__next">
          <span>{t({ en: 'Next puzzle in', es: 'Siguiente reto en' })}</span>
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
          <SourceNextAction source={source} modeId={modeId} />
        ) : variant === 'practice' ? (
          <button className="btn btn--ghost" onClick={onPlayAgain}>
            <Shuffle size={18} /> {t({ en: 'Play another round', es: 'Jugar otra ronda' })}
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

export function ResultModal({
  open,
  onClose,
  title,
  lost = false,
  ...rest
}: ResultProps & { open: boolean; onClose: () => void; title: string; lost?: boolean }) {
  return (
    <Modal open={open} onClose={onClose} title={title} className={lost ? 'modal--lost' : 'modal--win'}>
      <ResultPanel {...rest} showAuthor />
    </Modal>
  );
}
