import { ArrowRight, Dumbbell, Flame, Trophy } from 'lucide-react';
import type { CSSProperties } from 'react';
import { readJSON, liveStreak, loadStats, type Stats } from '../lib/storage';
import { useLang, useT } from '../lib/i18n';
import { utcDayNumber } from '../lib/seed';
import { MODES, type ModeDef } from '../modes/registry';
import { MAX_GUESSES } from '../modes/shared/rules';
import { formatNumber } from './explore/labels';
import { ExploreTabs } from './explore/ExploreTabs';
import { PageShell } from './PageShell';
import type { PageProps } from './registry';
import { url } from '../lib/urls';
import './explore/mystats.css';

const LIVE = MODES.filter((m) => m.status === 'live');

const winPct = (s: Stats) => (s.played ? Math.round((s.wins / s.played) * 100) : 0);
const avg = (s: Stats) => (s.wins ? s.totalGuesses / s.wins : null);

/** Buckets to draw: every possible guess count (1–8), or score 0–10 for Higher or Lower. */
function buckets(mode: ModeDef, s: Stats): [number, number][] {
  const range = mode.resultLabel === 'score' ? Array.from({ length: 11 }, (_, i) => i) : Array.from({ length: MAX_GUESSES }, (_, i) => i + 1);
  return range.map((k) => [k, s.distribution[String(k)] ?? 0]);
}

export default function MyStatsPage(_props: PageProps) {
  const t = useT();
  const lang = useLang();
  const today = utcDayNumber();
  const rows = LIVE.map((mode) => ({
    mode,
    daily: loadStats(mode.id),
    practice: loadStats(`${mode.id}-practice`),
  }));

  const played = rows.reduce((n, r) => n + r.daily.played, 0);
  const wins = rows.reduce((n, r) => n + (r.mode.resultLabel === 'score' ? 0 : r.daily.wins), 0);
  const guessPlayed = rows.reduce((n, r) => n + (r.mode.resultLabel === 'score' ? 0 : r.daily.played), 0);
  const bestStreak = Math.max(0, ...rows.map((r) => r.daily.maxStreak));
  const liveStreaks = Math.max(0, ...rows.map((r) => liveStreak(r.daily, today)));
  const practicePlayed = rows.reduce((n, r) => n + r.practice.played, 0);
  const fmt = (n: number) => formatNumber(n, lang);

  return (
    <PageShell
      wide
      eyebrow={t({ en: 'Explore', es: 'Explorar' })}
      title={t({ en: 'My statistics', es: 'Mis estadísticas' })}
      lead={t({
        en: 'Every daily mode on one scoreboard. Stats live in this browser only: nothing is uploaded.',
        es: 'Todos los modos diarios en un mismo marcador. Las estadísticas se guardan solo en este navegador: no se sube nada.',
      })}
    >
      <ExploreTabs current="my-stats" />
      <section className="ms-board" aria-label={t({ en: 'Totals', es: 'Totales' })}>
        <div className="ms-board__team ms-board__team--blue">
          <span className="hud-num">{fmt(played)}</span>
          <span>{t({ en: 'Dailies played', es: 'Diarios jugados' })}</span>
        </div>
        <div className="ms-board__mid">
          <div>
            <span className="hud-num">{fmt(wins)}</span>
            <span>{t({ en: 'Solved', es: 'Resueltos' })}</span>
          </div>
          <div>
            <span className="hud-num">{guessPlayed ? Math.round((wins / guessPlayed) * 100) : 0}%</span>
            <span>{t({ en: 'Win rate', es: 'Aciertos' })}</span>
          </div>
          <div>
            <span className="hud-num">{fmt(liveStreaks)}</span>
            <span>{t({ en: 'Live streak', es: 'Racha viva' })}</span>
          </div>
        </div>
        <div className="ms-board__team ms-board__team--orange">
          <span className="hud-num">{fmt(bestStreak)}</span>
          <span>{t({ en: 'Best streak', es: 'Mejor racha' })}</span>
        </div>
      </section>
      <p className="ms-note">
        {t({
          en: 'Win rate counts the guess modes; Higher or Lower is scored out of 10 instead.',
          es: 'Los aciertos cuentan los modos de adivinar; Higher or Lower se puntúa sobre 10.',
        })}
      </p>

      {played === 0 && (
        <div className="explore-empty ms-empty">
          <Trophy size={30} aria-hidden="true" />
          <p>
            {t({
              en: 'No dailies finished yet. Play today’s puzzles and your numbers start filling in here.',
              es: 'Aún no has terminado ningún diario. Juega los retos de hoy y aquí empezarán a aparecer tus números.',
            })}
          </p>
          <a className="btn btn--primary" href={url('/')}>
            {t({ en: 'Pick a mode', es: 'Elige un modo' })} <ArrowRight size={18} aria-hidden="true" />
          </a>
        </div>
      )}

      <h2 className="hud-heading">{t({ en: 'Daily, mode by mode', es: 'Diario, modo a modo' })}</h2>
      <div className="ms-modes">
        {rows.map(({ mode, daily }, i) => {
          const Icon = mode.icon;
          const byScore = mode.resultLabel === 'score';
          const bars = buckets(mode, daily);
          const max = Math.max(1, ...bars.map(([, v]) => v));
          const a = avg(daily);
          const stats: [string, string, string?][] = [
            [t({ en: 'Played', es: 'Jugados' }), fmt(daily.played)],
            byScore
              ? [t({ en: 'Finished', es: 'Terminados' }), fmt(daily.wins)]
              : [t({ en: 'Win rate', es: 'Aciertos' }), `${winPct(daily)}%`],
            [byScore ? t({ en: 'Avg. score', es: 'Media' }) : t({ en: 'Avg. guesses', es: 'Media intentos' }), a === null ? '–' : a.toFixed(1)],
            [t({ en: 'Streak', es: 'Racha' }), fmt(liveStreak(daily, today)), 'hot'],
            [t({ en: 'Best', es: 'Mejor' }), fmt(daily.maxStreak)],
          ];
          return (
            <article key={mode.id} className={`ms-mode ms-mode--${mode.accent}`} style={{ animationDelay: `${i * 70}ms` }}>
              <header className="ms-mode__head">
                <span className="ms-mode__icon">
                  <Icon size={20} aria-hidden="true" />
                </span>
                <h3>{t(mode.name)}</h3>
                <a className="btn btn--sm btn--ghost" href={url(`/${mode.id}`)}>
                  {t({ en: 'Play', es: 'Jugar' })} <ArrowRight size={15} aria-hidden="true" />
                </a>
              </header>
              <dl className="ms-mode__stats">
                {stats.map(([label, value, hot]) => (
                  <div key={label} className={hot ? 'is-hot' : ''}>
                    <dt>{label}</dt>
                    <dd className="hud-num">
                      {hot && <Flame size={15} aria-hidden="true" />}
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="ms-mode__dist-title">
                {byScore ? t({ en: 'Score distribution', es: 'Reparto de puntuaciones' }) : t({ en: 'Solved in…', es: 'Resuelto en…' })}
              </p>
              {daily.wins === 0 ? (
                <p className="ms-mode__none">
                  {byScore
                    ? t({ en: 'Finish a daily run to see your scores.', es: 'Termina una partida diaria para ver tus puntuaciones.' })
                    : t({ en: 'Solve a daily puzzle to see how many guesses it takes you.', es: 'Resuelve un reto diario para ver cuántos intentos necesitas.' })}
                </p>
              ) : (
                <ol className={`ms-dist ${byScore ? 'ms-dist--score' : ''}`}>
                  {bars.map(([k, v]) => (
                    <li key={k} className={v === max && v > 0 ? 'is-top' : ''}>
                      <span className="ms-dist__k">{k}</span>
                      <span className={`boost ${mode.accent === 'blue' ? 'boost--blue' : ''}`} style={{ '--fill': v / max } as CSSProperties} />
                      <span className="ms-dist__v">{v}</span>
                    </li>
                  ))}
                </ol>
              )}
            </article>
          );
        })}
      </div>

      <h2 className="hud-heading">
        <Dumbbell size={18} aria-hidden="true" /> {t({ en: 'Practice', es: 'Práctica' })}
      </h2>
      {practicePlayed === 0 && !readJSON('rarer:best', { v: 0 }).v ? (
        <p className="muted">
          {t({
            en: 'Practice rounds are unlimited and don’t touch your daily streak. Their numbers show up here once you play some.',
            es: 'Las partidas de práctica son ilimitadas y no afectan a tu racha diaria. Sus números saldrán aquí cuando juegues alguna.',
          })}
        </p>
      ) : null}
      <div className="ms-practice">
        {rows.map(({ mode, practice }) => {
          const byScore = mode.resultLabel === 'score';
          const best = byScore ? readJSON('rarer:best', { v: 0 }).v : practice.maxStreak;
          return (
            <a key={mode.id} className={`ms-practice__card ms-practice__card--${mode.accent}`} href={url(`/${mode.id}/practice`)}>
              <span className="ms-practice__name">{t(mode.name)}</span>
              {byScore ? (
                <span className="ms-practice__nums">
                  <b className="hud-num">{fmt(best)}</b>
                  <small>{t({ en: 'best run in a row', es: 'mejor serie seguida' })}</small>
                </span>
              ) : (
                <span className="ms-practice__nums">
                  <b className="hud-num">{fmt(practice.wins)}</b>
                  <small>
                    {t({ en: `solved of ${fmt(practice.played)}`, es: `resueltos de ${fmt(practice.played)}` })}
                    {' · '}
                    {t({ en: `best streak ${fmt(best)}`, es: `mejor racha ${fmt(best)}` })}
                  </small>
                </span>
              )}
            </a>
          );
        })}
      </div>
    </PageShell>
  );
}
