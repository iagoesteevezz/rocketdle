import { useState } from 'react';
import { Check } from 'lucide-react';
import { RankBadge } from '../../components/RankBadge';
import { useLang, useT, type Text } from '../../lib/i18n';
import { divisionDays, rankFor, ROMAN, TIERS, type RankState } from '../../lib/rank';
import { url } from '../../lib/urls';
import './rank.css';

const RULES: { title: Text; body: Text }[] = [
  {
    title: { en: 'One mode a day', es: 'Un modo al día' },
    body: {
      en: 'Win at least one daily puzzle, in any mode, and your streak moves up a day. The day changes at 00:00 UTC. Replaying a past day doesn’t count.',
      es: 'Gana al menos un reto del día, en cualquier modo, y tu racha avanza un día. El día cambia a las 00:00 UTC. Jugar un día pasado no cuenta.',
    },
  },
  {
    title: { en: 'Freezes', es: 'Congelaciones' },
    body: {
      en: 'A freeze covers a missed day by itself. You earn one every 7 days of streak, and another with each new rank.',
      es: 'Una congelación cubre un día perdido ella sola. Ganas una cada 7 días de racha, y otra con cada nuevo rango.',
    },
  },
  {
    title: { en: 'Hibernation', es: 'Hibernación' },
    body: {
      en: 'From 2 days on, your streak is not lost: without freezes it falls asleep. Finish all 4 modes on the same day to wake it up intact, with 2 freezes. Only a 1-day streak goes back to zero.',
      es: 'A partir de 2 días tu racha ya no se pierde: sin congelaciones se duerme. Completa los 4 modos el mismo día y vuelve intacta, con 2 congelaciones. Solo una racha de 1 día vuelve a cero.',
    },
  },
];

export function RankPanel({ state, today, wonToday }: { state: RankState; today: number; wonToday: boolean }) {
  const t = useT();
  const lang = useLang();
  const [detailed, setDetailed] = useState(false);
  const rank = rankFor(state.streak);
  const name = rank ? `${t(TIERS[rank.tier]!.name)}${rank.division ? ` ${ROMAN[rank.division]}` : ''}` : '';
  // Next step up (division or tier) and the one the current streak started from.
  const steps = TIERS.flatMap((_, i) => divisionDays(i));
  const next = steps.find((d) => d > state.streak);
  const from = [...steps].reverse().find((d) => d <= state.streak) ?? 0;
  const nextRank = next ? rankFor(next)! : null;
  const nextName = nextRank ? `${t(TIERS[nextRank.tier]!.name)}${nextRank.division ? ` ${ROMAN[nextRank.division]}` : ''}` : '';
  const left = next ? next - state.streak : 0;
  // A freeze comes every 7th day and with each new tier, whichever is first.
  const freezeDay = Math.min((Math.floor(state.streak / 7) + 1) * 7, TIERS.find((x) => x.day > Math.max(1, state.streak))?.day ?? Infinity);
  const days = (n: number) => t({ en: `${n} ${n === 1 ? 'day' : 'days'}`, es: `${n} ${n === 1 ? 'día' : 'días'}` });
  // The date the next step would fall on, winning every day from here.
  const eta = next ? new Intl.DateTimeFormat(lang === 'es' ? 'es-ES' : 'en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format((today + left - (wonToday ? 0 : 1)) * 86_400_000) : '';

  const status = state.asleep
    ? t({ en: 'Asleep. Finish all 4 modes today to wake your streak.', es: 'Dormida. Completa hoy los 4 modos para despertar tu racha.' })
    : wonToday
      ? t({ en: 'Safe for today. Come back tomorrow to keep climbing.', es: 'A salvo por hoy. Vuelve mañana para seguir subiendo.' })
      : state.streak
        ? t({ en: 'Win one puzzle today to keep climbing.', es: 'Gana un reto hoy para seguir subiendo.' })
        : t({ en: 'Win one daily puzzle: you reach Bronze I and your streak starts.', es: 'Gana un reto del día: llegas a Bronce I y tu racha empieza.' });
  const color = rank && !state.asleep ? TIERS[rank.tier]!.color : undefined;

  return (
    <>
      <section className="rk-hero hud-panel">
        <div className="rk-hero__top">
          <RankBadge tier={state.asleep ? null : (rank?.tier ?? null)} division={rank?.division} size={120} />
          <div>
            <p className="rk-hero__days">
              <b style={{ color }}>{state.streak}</b> {t({ en: state.streak === 1 ? 'day in a row' : 'days in a row', es: state.streak === 1 ? 'día seguido' : 'días seguidos' })}
            </p>
            <p className="rk-hero__name" style={{ color }}>
              {name || t({ en: 'No streak yet', es: 'No tienes ninguna racha' })}
            </p>
          </div>
        </div>

        {next && state.streak > 0 && (
          <div>
            <div className="rk-bar" role="progressbar" aria-valuemin={from} aria-valuemax={next} aria-valuenow={state.streak}>
              <i style={{ width: `${((state.streak - from) / (next - from)) * 100}%`, background: color }} />
            </div>
            <p className="rk-hero__next">
              {t({ en: 'Just ', es: left === 1 ? 'Falta ' : 'Faltan ' })}
              <b>{days(left)}</b>
              {t({ en: ` to ${nextName}, on ${eta} if you play every day.`, es: ` para ${nextName}: el ${eta} si juegas cada día.` })}
            </p>
          </div>
        )}

        <div className={`rk-status ${wonToday && !state.asleep ? 'is-safe' : ''}`}>
          <span>
            {wonToday && !state.asleep && <Check size={16} aria-hidden="true" />} {status}
          </span>
          {!wonToday && (
            <a className="btn btn--primary btn--sm" href={url('/')}>
              {t({ en: 'Play', es: 'Jugar' })}
            </a>
          )}
        </div>

        <ul className="rk-pills">
          <li>
            <b>{days(state.best)}</b> {t({ en: 'best', es: 'de récord' })}
          </li>
          <li>
            <b>{state.freezes}</b> {t({ en: state.freezes === 1 ? 'freeze in stock' : 'freezes in stock', es: state.freezes === 1 ? 'congelación guardada' : 'congelaciones guardadas' })}
          </li>
          <li>
            {t({ en: 'Next freeze in ', es: 'Siguiente congelación en ' })}
            <b>{days(freezeDay - state.streak)}</b>
          </li>
        </ul>
      </section>

      <div className="rk-head">
        <div>
          <h2>{t({ en: 'The 8 ranks', es: 'Los 8 rangos' })}</h2>
          <p className="muted">
            {t({
              en: 'Every rank has levels I to III. Supersonic Legend is reached on day 500.',
              es: 'Cada rango tiene los niveles I, II y III. Leyenda Supersónica se alcanza el día 500.',
            })}
          </p>
        </div>
        <div className="rk-toggle" role="group" aria-label={t({ en: 'View', es: 'Vista' })}>
          <button type="button" aria-pressed={!detailed} onClick={() => setDetailed(false)}>
            {t({ en: 'Compact', es: 'Compacta' })}
          </button>
          <button type="button" aria-pressed={detailed} onClick={() => setDetailed(true)}>
            {t({ en: 'Detailed', es: 'Detallada' })}
          </button>
        </div>
      </div>
      <ol className={`rk-tiers ${detailed ? 'is-detailed' : ''}`}>
        {TIERS.map((tier, i) => (
          <li key={tier.id} className={state.best >= tier.day ? 'is-reached' : ''} aria-current={rank?.tier === i || undefined}>
            {!detailed && <RankBadge tier={i} division={rank?.tier === i ? rank.division : 1} size={54} />}
            <strong>{t(tier.name)}</strong>
            {detailed ? (
              divisionDays(i).map((d, k, all) => (
                <span key={d} className="rk-level">
                  <RankBadge tier={i} division={k + 1} size={44} />
                  <small>
                    {all.length > 1 ? `${ROMAN[k + 1]} · ` : ''}
                    {t({ en: `day ${d}`, es: `día ${d}` })}
                  </small>
                </span>
              ))
            ) : (
              <small>{t({ en: `day ${tier.day}`, es: `día ${tier.day}` })}</small>
            )}
          </li>
        ))}
      </ol>

      <div className="rk-head">
        <h2>{t({ en: 'How it works', es: 'Cómo funciona' })}</h2>
      </div>
      <div className="rk-rules">
        {RULES.map((r) => (
          <section key={r.title.en} className="hud-panel">
            <h3>{t(r.title)}</h3>
            <p>{t(r.body)}</p>
          </section>
        ))}
      </div>
    </>
  );
}
