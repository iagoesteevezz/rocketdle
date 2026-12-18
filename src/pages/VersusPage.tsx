import { useMemo, useState } from 'react';
import { Check, Link2, Play, Share2, Swords, TriangleAlert } from 'lucide-react';
import { useLang, useT } from '../lib/i18n';
import { loadResults } from '../lib/results';
import { puzzleNumber, utcDayNumber } from '../lib/seed';
import { readJSON, writeJSON } from '../lib/storage';
import {
  cleanName,
  compareOutcome,
  decodeVersus,
  encodeVersus,
  isScoreMode,
  NAME_MAX,
  versusModes,
  type ModeOutcome,
  type VersusCard,
} from '../lib/versus';
import { copyToClipboard } from '../modes/classic/share';
import { backfillTodayResults } from '../modes/backfill';
import { modeById, type ModeDef } from '../modes/registry';
import { MAX_GUESSES } from '../modes/shared/rules';
import { formatDay } from '../modes/shared/source';
import { PageShell } from './PageShell';
import type { PageProps } from './registry';
import { url, absoluteUrl } from '../lib/urls';
import './versus.css';

const NAME_KEY = 'versus:name';

/** Live modes that versus links can carry, in display order. */
const MODES_IN_PLAY = (): ModeDef[] =>
  versusModes()
    .map((id) => modeById(id))
    .filter((m): m is ModeDef => !!m && m.status === 'live');

/** Your outcomes for a day, from the results log (daily or archive). */
function myResults(day: number): Record<string, ModeOutcome> {
  if (day === utcDayNumber()) backfillTodayResults(day);
  const out: Record<string, ModeOutcome> = {};
  for (const m of MODES_IN_PLAY()) {
    const r = loadResults(m.id)[day];
    if (r) out[m.id] = { won: r.won, value: r.value };
  }
  return out;
}

const versusUrl = (payload: string) => absoluteUrl(`/versus/${payload}`);

/** Where to play a mode for a given day: today's daily, or that day in the archive. */
const playHref = (modeId: string, day: number, today: number) => (day === today ? url(`/${modeId}`) : url(`/archive/${modeId}/${day}`));

export default function VersusPage({ params }: PageProps) {
  return params[0] ? <HeadToHead payload={params[0]} /> : <MyCard />;
}

function useOutcomeText() {
  const t = useT();
  return (modeId: string, o: ModeOutcome | undefined) => {
    if (!o) return { big: '–', small: t({ en: 'Not played', es: 'Sin jugar' }) };
    if (isScoreMode(modeId)) return { big: `${o.value}/10`, small: t({ en: 'Score', es: 'Puntos' }) };
    return o.won
      ? { big: `${o.value}/${MAX_GUESSES}`, small: t({ en: o.value === 1 ? 'First try' : 'Solved', es: o.value === 1 ? 'A la primera' : 'Resuelto' }) }
      : { big: `X/${MAX_GUESSES}`, small: t({ en: 'Missed', es: 'Fallado' }) };
  };
}

function CopyLinkButtons({ url, shareText }: { url: string; shareText: string }) {
  const t = useT();
  const [copied, setCopied] = useState<'idle' | 'ok' | 'fail'>('idle');
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const copy = async () => {
    const ok = await copyToClipboard(url);
    setCopied(ok ? 'ok' : 'fail');
    window.setTimeout(() => setCopied('idle'), 2200);
  };
  return (
    <div className="vs-link__actions">
      <button className={`btn btn--primary ${copied === 'ok' ? 'is-done' : ''}`} onClick={copy}>
        <span className="btn__swap" key={copied}>
          {copied === 'ok' ? <Check size={18} /> : <Link2 size={18} />}
          {copied === 'ok'
            ? t({ en: 'Link copied', es: 'Enlace copiado' })
            : copied === 'fail'
              ? t({ en: 'Copy failed, select it', es: 'No se pudo copiar, selecciónalo' })
              : t({ en: 'Copy challenge link', es: 'Copiar enlace de reto' })}
        </span>
      </button>
      {canShare && (
        <button
          className="btn btn--ghost"
          onClick={() => navigator.share({ title: 'Rocketdle', text: shareText, url }).catch(() => {})}
        >
          <Share2 size={18} /> {t({ en: 'Share', es: 'Compartir' })}
        </button>
      )}
      <p className="sr-only" aria-live="polite">
        {copied === 'ok' ? t({ en: 'Challenge link copied', es: 'Enlace de reto copiado' }) : ''}
      </p>
    </div>
  );
}

/** #/versus: today's card and the link that carries it. */
function MyCard() {
  const t = useT();
  const lang = useLang();
  const today = utcDayNumber();
  const modes = useMemo(MODES_IN_PLAY, []);
  const results = useMemo(() => myResults(today), [today]);
  const [name, setName] = useState(() => readJSON(NAME_KEY, { v: '' }).v);
  const outcome = useOutcomeText();
  const played = Object.keys(results).length;
  const payload = encodeVersus({ day: today, name, results });

  const saveName = (v: string) => {
    const clean = v.slice(0, NAME_MAX);
    setName(clean);
    writeJSON(NAME_KEY, { v: cleanName(clean) });
  };

  return (
    <PageShell
      wide
      eyebrow={t({ en: 'Explore', es: 'Explorar' })}
      title={t({ en: 'Versus friends', es: 'Contra amigos' })}
      lead={t({
        en: 'Send your friends a link with today’s results and see who did it in fewer guesses. Only the outcome travels in the link, never an answer, so it’s safe to post before they play.',
        es: 'Manda a tus amigos un enlace con tus resultados de hoy y mirad quién lo sacó en menos intentos. En el enlace solo va el resultado, nunca la respuesta, así que puedes pasarlo antes de que jueguen.',
      })}
    >
      <div className="vs-mine">
        <section className="vs-card" aria-labelledby="vs-card-title">
          <header className="vs-card__head">
            <span className="vs-card__team">{t({ en: 'Your card', es: 'Tu tarjeta' })}</span>
            <h2 id="vs-card-title">
              Rocketdle #{puzzleNumber(today)}
              <small>{formatDay(today, lang)}</small>
            </h2>
          </header>
          <ul className="vs-card__rows">
            {modes.map((m) => {
              const o = results[m.id];
              const txt = outcome(m.id, o);
              const Icon = m.icon;
              return (
                <li key={m.id} className={`vs-card__row ${o ? (o.won ? 'is-won' : 'is-lost') : 'is-open'}`}>
                  <Icon size={18} aria-hidden="true" />
                  <span className="vs-card__mode">{t(m.name)}</span>
                  {o ? (
                    <span className="vs-card__val">
                      <b>{txt.big}</b> {txt.small}
                    </span>
                  ) : (
                    <a className="btn btn--ghost btn--sm" href={url(`/${m.id}`)}>
                      <Play size={14} fill="currentColor" /> {t({ en: 'Play', es: 'Jugar' })}
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <section className="vs-link" aria-labelledby="vs-link-title">
          <h2 id="vs-link-title">{t({ en: 'Challenge link', es: 'Enlace de reto' })}</h2>
          <label className="vs-field">
            <span>{t({ en: 'Your name (optional)', es: 'Tu nombre (opcional)' })}</span>
            <input
              value={name}
              maxLength={NAME_MAX}
              onChange={(e) => saveName(e.target.value)}
              placeholder={t({ en: 'How friends know you', es: 'Cómo te conocen tus amigos' })}
              autoComplete="nickname"
            />
          </label>
          <label className="vs-field">
            <span className="sr-only">{t({ en: 'Challenge link', es: 'Enlace de reto' })}</span>
            <input readOnly value={versusUrl(payload)} onFocus={(e) => e.currentTarget.select()} />
          </label>
          <CopyLinkButtons
            url={versusUrl(payload)}
            shareText={t({
              en: `Rocketdle #${puzzleNumber(today)}: think you can beat me? No spoilers inside.`,
              es: `Rocketdle #${puzzleNumber(today)}: ¿me ganas? Sin spoilers.`,
            })}
          />
          <p className="vs-link__note">
            {played === 0
              ? t({
                  en: 'You haven’t finished a mode today yet. The link works anyway, but it’s more fun with a result to beat.',
                  es: 'Aún no has terminado ningún modo hoy. El enlace funciona igual, pero tiene más gracia con un resultado que batir.',
                })
              : played < modes.length
                ? t({
                    en: `It carries the ${played} mode${played === 1 ? '' : 's'} you’ve finished. Finish more and copy it again to update it.`,
                    es: `Lleva ${played === 1 ? 'el modo que has' : `los ${played} modos que has`} terminado. Termina más y vuelve a copiarlo para actualizarlo.`,
                  })
                : t({ en: `All ${modes.length} modes done. Send it.`, es: `Los ${modes.length} modos hechos. A mandarlo.` })}
          </p>
        </section>
      </div>
    </PageShell>
  );
}

/** #/versus/<payload>: their card against yours, mode by mode. */
function HeadToHead({ payload }: { payload: string }) {
  const t = useT();
  const lang = useLang();
  const today = utcDayNumber();
  const card: VersusCard | null = useMemo(() => decodeVersus(payload), [payload]);
  const modes = useMemo(MODES_IN_PLAY, []);
  const mine = useMemo(() => (card && card.day <= today ? myResults(card.day) : {}), [card, today]);
  const outcome = useOutcomeText();
  const myName = readJSON(NAME_KEY, { v: '' }).v;

  if (!card) {
    return (
      <PageShell
        eyebrow={t({ en: 'Versus friends', es: 'Contra amigos' })}
        title={t({ en: 'This link is broken', es: 'Este enlace está roto' })}
        lead={t({
          en: 'It may have been cut off when it was pasted. Ask your friend to copy it again, or make your own card.',
          es: 'Puede que se cortara al pegarlo. Pide a tu amigo que lo vuelva a copiar, o crea tu propia tarjeta.',
        })}
      >
        <a className="btn btn--primary" href={url('/versus')}>
          <Swords size={18} /> {t({ en: 'Make my card', es: 'Crear mi tarjeta' })}
        </a>
      </PageShell>
    );
  }

  const them = card.name || t({ en: 'Your friend', es: 'Tu amigo' });
  const verdicts = modes.map((m) => compareOutcome(m.id, mine[m.id], card.results[m.id]));
  const youWins = verdicts.filter((v) => v === 'you').length;
  const themWins = verdicts.filter((v) => v === 'them').length;
  const future = card.day > today;
  const past = card.day < today;
  const pending = modes.filter((m) => !mine[m.id]);
  const replyPayload = encodeVersus({ day: card.day, name: myName, results: mine });
  /** Opened your own link (e.g. to check it): nothing to compare against. */
  const isOwn = replyPayload === payload;

  return (
    <PageShell
      wide
      eyebrow={t({ en: 'Versus friends', es: 'Contra amigos' })}
      title={t({ en: `You vs ${them}`, es: `Tú contra ${them}` })}
      lead={t({
        en: `Rocketdle #${puzzleNumber(card.day)}, ${formatDay(card.day, lang)}. Fewer guesses take the mode; in Higher or Lower the higher score does.`,
        es: `Rocketdle #${puzzleNumber(card.day)}, ${formatDay(card.day, lang)}. Gana el modo quien use menos intentos; en Higher or Lower, quien saque más puntos.`,
      })}
    >
      {isOwn && (
        <p className="vs-banner" role="note">
          <TriangleAlert size={18} aria-hidden="true" />
          {t({
            en: 'This is your own challenge link. Send it to a friend: they’ll see this scoreboard with their results on the blue side.',
            es: 'Este es tu propio enlace de reto. Mándaselo a un amigo: verá este marcador con sus resultados en el lado azul.',
          })}
        </p>
      )}

      {(past || future) && (
        <p className="vs-banner" role="note">
          <TriangleAlert size={18} aria-hidden="true" />
          {future
            ? t({
                en: 'This challenge is for a day that hasn’t started for you yet. Come back after 00:00 UTC.',
                es: 'Este reto es de un día que para ti aún no ha empezado. Vuelve después de las 00:00 UTC.',
              })
            : t({
                en: `This challenge is from puzzle #${puzzleNumber(card.day)}, not today’s. You’re compared with what you played that day; anything missing can still be played from the archive.`,
                es: `Este reto es del día #${puzzleNumber(card.day)}, no del de hoy. Se compara con lo que jugaste ese día; lo que te falte aún puedes jugarlo desde el archivo.`,
              })}
        </p>
      )}

      <div className="vs-board" role="group" aria-label={t({ en: 'Overall score', es: 'Marcador general' })}>
        <div className="vs-board__team vs-board__team--blue">
          <span className="vs-board__name">{t({ en: 'You', es: 'Tú' })}</span>
          <span className="vs-board__num" key={`y${youWins}`}>
            {youWins}
          </span>
        </div>
        <div className="vs-board__clock">
          <span>#{puzzleNumber(card.day)}</span>
          <strong>VS</strong>
        </div>
        <div className="vs-board__team vs-board__team--orange">
          <span className="vs-board__num" key={`t${themWins}`}>
            {themWins}
          </span>
          <span className="vs-board__name">{them}</span>
        </div>
      </div>

      <ol className="vs-rows">
        {modes.map((m, i) => {
          const v = verdicts[i];
          const a = outcome(m.id, mine[m.id]);
          const b = outcome(m.id, card.results[m.id]);
          const Icon = m.icon;
          return (
            <li key={m.id} className={`vs-row ${v ? `is-${v}` : ''}`} style={{ animationDelay: `${i * 70}ms` }}>
              <div className="vs-row__side vs-row__side--blue">
                {mine[m.id] || future ? (
                  <>
                    <b>{a.big}</b>
                    <span>{a.small}</span>
                  </>
                ) : (
                  <a className="btn btn--primary btn--sm" href={playHref(m.id, card.day, today)}>
                    <Play size={14} fill="currentColor" /> {t({ en: 'Play it now', es: 'Jugar ya' })}
                  </a>
                )}
              </div>
              <div className="vs-row__mode">
                <Icon size={18} aria-hidden="true" />
                <span>{t(m.name)}</span>
                {v && (
                  <em>
                    {v === 'draw'
                      ? t({ en: 'Draw', es: 'Empate' })
                      : v === 'you'
                        ? t({ en: 'Yours', es: 'Tuyo' })
                        : t({ en: `${them}’s`, es: `De ${them}` })}
                  </em>
                )}
              </div>
              <div className="vs-row__side vs-row__side--orange">
                <b>{b.big}</b>
                <span>{b.small}</span>
              </div>
            </li>
          );
        })}
      </ol>

      {!future && (
        <section className="vs-reply">
          <h2>{pending.length === 0 ? t({ en: 'Send yours back', es: 'Devuélvele el tuyo' }) : t({ en: 'Your turn', es: 'Te toca' })}</h2>
          <p className="muted">
            {pending.length === 0
              ? t({
                  en: `Send ${them} your card for #${puzzleNumber(card.day)} so they see this scoreboard too.`,
                  es: `Mándale a ${them} tu tarjeta del #${puzzleNumber(card.day)} para que vea este marcador también.`,
                })
              : t({
                  en: `Play the modes you’re missing, then come back to this link: the scoreboard updates on its own.`,
                  es: `Juega los modos que te faltan y vuelve a este enlace: el marcador se actualiza solo.`,
                })}
          </p>
          {Object.keys(mine).length > 0 && (
            <CopyLinkButtons
              url={versusUrl(replyPayload)}
              shareText={t({
                en: `Rocketdle #${puzzleNumber(card.day)}: my reply. No spoilers inside.`,
                es: `Rocketdle #${puzzleNumber(card.day)}: mi respuesta. Sin spoilers.`,
              })}
            />
          )}
        </section>
      )}
    </PageShell>
  );
}
