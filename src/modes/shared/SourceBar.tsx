import { useState } from 'react';
import { CalendarDays, Check, History, Link2, Plus, Swords } from 'lucide-react';
import { matchUrl } from '../../lib/match';
import { useLang, useT } from '../../lib/i18n';
import { puzzleNumber } from '../../lib/seed';
import { copyToClipboard } from '../classic/share';
import { formatDay, type PlaySource } from './source';
import './source.css';

/**
 * Scoreboard for archive days and private matches: same HUD as the daily one, but the clock
 * shows which puzzle this is instead of the countdown, and orange shows the turns left.
 */
export function SourceScoreboard({
  source,
  score,
  scoreLabel,
  right,
  rightLabel,
}: {
  source: PlaySource;
  score: number;
  scoreLabel: string;
  right: number;
  rightLabel: string;
}) {
  const t = useT();
  const lang = useLang();
  const title =
    source.kind === 'archive'
      ? t({ en: `Archive · #${puzzleNumber(source.day)}`, es: `Archivo · #${puzzleNumber(source.day)}` })
      : t({ en: 'Private match', es: 'Partida privada' });
  const sub = source.kind === 'archive' ? formatDay(source.day, lang, { weekday: undefined }) : source.code;
  return (
    <div className={`scoreboard scoreboard--${source.kind}`} role="group" aria-label={t({ en: 'Scoreboard', es: 'Marcador' })}>
      <div className="scoreboard__team scoreboard__team--blue">
        <span className="scoreboard__num" key={`g${score}`}>
          {score}
        </span>
        <span className="scoreboard__label">{scoreLabel}</span>
      </div>
      <div className="scoreboard__clock">
        <span className="scoreboard__title">{title}</span>
        <span className={`countdown source-clock ${source.kind === 'match' ? 'source-clock--code' : ''}`}>{sub}</span>
      </div>
      <div className="scoreboard__team scoreboard__team--orange">
        <span className="scoreboard__num" key={`s${right}`}>
          {right}
        </span>
        <span className="scoreboard__label">{rightLabel}</span>
      </div>
    </div>
  );
}

/** Replaces the Daily / Practice switch: where this puzzle comes from and the ways out. */
export function SourceBar({ source, modeId }: { source: PlaySource; modeId: string }) {
  const t = useT();
  const [copied, setCopied] = useState(false);

  if (source.kind === 'archive') {
    return (
      <nav className="source-bar" aria-label={t({ en: 'Archive', es: 'Archivo' })}>
        <span className="source-bar__tag">
          <History size={15} aria-hidden="true" />
          {t({ en: 'Replay · no streak at stake', es: 'Repetición · sin racha en juego' })}
        </span>
        <a className="btn btn--ghost btn--sm" href="#/archive">
          <CalendarDays size={16} /> {t({ en: 'All past days', es: 'Todos los días' })}
        </a>
        <a className="btn btn--ghost btn--sm" href={`#/${modeId}`}>
          {t({ en: 'Today’s puzzle', es: 'Reto de hoy' })}
        </a>
      </nav>
    );
  }

  const copy = async () => {
    const ok = await copyToClipboard(matchUrl(modeId, source.code));
    if (!ok) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <nav className="source-bar" aria-label={t({ en: 'Private match', es: 'Partida privada' })}>
      <span className="source-bar__tag source-bar__tag--orange">
        <Swords size={15} aria-hidden="true" />
        {t({ en: 'Same secret for everyone with the link', es: 'El mismo secreto para todos los que tengan el enlace' })}
      </span>
      <button className={`btn btn--ghost btn--sm ${copied ? 'is-done' : ''}`} onClick={copy}>
        <span className="btn__swap" key={String(copied)}>
          {copied ? <Check size={16} /> : <Link2 size={16} />}
          {copied ? t({ en: 'Link copied', es: 'Enlace copiado' }) : t({ en: 'Copy invite link', es: 'Copiar enlace' })}
        </span>
      </button>
      <a className="btn btn--ghost btn--sm" href={`#/match/${modeId}`}>
        <Plus size={16} /> {t({ en: 'New match', es: 'Nueva partida' })}
      </a>
      <p className="sr-only" aria-live="polite">
        {copied ? t({ en: 'Invite link copied', es: 'Enlace de invitación copiado' }) : ''}
      </p>
    </nav>
  );
}
