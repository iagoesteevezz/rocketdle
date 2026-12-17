import { useState } from 'react';
import { Check, Shuffle, Share2 } from 'lucide-react';
import { Modal } from '../../components/Modal';
import { Countdown } from '../../components/Countdown';
import { CountUp } from '../../components/CountUp';
import { AuthorCard } from '../../components/AuthorCard';
import { ItemIcon, rarityClass } from '../../components/ItemIcon';
import type { RLItem } from '../../data/items';
import { liveStreak, type Stats } from '../../lib/storage';
import { buildShareText, copyToClipboard } from './share';
import type { Guess, Variant } from './useClassicGame';

interface Props {
  open: boolean;
  onClose: () => void;
  variant: Variant;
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
const SHARE_LABEL: Record<CopyState, string> = { idle: 'Share result', ok: 'Copied to clipboard', fail: 'Copy failed, try again' };

export function WinSummary({
  variant,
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
  const [copied, setCopied] = useState<CopyState>('idle');
  const n = guesses.length;
  const streak = variant === 'daily' ? liveStreak(stats, day) : stats.currentStreak;

  const share = async () => {
    const text = buildShareText({
      puzzle: variant === 'daily' ? puzzle : null,
      results: guesses.map((g) => g.result),
      lost,
      url: window.location.href.split('#')[0]!, // keeps the /rocketdle/ base path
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
          <p className="win__eyebrow">{lost ? 'Out of guesses. The answer was' : 'The item was'}</p>
          <p className="win__name">{secret.name}</p>
          <p className="win__meta">
            {secret.type}, <span className={`rarity-text ${rarityClass(secret.rarity)}`}>{secret.rarity}</span>
            {secret.year ? `, ${secret.year}` : ''}
            {secret.series ? ` · ${secret.series}` : secret.origin ? ` · ${secret.origin}` : ''}
          </p>
        </div>
      </div>

      <dl className="win__stats">
        <div className="win__stat win__stat--blue">
          <dt>Guesses</dt>
          <dd>
            <CountUp value={n} />
          </dd>
        </div>
        <div className="win__stat win__stat--orange">
          <dt>Streak</dt>
          <dd>
            <CountUp value={streak} />
          </dd>
        </div>
        <div className="win__stat">
          <dt>Best streak</dt>
          <dd>
            <CountUp value={stats.maxStreak} />
          </dd>
        </div>
      </dl>

      {variant === 'daily' && (
        <div className="win__next">
          <span>Next Rocketdle in</span>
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
            <Shuffle size={18} /> Play another item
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

export function WinModal({ open, onClose, ...rest }: Props) {
  return (
    <Modal open={open} onClose={onClose} title={rest.lost ? 'Saved by the keeper' : rest.guesses.length === 1 ? 'First-touch goal!' : 'Goal!'} className={rest.lost ? 'modal--lost' : 'modal--win'}>
      <WinSummary {...rest} showAuthor />
    </Modal>
  );
}
