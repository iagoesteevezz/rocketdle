import { useEffect, useMemo, useState } from 'react';
import { CalendarClock, ChevronDown, History, Play } from 'lucide-react';
import { useLang, useT } from '../lib/i18n';
import { loadResults, type DayResult } from '../lib/results';
import { puzzleNumber, utcDayNumber } from '../lib/seed';
import { readJSON } from '../lib/storage';
import { useSettings } from '../lib/settings';
import { backfillTodayResults } from '../modes/backfill';
import { GAMES } from '../modes/games';
import { MODES, type ModeDef } from '../modes/registry';
import { MAX_GUESSES } from '../modes/shared/rules';
import { archiveKey, formatDay, LAUNCH_DAY } from '../modes/shared/source';
import { ExploreTabs } from './explore/ExploreTabs';
import { PageShell } from './PageShell';
import type { PageProps } from './registry';
import { url } from '../lib/urls';
import './archive.css';

const PAGE_SIZE = 14;

export default function ArchivePage({ params }: PageProps) {
  const [modeId, dayRaw] = params;
  if (modeId && dayRaw !== undefined) return <ArchiveGame modeId={modeId} dayRaw={dayRaw} />;
  return <ArchiveList />;
}

/** #/archive/<mode>/<day>: that day's exact puzzle, replayed with no streak at stake. */
function ArchiveGame({ modeId, dayRaw }: { modeId: string; dayRaw: string }) {
  const t = useT();
  const { navigate } = useSettings();
  const today = utcDayNumber();
  const day = /^\d{5,6}$/.test(dayRaw) ? Number(dayRaw) : Number.NaN;
  const Game = GAMES[modeId];
  const isToday = day === today;

  // Today isn't an archive day: send it to the real daily (keeps stats and streak working).
  useEffect(() => {
    if (Game && isToday) navigate(`/${modeId}`);
  }, [Game, isToday, modeId, navigate]);

  if (Game && isToday) return null;
  if (!Game || !Number.isInteger(day) || day < LAUNCH_DAY || day > today) {
    const future = Number.isInteger(day) && day > today;
    return (
      <PageShell
        eyebrow={t({ en: 'Past days', es: 'Días anteriores' })}
        title={future ? t({ en: 'Not played yet', es: 'Aún no se ha jugado' }) : t({ en: 'No puzzle here', es: 'Aquí no hay reto' })}
        lead={
          future
            ? t({ en: 'That day hasn’t happened yet. Puzzles unlock at 00:00 UTC, one day at a time.', es: 'Ese día aún no ha llegado. Los retos se desbloquean a las 00:00 UTC, de día en día.' })
            : t({ en: 'This link doesn’t point to a Rocketdle day. Pick one from the list instead.', es: 'Este enlace no lleva a ningún día de Rocketdle. Elige uno de la lista.' })
        }
      >
        <a className="btn btn--primary" href={url('/archive')}>
          <History size={18} /> {t({ en: 'See all past days', es: 'Ver todos los días' })}
        </a>
      </PageShell>
    );
  }
  return <Game key={`${modeId}-${day}`} variant="daily" navigate={navigate} source={{ kind: 'archive', day }} />;
}

type CellState =
  | { kind: 'done'; result: DayResult }
  | { kind: 'playing'; turns: number }
  | { kind: 'new' };

function cellState(mode: ModeDef, day: number, today: number, log: Record<string, DayResult>): CellState {
  const result = log[day];
  if (result) return { kind: 'done', result };
  const save =
    day === today
      ? readJSON<{ day: number; guesses?: number[]; answers?: boolean[] }>(`${mode.id}:daily`, { day: -1 })
      : { day, ...readJSON<{ guesses?: number[]; answers?: boolean[] }>(archiveKey(mode.id, day), {}) };
  const turns = save.day === day ? (save.guesses ?? save.answers ?? []).length : 0;
  return turns > 0 ? { kind: 'playing', turns } : { kind: 'new' };
}

/** #/archive: every day since launch, newest first, with how each mode went. */
function ArchiveList() {
  const t = useT();
  const lang = useLang();
  const today = utcDayNumber();
  const [shown, setShown] = useState(PAGE_SIZE);
  const modes = useMemo(() => MODES.filter((m) => m.status === 'live' && GAMES[m.id]), []);

  const logs = useMemo(() => {
    backfillTodayResults(today);
    return Object.fromEntries(modes.map((m) => [m.id, loadResults(m.id)]));
  }, [modes, today]);

  const pastDays = Math.max(0, today - LAUNCH_DAY);
  const days = Array.from({ length: Math.min(shown, pastDays) }, (_, i) => today - 1 - i);
  const finished = useMemo(() => {
    let n = 0;
    for (let d = LAUNCH_DAY; d < today; d++) if (modes.some((m) => logs[m.id]?.[d])) n++;
    return n;
  }, [logs, modes, today]);

  return (
    <PageShell
      wide
      eyebrow={t({ en: 'Play', es: 'Jugar' })}
      title={t({ en: 'Past days', es: 'Días anteriores' })}
      lead={t({
        en: 'Every Rocketdle since launch, with the exact puzzle that day had. Replay the ones you missed: archive games never touch your stats or streak.',
        es: 'Todos los Rocketdle desde el lanzamiento, con el reto exacto de cada día. Repite los que te perdiste: las partidas del archivo nunca tocan tus estadísticas ni tu racha.',
      })}
    >
      <ExploreTabs current="archive" />
      {pastDays > 0 && (
        <dl className="arc-summary">
          <div>
            <dt>{t({ en: 'Past days', es: 'Días pasados' })}</dt>
            <dd>{pastDays}</dd>
          </div>
          <div className="arc-summary--blue">
            <dt>{t({ en: 'You played', es: 'Jugados' })}</dt>
            <dd>{finished}</dd>
          </div>
          <div className="arc-summary--orange">
            <dt>{t({ en: 'Left to replay', es: 'Por jugar' })}</dt>
            <dd>{pastDays - finished}</dd>
          </div>
        </dl>
      )}

      <ol className="arc-list" aria-label={t({ en: 'Days, newest first', es: 'Días, del más reciente al más antiguo' })}>
        <DayRow day={today} today={today} modes={modes} logs={logs} lang={lang} />
        {days.map((d) => (
          <DayRow key={d} day={d} today={today} modes={modes} logs={logs} lang={lang} />
        ))}
      </ol>

      {pastDays === 0 && (
        <div className="arc-empty">
          <CalendarClock size={28} aria-hidden="true" />
          <div>
            <h2>{t({ en: 'Puzzle #1 is today', es: 'El reto #1 es hoy' })}</h2>
            <p>
              {t({
                en: 'Rocketdle launched today, so there’s nothing to replay yet. From tomorrow, every day lands here the moment it ends, with its exact puzzle, so you can catch up on any you missed.',
                es: 'Rocketdle se lanzó hoy, así que aún no hay nada que repetir. A partir de mañana, cada día aparecerá aquí en cuanto termine, con su reto exacto, para que te pongas al día con los que te pierdas.',
              })}
            </p>
          </div>
        </div>
      )}

      {shown < pastDays && (
        <div className="arc-more">
          <button className="btn btn--ghost" onClick={() => setShown((n) => n + PAGE_SIZE * 2)}>
            <ChevronDown size={18} /> {t({ en: 'Show older days', es: 'Ver días anteriores' })}
          </button>
        </div>
      )}
    </PageShell>
  );
}

function DayRow({
  day,
  today,
  modes,
  logs,
  lang,
}: {
  day: number;
  today: number;
  modes: ModeDef[];
  logs: Record<string, Record<string, DayResult>>;
  lang: 'en' | 'es';
}) {
  const t = useT();
  const isToday = day === today;
  return (
    <li className={`arc-day ${isToday ? 'is-today' : ''}`}>
      <div className="arc-day__head">
        <span className="arc-day__num">#{puzzleNumber(day)}</span>
        <span className="arc-day__date">
          {isToday && <span className="arc-day__live">{t({ en: 'Today', es: 'Hoy' })}</span>}
          {formatDay(day, lang)}
        </span>
      </div>
      <ul className="arc-day__modes">
        {modes.map((m) => (
          <ModeCell key={m.id} mode={m} day={day} today={today} log={logs[m.id] ?? {}} />
        ))}
      </ul>
    </li>
  );
}

function ModeCell({ mode, day, today, log }: { mode: ModeDef; day: number; today: number; log: Record<string, DayResult> }) {
  const t = useT();
  const state = cellState(mode, day, today, log);
  const href = day === today ? url(`/${mode.id}`) : url(`/archive/${mode.id}/${day}`);
  const Icon = mode.icon;
  const title = t(mode.name);

  let status: string;
  let tone: string;
  if (state.kind === 'done') {
    const { won, value } = state.result;
    if (mode.resultLabel === 'score') {
      status = `${value}/10`;
      tone = 'score';
    } else if (won) {
      status = t({ en: `Solved in ${value}`, es: `En ${value}` });
      tone = 'won';
    } else {
      status = t({ en: 'Missed', es: 'Fallado' });
      tone = 'lost';
    }
  } else if (state.kind === 'playing') {
    status =
      mode.resultLabel === 'score'
        ? t({ en: `Round ${state.turns + 1}`, es: `Ronda ${state.turns + 1}` })
        : t({ en: `${state.turns}/${MAX_GUESSES} so far`, es: `${state.turns}/${MAX_GUESSES} por ahora` });
    tone = 'playing';
  } else {
    status = day === today ? t({ en: 'Play', es: 'Jugar' }) : t({ en: 'Not played', es: 'Sin jugar' });
    tone = 'new';
  }

  return (
    <li>
      <a className={`arc-cell arc-cell--${tone}`} href={href} aria-label={`${title}: ${status}`}>
        <Icon size={17} aria-hidden="true" />
        <span className="arc-cell__mode">{title}</span>
        <span className="arc-cell__status">
          {state.kind === 'new' && <Play size={12} fill="currentColor" aria-hidden="true" />}
          {status}
        </span>
      </a>
    </li>
  );
}
