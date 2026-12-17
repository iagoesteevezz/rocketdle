import { CalendarDays, Check, Flame, Play, Trophy, X } from 'lucide-react';
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Countdown } from '../components/Countdown';
import { LAUNCH_DAY } from '../lib/answers';
import { useLang, useT } from '../lib/i18n';
import { loadResults, type ResultsLog } from '../lib/results';
import { puzzleNumber, utcDayNumber } from '../lib/seed';
import { calendarWeeks, dayCells, streakRuns, type DayCell } from '../lib/streaks';
import { MODES } from '../modes/registry';
import { formatDay, MODE_NAME } from './explore/labels';
import { PageShell } from './PageShell';
import type { PageProps } from './registry';
import './explore/streak.css';

const LIVE = MODES.filter((m) => m.status === 'live').map((m) => m.id);
/** The calendar always shows at least this many weeks, so the first days don't sit in a lonely corner. */
const MIN_WEEKS = 26;

type Filter = 'all' | string;

export default function StreakPage(_props: PageProps) {
  const t = useT();
  const lang = useLang();
  const [today, setToday] = useState(utcDayNumber);
  useEffect(() => {
    const id = window.setInterval(() => setToday(utcDayNumber()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  const [filter, setFilter] = useState<Filter>('all');

  const logs = useMemo(() => Object.fromEntries(LIVE.map((m) => [m, loadResults(m)])) as Record<string, ResultsLog>, [today]);
  const cells = useMemo(() => dayCells(logs, LAUNCH_DAY, today), [logs, today]);
  const byDay = useMemo(() => new Map(cells.map((c) => [c.day, c])), [cells]);
  const cellAt = (d: number) => byDay.get(d);

  const isActive = (d: number) => {
    const c = cellAt(d);
    if (!c) return false;
    return filter === 'all' ? c.done.length > 0 : c.solved.includes(filter);
  };
  const streak = streakRuns(isActive, LAUNCH_DAY, today);
  const fullSet = streakRuns((d) => (cellAt(d)?.done.length ?? 0) >= LIVE.length, LAUNCH_DAY, today);
  const todayCell = cellAt(today)!;
  const doneToday = todayCell.done.length;
  const activeDays = cells.filter((c) => isActive(c.day)).length;
  const sinceLaunch = today - LAUNCH_DAY + 1;

  const end = Math.max(today, LAUNCH_DAY + MIN_WEEKS * 7 - 1);
  const weeks = calendarWeeks(LAUNCH_DAY, end);

  const level = (c: DayCell | undefined): string => {
    if (!c) return 'future';
    if (filter === 'all') {
      if (c.done.length === 0) return c.late.length ? 'late' : 'none';
      return `l${Math.min(4, c.done.length)}`;
    }
    if (c.solved.includes(filter)) return 'l4';
    if (c.done.includes(filter)) return 'miss';
    if (c.late.includes(filter)) return 'late';
    return 'none';
  };

  const describe = (d: number): string => {
    const c = cellAt(d);
    const date = formatDay(d, lang);
    if (!c) return t({ en: `${date}: still to come`, es: `${date}: todavía por llegar` });
    const head = `#${puzzleNumber(d)} · ${date}`;
    if (filter === 'all') {
      const names = c.done.map((m) => t(MODE_NAME[m]!)).join(', ');
      if (!c.done.length)
        return c.late.length
          ? t({ en: `${head}: caught up later from the archive`, es: `${head}: recuperado después desde el archivo` })
          : t({ en: `${head}: no dailies`, es: `${head}: ningún diario` });
      return t({
        en: `${head}: ${c.done.length}/${LIVE.length} dailies (${names})`,
        es: `${head}: ${c.done.length}/${LIVE.length} diarios (${names})`,
      });
    }
    const lv = level(c);
    const what =
      lv === 'l4'
        ? t({ en: 'solved', es: 'resuelto' })
        : lv === 'miss'
          ? t({ en: 'missed', es: 'fallado' })
          : lv === 'late'
            ? t({ en: 'played later from the archive', es: 'jugado después desde el archivo' })
            : t({ en: 'not played', es: 'sin jugar' });
    return `${head}: ${what}`;
  };

  // Month labels: shown above the first week that contains the 1st of a month (or the launch week).
  const monthLabel = (week: (number | null)[], i: number) => {
    const firstOfMonth = week.find((d) => d !== null && new Date(d * 86_400_000).getUTCDate() === 1);
    const d = i === 0 ? week.find((x) => x !== null) : firstOfMonth;
    return d == null ? '' : formatDay(d, lang, { month: 'short' });
  };

  const weekdayLabels = [0, 2, 4].map((i) => formatDay(LAUNCH_DAY - 3 + i, lang, { weekday: 'short' })); // Mon, Wed, Fri
  const gauge = doneToday / LIVE.length;

  return (
    <PageShell
      wide
      eyebrow={t({ en: 'Explore', es: 'Explorar' })}
      title={t({ en: 'My streak', es: 'Mi racha' })}
      lead={t({
        en: 'Every day since launch, coloured by how many of the four dailies you finished. Keep the boost topped up.',
        es: 'Cada día desde el lanzamiento, coloreado según cuántos de los cuatro diarios terminaste. Que no se te acabe el boost.',
      })}
    >
      <section className="sk-top">
        <div className={`sk-gauge ${streak.current > 0 ? 'is-lit' : ''}`}>
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle className="sk-gauge__track" cx="60" cy="60" r="50" pathLength="100" />
            <circle className="sk-gauge__fill" cx="60" cy="60" r="50" pathLength="100" style={{ strokeDasharray: `${gauge * 75} 100` }} />
          </svg>
          <div className="sk-gauge__center">
            <Flame size={22} className="sk-gauge__flame" aria-hidden="true" />
            <span className="hud-num">{streak.current}</span>
            <small>
              {filter === 'all'
                ? t({ en: 'day streak', es: streak.current === 1 ? 'día de racha' : 'días de racha' })
                : t({ en: 'days solved in a row', es: 'días resueltos seguidos' })}
            </small>
          </div>
          <span className="sk-gauge__today">
            {t({ en: `Today ${doneToday}/${LIVE.length}`, es: `Hoy ${doneToday}/${LIVE.length}` })}
          </span>
        </div>

        <div className="sk-facts">
          <div className="sk-fact">
            <Trophy size={18} aria-hidden="true" />
            <span className="hud-num">{streak.best}</span>
            <small>{t({ en: 'Best streak', es: 'Mejor racha' })}</small>
          </div>
          <div className="sk-fact sk-fact--orange">
            <Flame size={18} aria-hidden="true" />
            <span className="hud-num">{fullSet.current}</span>
            <small>{t({ en: 'All-four streak', es: 'Racha de los cuatro' })}</small>
          </div>
          <div className="sk-fact">
            <CalendarDays size={18} aria-hidden="true" />
            <span className="hud-num">
              {activeDays}
              <em>/{sinceLaunch}</em>
            </span>
            <small>{t({ en: 'Days played', es: 'Días jugados' })}</small>
          </div>
          <div className="sk-fact sk-fact--clock">
            <small>{t({ en: 'Next puzzles in', es: 'Nuevos retos en' })}</small>
            <Countdown />
          </div>
        </div>
      </section>

      <section className={`sk-today ${doneToday === LIVE.length ? 'is-full' : ''}`}>
        <p className="sk-today__title">
          {doneToday === LIVE.length
            ? t({ en: 'All four done today. Full boost!', es: 'Los cuatro hechos hoy. ¡Boost a tope!' })
            : doneToday === 0
              ? t({ en: 'Nothing played today yet', es: 'Hoy todavía no has jugado' })
              : t({
                  en: `${LIVE.length - doneToday} to go today`,
                  es: LIVE.length - doneToday === 1 ? 'Te queda 1 hoy' : `Te quedan ${LIVE.length - doneToday} hoy`,
                })}
        </p>
        <ul className="sk-today__list">
          {LIVE.map((m) => {
            const done = todayCell.done.includes(m);
            const solved = todayCell.solved.includes(m);
            return (
              <li key={m}>
                <a href={`#/${m}`} className={`sk-today__mode ${done ? (solved ? 'is-solved' : 'is-missed') : ''}`}>
                  <span className="sk-today__dot" aria-hidden="true">
                    {done ? solved ? <Check size={14} /> : <X size={14} /> : <Play size={12} />}
                  </span>
                  {t(MODE_NAME[m]!)}
                  <span className="sr-only">
                    {done
                      ? solved
                        ? t({ en: '(solved)', es: '(resuelto)' })
                        : t({ en: '(missed)', es: '(fallado)' })
                      : t({ en: '(to play)', es: '(por jugar)' })}
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="sk-filter" role="radiogroup" aria-label={t({ en: 'Show', es: 'Mostrar' })}>
        {(['all', ...LIVE] as Filter[]).map((f) => (
          <button key={f} role="radio" aria-checked={filter === f} className={filter === f ? 'is-on' : ''} onClick={() => setFilter(f)}>
            {f === 'all' ? t({ en: 'All modes', es: 'Todos' }) : t(MODE_NAME[f]!)}
          </button>
        ))}
      </div>

      <div className="sk-cal hud-panel">
        <div className="sk-cal__scroll">
          <div className="sk-cal__grid" style={{ '--weeks': weeks.length } as CSSProperties}>
            <span className="sk-cal__corner" />
            {weeks.map((w, i) => (
              <span key={`m${i}`} className="sk-cal__month">
                {monthLabel(w, i)}
              </span>
            ))}
            {Array.from({ length: 7 }, (_, row) => (
              <Row key={row} row={row} weeks={weeks} today={today} level={level} cellAt={cellAt} describe={describe} label={row % 2 === 0 ? weekdayLabels[row / 2] : ''} />
            ))}
          </div>
        </div>
        <div className="sk-legend">
          {filter === 'all' ? (
            <>
              <span>{t({ en: 'Dailies done', es: 'Diarios hechos' })}</span>
              {['none', 'l1', 'l2', 'l3', 'l4'].map((l, i) => (
                <span key={l} className="sk-legend__item">
                  <i className={`sk-cell sk-cell--${l}`} />
                  {i}
                </span>
              ))}
            </>
          ) : (
            <>
              <span className="sk-legend__item">
                <i className="sk-cell sk-cell--l4" />
                {t({ en: 'Solved', es: 'Resuelto' })}
              </span>
              <span className="sk-legend__item">
                <i className="sk-cell sk-cell--miss" />
                {t({ en: 'Missed', es: 'Fallado' })}
              </span>
            </>
          )}
          <span className="sk-legend__item">
            <i className="sk-cell sk-cell--late" />
            {t({ en: 'From the archive', es: 'Desde el archivo' })}
          </span>
        </div>
      </div>
      <p className="sk-foot muted">
        {t({
          en: 'Only puzzles played on their own day count towards a streak. Days caught up from the archive are marked, but don’t extend it.',
          es: 'Solo cuentan para la racha los retos jugados en su día. Los recuperados desde el archivo se marcan, pero no la alargan.',
        })}
      </p>
    </PageShell>
  );
}

function Row({
  row,
  weeks,
  today,
  level,
  cellAt,
  describe,
  label,
}: {
  row: number;
  weeks: (number | null)[][];
  today: number;
  level: (c: DayCell | undefined) => string;
  cellAt: (d: number) => DayCell | undefined;
  describe: (d: number) => string;
  label?: string;
}) {
  return (
    <>
      <span className="sk-cal__wd">{label}</span>
      {weeks.map((w, i) => {
        const d = w[row];
        if (d === null || d === undefined) return <span key={i} className="sk-cell sk-cell--pad" />;
        const lv = level(cellAt(d));
        const text = describe(d);
        return (
          <span
            key={i}
            className={`sk-cell sk-cell--${lv} ${d === today ? 'is-today' : ''}`}
            title={text}
            aria-label={text}
            role="img"
            style={{ '--i': i } as CSSProperties}
          />
        );
      })}
    </>
  );
}
