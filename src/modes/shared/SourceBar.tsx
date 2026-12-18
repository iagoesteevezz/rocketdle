import { CalendarDays, History } from 'lucide-react';
import { useLang, useT } from '../../lib/i18n';
import { puzzleNumber } from '../../lib/seed';
import { formatDay, type PlaySource } from './source';
import { url } from '../../lib/urls';
import './source.css';

/**
 * Scoreboard for archive days: same HUD as the daily one, but the clock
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
  const title = t({ en: `Archive · #${puzzleNumber(source.day)}`, es: `Archivo · #${puzzleNumber(source.day)}` });
  const sub = formatDay(source.day, lang, { weekday: undefined });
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
        <span className={`countdown source-clock`}>{sub}</span>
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
export function SourceBar({ modeId }: { source: PlaySource; modeId: string }) {
  const t = useT();
  return (
    <nav className="source-bar" aria-label={t({ en: 'Archive', es: 'Archivo' })}>
      <span className="source-bar__tag">
        <History size={15} aria-hidden="true" />
        {t({ en: 'Replay · no streak at stake', es: 'Repetición · sin racha en juego' })}
      </span>
      <a className="btn btn--ghost btn--sm" href={url('/archive')}>
        <CalendarDays size={16} /> {t({ en: 'All past days', es: 'Todos los días' })}
      </a>
      <a className="btn btn--ghost btn--sm" href={url(`/${modeId}`)}>
        {t({ en: 'Today’s puzzle', es: 'Reto de hoy' })}
      </a>
    </nav>
  );
}
