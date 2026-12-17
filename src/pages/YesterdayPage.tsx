import { CalendarClock, Check, ChevronLeft, ChevronRight, History, Play, Rocket } from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Countdown } from '../components/Countdown';
import { ItemIcon, rarityClass } from '../components/ItemIcon';
import { answerFor, ANSWER_MODES, LAUNCH_DAY, pastDays, type AnswerMode } from '../lib/answers';
import { useLang, useT } from '../lib/i18n';
import { loadResults, type DayResult } from '../lib/results';
import { puzzleNumber, utcDayNumber } from '../lib/seed';
import { modeById } from '../modes/registry';
import { formatDay, MODE_NAME, TYPE_NAME } from './explore/labels';
import { Spoiler } from './explore/Spoiler';
import { PageShell } from './PageShell';
import type { PageProps } from './registry';
import './explore/yesterday.css';

/** #/yesterday or #/yesterday/<puzzle number>. */
export default function YesterdayPage({ params }: PageProps) {
  const t = useT();
  const lang = useLang();
  const [today, setToday] = useState(utcDayNumber);
  useEffect(() => {
    const id = window.setInterval(() => setToday(utcDayNumber()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const days = useMemo(() => pastDays(today), [today]);
  const requested = params[0] && /^\d+$/.test(params[0]) ? LAUNCH_DAY + Number(params[0]) - 1 : null;
  const [picked, setPicked] = useState<number | null>(requested);
  const day = picked !== null && days.includes(picked) ? picked : (days[0] ?? null);

  const choose = (d: number) => {
    setPicked(d);
    const next = d === today - 1 ? '#/yesterday' : `#/yesterday/${puzzleNumber(d)}`;
    if (location.hash !== next) history.replaceState(history.state, '', next);
  };

  const shell = (children: ReactNode) => (
    <PageShell
      wide
      eyebrow={t({ en: 'Explore', es: 'Explorar' })}
      title={t({ en: "Yesterday's answers", es: 'Respuestas de ayer' })}
      lead={t({
        en: 'Missed one, or still wondering? Here is what every daily puzzle was. Today’s answers only show up here once the day is over.',
        es: '¿Se te escapó alguno o te quedaste con la duda? Aquí tienes la solución de cada reto diario. Las de hoy solo aparecen cuando termina el día.',
      })}
    >
      {children}
    </PageShell>
  );

  if (day === null) {
    return shell(
      <div className="yday-launch hud-panel">
        <Rocket size={34} className="yday-launch__icon" aria-hidden="true" />
        <h2>{t({ en: 'Rocketdle launched today', es: 'Rocketdle se ha estrenado hoy' })}</h2>
        <p>
          {t({
            en: 'There is no yesterday yet: puzzle #1 is live right now. Come back tomorrow to see its answers.',
            es: 'Todavía no hay un ayer: el reto #1 está en juego ahora mismo. Vuelve mañana para ver sus soluciones.',
          })}
        </p>
        <div className="yday-launch__clock">
          <span>{t({ en: 'First answers in', es: 'Primeras soluciones en' })}</span>
          <Countdown />
        </div>
        <a className="btn btn--primary" href="#/">
          <Play size={18} aria-hidden="true" /> {t({ en: 'Play today’s puzzles', es: 'Juega los retos de hoy' })}
        </a>
      </div>,
    );
  }

  const idx = days.indexOf(day);
  const older = days[idx + 1];
  const newer = days[idx - 1];

  return shell(
    <>
      <div className="yday-picker hud-panel">
        <button
          className="icon-btn"
          disabled={older === undefined}
          onClick={() => older !== undefined && choose(older)}
          aria-label={t({ en: 'Previous day', es: 'Día anterior' })}
        >
          <ChevronLeft size={22} />
        </button>
        <label className="yday-picker__select">
          <span className="yday-picker__num hud-num">#{puzzleNumber(day)}</span>
          <span className="yday-picker__date">
            {day === today - 1 ? t({ en: 'Yesterday', es: 'Ayer' }) : formatDay(day, lang, { weekday: 'long' })}
            <small>{formatDay(day, lang)}</small>
          </span>
          <CalendarClock size={18} aria-hidden="true" />
          <select value={day} onChange={(e) => choose(Number(e.target.value))} aria-label={t({ en: 'Pick a day', es: 'Elige un día' })}>
            {days.map((d) => (
              <option key={d} value={d}>
                #{puzzleNumber(d)} · {formatDay(d, lang)}
              </option>
            ))}
          </select>
        </label>
        <button
          className="icon-btn"
          disabled={newer === undefined}
          onClick={() => newer !== undefined && choose(newer)}
          aria-label={t({ en: 'Next day', es: 'Día siguiente' })}
        >
          <ChevronRight size={22} />
        </button>
      </div>

      <div className="yday-grid" key={day}>
        {ANSWER_MODES.map((m, i) => (
          <AnswerCard key={m} mode={m} day={day} index={i} />
        ))}
      </div>
    </>,
  );
}

function AnswerCard({ mode, day, index }: { mode: AnswerMode; day: number; index: number }) {
  const t = useT();
  const def = modeById(mode);
  const Icon = def?.icon ?? Rocket;
  const result = loadResults(mode)[day];
  const a = answerFor(mode, day);

  let body: ReactNode;
  if (a.mode === 'rarer') {
    body = (
      <ol className="yday-rounds">
        {a.rounds.map(({ pair, rarer }, n) => (
          <li key={n}>
            <span className="yday-rounds__n">{n + 1}</span>
            {pair.map((p, side) => (
              <span key={p.id} className={`yday-rounds__item ${rarityClass(p.rarity)} ${side === rarer ? 'is-rarer' : ''}`}>
                <img src={p.image} alt="" width={40} height={40} loading="lazy" />
                <span>
                  <b>{p.name}</b>
                  <small className="rarity-text">{p.rarity}</small>
                </span>
                {side === rarer && <Check size={16} className="yday-rounds__tick" aria-label={t({ en: 'rarer', es: 'más raro' })} />}
              </span>
            ))}
          </li>
        ))}
      </ol>
    );
  } else {
    const item = a.item;
    const visual =
      a.mode === 'classic' ? <ItemIcon item={a.item} size={168} /> : <img src={a.item.image} alt="" width={160} height={160} />;
    const meta =
      a.mode === 'classic'
        ? [t(TYPE_NAME[a.item.type]), a.item.year ? String(a.item.year) : null].filter(Boolean).join(' · ')
        : a.mode === 'silhouette'
          ? t({ en: `${a.item.hitbox ?? '—'} hitbox`, es: `Hitbox ${a.item.hitbox ?? '—'}` })
          : t({ en: 'Goal explosion', es: 'Explosión de gol' });
    body = (
      <div className={`yday-answer ${rarityClass(item.rarity)}`}>
        <span className="yday-answer__visual">{visual}</span>
        <span className="yday-answer__name">{item.name}</span>
        <span className="yday-answer__meta">
          {meta} · <span className="rarity-text">{item.rarity}</span>
        </span>
      </div>
    );
  }

  return (
    <article className={`yday-card yday-card--${def?.accent ?? 'blue'} ${mode === 'rarer' ? 'yday-card--rounds' : ''}`} style={{ animationDelay: `${index * 70}ms` }}>
      <header className="yday-card__head">
        <Icon size={18} aria-hidden="true" />
        <h2>{t(MODE_NAME[mode]!)}</h2>
        <ResultBadge result={result} mode={mode} />
      </header>
      <Spoiler resetKey={`${mode}-${day}`}>{body}</Spoiler>
      <footer className="yday-card__foot">
        <a href={`#/archive/${mode}/${day}`}>
          <History size={15} aria-hidden="true" />
          {result ? t({ en: 'Open in the archive', es: 'Abrir en el archivo' }) : t({ en: 'Play it in the archive', es: 'Juégalo en el archivo' })}
        </a>
      </footer>
    </article>
  );
}

function ResultBadge({ result, mode }: { result?: DayResult; mode: AnswerMode }) {
  const t = useT();
  if (!result) return <span className="yday-badge">{t({ en: 'Not played', es: 'Sin jugar' })}</span>;
  if (mode === 'rarer')
    return <span className="yday-badge yday-badge--win">{t({ en: `You: ${result.value}/10`, es: `Tú: ${result.value}/10` })}</span>;
  return result.won ? (
    <span className="yday-badge yday-badge--win">
      {t({ en: `Solved in ${result.value}`, es: `Resuelto en ${result.value}` })}
    </span>
  ) : (
    <span className="yday-badge yday-badge--loss">{t({ en: 'Missed', es: 'Fallado' })}</span>
  );
}
