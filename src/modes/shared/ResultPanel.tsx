import { useState, type ReactNode } from 'react';
import { Check, Share2, Shuffle } from 'lucide-react';
import { AuthorCard } from '../../components/AuthorCard';
import { Countdown } from '../../components/Countdown';
import { CountUp } from '../../components/CountUp';
import { Modal } from '../../components/Modal';
import { copyToClipboard } from '../classic/share';
import type { Variant } from './useDailyGuess';

export interface ResultProps {
  variant: Variant;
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
const SHARE_LABEL: Record<CopyState, string> = { idle: 'Share result', ok: 'Copied to clipboard', fail: 'Copy failed, try again' };

/** Result content shared by every mode: what it was, the numbers, share, next. */
export function ResultPanel({
  variant,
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
  const [copied, setCopied] = useState<CopyState>('idle');
  const share = async () => {
    const ok = await copyToClipboard(shareText());
    setCopied(ok ? 'ok' : 'fail');
    window.setTimeout(() => setCopied('idle'), 2200);
  };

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

      {variant === 'daily' && (
        <div className="win__next">
          <span>Next puzzle in</span>
          <Countdown />
        </div>
      )}

      <div className="win__actions">
        <button className={`btn btn--primary ${copied === 'ok' ? 'is-done' : ''}`} onClick={share}>
          <span className="btn__swap" key={copied}>
            {copied === 'ok' ? <Check size={18} /> : <Share2 size={18} />}
            {SHARE_LABEL[copied]}
          </span>
        </button>
        {variant === 'practice' ? (
          <button className="btn btn--ghost" onClick={onPlayAgain}>
            <Shuffle size={18} /> Play another round
          </button>
        ) : (
          <button className="btn btn--ghost" onClick={onGoPractice}>
            <Shuffle size={18} /> Keep playing in practice
          </button>
        )}
      </div>

      {showAuthor && <AuthorCard compact />}
      <p className="sr-only" aria-live="polite">
        {copied === 'ok' ? 'Result copied to clipboard' : ''}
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
