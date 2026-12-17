import { useState } from 'react';
import { Check, Flame, Lock, Play, Shuffle } from 'lucide-react';
import { MODES, type ModeDef } from '../modes/registry';
import { MAX_GUESSES } from '../modes/shared/rules';
import { readJSON, loadStats, liveStreak } from '../lib/storage';
import { puzzleNumber, utcDayNumber } from '../lib/seed';
import { useLang, useT, type Text } from '../lib/i18n';
import { AuthorCard } from './AuthorCard';
import { Countdown } from './Countdown';
import { DemoCard } from './DemoCard';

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

function statusText(mode: ModeDef, status: DailyStatus, progress: number): Text {
  const score = mode.resultLabel === 'score';
  if (status === 'solved') return score ? { en: 'Played today', es: 'Jugado hoy' } : { en: 'Solved today', es: 'Resuelto hoy' };
  if (status === 'lost') return { en: 'Out of guesses today', es: 'Sin intentos por hoy' };
  if (status === 'playing') {
    return score
      ? { en: `Round ${progress + 1} of 10`, es: `Ronda ${progress + 1} de 10` }
      : { en: `${progress} guesses so far`, es: `${progress} ${progress === 1 ? 'intento' : 'intentos'} por ahora` };
  }
  return { en: 'Today’s puzzle is waiting', es: 'El reto de hoy te espera' };
}

const PLAY_LABEL: Record<DailyStatus, Text> = {
  solved: { en: 'See result', es: 'Ver resultado' },
  lost: { en: 'See answer', es: 'Ver respuesta' },
  playing: { en: 'Continue', es: 'Continuar' },
  new: { en: 'Play daily', es: 'Jugar el diario' },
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

      <h2 className="section-title">{t({ en: 'Game modes', es: 'Modos de juego' })}</h2>
      <ul className="modes modes--live">
        {live.map((m) => {
          const Icon = m.icon;
          const { status, progress, streak } = dailyState(m, today);
          return (
            <li key={m.id} className={`mode-card mode-card--live mode-card--${m.accent} ${status === 'solved' ? 'is-solved' : ''}`}>
              <div className="mode-card__head">
                <span className="mode-card__icon" aria-hidden="true">
                  <Icon size={26} />
                </span>
                {streak > 0 && (
                  <span className="streak-pill" title={t({ en: 'Current streak', es: 'Racha actual' })}>
                    <Flame size={13} /> {streak}
                  </span>
                )}
              </div>
              <div className="mode-card__body">
                <h3>{t(m.name)}</h3>
                <p>{t(m.blurb)}</p>
                <p className="mode-card__status">
                  {status === 'solved' && <Check size={15} />}
                  {t(statusText(m, status, progress))}
                </p>
              </div>
              <div className="mode-card__actions">
                <button className="btn btn--primary" onClick={() => navigate(`/${m.id}`)}>
                  {t(PLAY_LABEL[status])}
                </button>
                <button className="btn btn--ghost" onClick={() => navigate(`/${m.id}/practice`)} aria-label={t({ en: `${m.title} practice`, es: `Práctica de ${t(m.name)}` })}>
                  <Shuffle size={16} /> {t({ en: 'Practice', es: 'Práctica' })}
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      <ul className="modes">
        {soon.map((m) => {
          const Icon = m.icon;
          return (
            <li key={m.id} className={`mode-card is-locked mode-card--${m.accent}`}>
              <div className="mode-card__head">
                <span className="mode-card__icon" aria-hidden="true">
                  <Icon size={22} />
                </span>
                <span className="badge">
                  <Lock size={12} /> {t({ en: 'Coming soon', es: 'Próximamente' })}
                </span>
              </div>
              <div className="mode-card__body">
                <h3>{t(m.name)}</h3>
                <p>{t(m.blurb)}</p>
                {m.blockedBy && <p className="mode-card__note">{t(m.blockedBy)}</p>}
              </div>
            </li>
          );
        })}
      </ul>

      <AuthorCard />
    </section>
  );
}
