import { useState } from 'react';
import { Check, Flame, Lock, Play, Shuffle, Users } from 'lucide-react';
import { MODES, type ModeDef } from '../modes/registry';
import { MAX_GUESSES } from '../modes/shared/rules';
import { readJSON, loadStats, liveStreak } from '../lib/storage';
import { puzzleNumber, utcDayNumber } from '../lib/seed';
import { useLang, useT, type Text } from '../lib/i18n';
import { AuthorCard } from './AuthorCard';
import { Countdown } from './Countdown';
import { DemoCard } from './DemoCard';
import { backfillTodayResults } from '../modes/backfill';
import { solvedTotal } from '../lib/solved';
import './home.css';

/** The load sequence plays once per visit, not every time you come back to the home screen. */
let heroPlayed = false;

type DailyStatus = 'solved' | 'lost' | 'playing' | 'new';

/** Reads any mode's daily save: guess modes store `guesses`, Higher or Lower stores `answers`. */
function dailyState(mode: ModeDef, today: number) {
  const save = readJSON<{ day: number; guesses?: number[]; answers?: boolean[] }>(`${mode.id}:daily`, { day: -1 });
  const stats = loadStats(mode.id);
  const progress = save.day === today ? (save.guesses ?? save.answers ?? []).length : 0;
  let status: DailyStatus = 'new';
  if (stats.lastWonDay === today) status = 'solved';
  else if (mode.resultLabel === 'guesses' && progress >= MAX_GUESSES) status = 'lost';
  else if (progress > 0) status = 'playing';
  return { status, progress, streak: liveStreak(stats, today) };
}

const STATUS: Record<DailyStatus, Text> = {
  solved: { en: 'Solved', es: 'Resuelto' },
  lost: { en: 'Missed', es: 'Fallado' },
  playing: { en: 'In progress', es: 'A medias' },
  new: { en: 'To play', es: 'Por jugar' },
};

const art = (path: string) => `${import.meta.env.BASE_URL}${path}`;

/** Decorative picture of each mode: fixed real item renders, never tied to today's answers. */
const ART: Record<string, { src: string; className?: string }[]> = {
  classic: [{ src: art('modes/silhouette/4284.webp') }],
  silhouette: [{ src: art('modes/silhouette/403-m.webp'), className: 'tile__art--shadow' }],
  explosion: [{ src: art('modes/explosion/2044.webp'), className: 'tile__art--full' }],
  rarer: [
    { src: art('modes/silhouette/23.webp'), className: 'tile__art--a' },
    { src: art('items/32.webp'), className: 'tile__art--b' },
  ],
};

export function Home({ navigate }: { navigate: (path: string) => void }) {
  const t = useT();
  const lang = useLang();
  const [animate] = useState(() => {
    const first = !heroPlayed;
    heroPlayed = true;
    return first;
  });
  const today = utcDayNumber();
  const live = MODES.filter((m) => m.status === 'live');
  const soon = MODES.filter((m) => m.status === 'soon');
  const [total] = useState(() => {
    backfillTodayResults();
    return solvedTotal();
  });
  const classic = dailyState(MODES[0]!, today);
  const solvedCount = live.filter((m) => dailyState(m, today).status === 'solved').length;

  return (
    <section className="home">
      <div className={`hero ${animate ? 'is-intro' : ''}`}>
        <div className="hero__copy">
          {/* Spanish lines run longer: a slightly smaller size keeps them to three lines. */}
          <h1 className="hero__title" style={lang === 'es' ? { fontSize: 'clamp(2.1rem, 5vw, 3.8rem)' } : undefined}>
            <span className="line">
              <span>{t({ en: 'Guess the', es: 'Adivina el objeto' })}</span>
            </span>
            <span className="line">
              <span>{t({ en: 'Rocket League', es: 'de Rocket League' })}</span>
            </span>
            <span className="line">
              <span>{t({ en: 'item of the day', es: 'del día' })}</span>
            </span>
          </h1>
          <p className="hero__lead">
            {t({
              en: `${live.length} daily games built from real Rocket League items: attributes, car silhouettes, goal explosions and rarity face-offs. Same puzzles for everyone, new ones at midnight UTC.`,
              es: `${live.length} juegos diarios hechos con objetos reales de Rocket League: atributos, siluetas de coches, explosiones de gol y duelos de rareza. Los mismos retos para todos, nuevos cada medianoche UTC.`,
            })}
          </p>
          <div className="hero__actions">
            <button className="btn btn--primary btn--lg" onClick={() => navigate('/classic')}>
              <Play size={18} fill="currentColor" />{' '}
              {classic.status === 'solved' || classic.status === 'lost'
                ? t({ en: 'See today’s Classic', es: 'Ver el Clásico de hoy' })
                : classic.status === 'playing'
                  ? t({ en: 'Continue Classic', es: 'Seguir con el Clásico' })
                  : t({ en: 'Play today’s Classic', es: 'Jugar el Clásico de hoy' })}
            </button>
            <button className="btn btn--ghost btn--lg" onClick={() => navigate('/classic/practice')}>
              <Shuffle size={18} /> {t({ en: 'Practice', es: 'Práctica' })}
            </button>
          </div>
          <dl className="hero__facts">
            <div>
              <dt>{t({ en: 'Puzzle', es: 'Reto' })}</dt>
              <dd>#{puzzleNumber(today)}</dd>
            </div>
            <div>
              <dt>{t({ en: 'Done today', es: 'Hechos hoy' })}</dt>
              <dd>
                {solvedCount}/{live.length}
              </dd>
            </div>
            <div>
              <dt>{t({ en: 'Next in', es: 'Siguiente en' })}</dt>
              <dd>
                <Countdown />
              </dd>
            </div>
          </dl>
        </div>
        <DemoCard />
      </div>

      <p className="solved">
        <Users size={20} aria-hidden="true" />
        <span>
          <b>{total.toLocaleString(lang === 'es' ? 'es-ES' : 'en-GB')}</b>{' '}
          {t({ en: 'puzzles solved on the site', es: 'retos resueltos en total en el sitio' })}
        </span>
      </p>

      <h2 className="section-title">{t({ en: 'Game modes', es: 'Modos de juego' })}</h2>
      <ul className="tiles">
        {live.map((m) => {
          const { status, streak } = dailyState(m, today);
          return (
            <li key={m.id}>
              <a href={`#/${m.id}`} className={`tile tile--${m.accent}`}>
                {ART[m.id]?.map((img) => (
                  <img key={img.src} src={img.src} alt="" className={`tile__art ${img.className ?? ''}`} />
                ))}
                <span className="tile__shade" aria-hidden="true" />
                <span className={`tile__badge ${status === 'solved' ? 'is-solved' : ''}`}>
                  {status === 'solved' && <Check size={13} aria-hidden="true" />}
                  {t(STATUS[status])}
                </span>
                {streak > 0 && (
                  <span className="tile__streak" title={t({ en: 'Current streak', es: 'Racha actual' })}>
                    <Flame size={13} /> {streak}
                  </span>
                )}
                <span className="tile__label">
                  <span className="tile__name">{t(m.name)}</span>
                </span>
              </a>
            </li>
          );
        })}
      </ul>

      <h2 className="section-title">{t({ en: 'Coming soon', es: 'Próximos juegos' })}</h2>
      <ul className="tiles tiles--soon">
        {soon.map((m) => {
          const Icon = m.icon;
          return (
            <li key={m.id}>
              <div className={`tile tile--${m.accent}`}>
                <Icon size={84} className="tile__icon" aria-hidden="true" />
                <span className="tile__badge">
                  <Lock size={12} aria-hidden="true" /> {t({ en: 'Coming soon', es: 'Próximamente' })}
                </span>
                <span className="tile__label">
                  <span className="tile__name">{t(m.name)}</span>
                  <span className="tile__note">{t(m.blurb)}</span>
                </span>
              </div>
            </li>
          );
        })}
      </ul>

      <AuthorCard />
    </section>
  );
}
