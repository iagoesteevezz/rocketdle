import { useMemo, useState, type FormEvent } from 'react';
import { ArrowRight, Check, Link2, Play, Share2, Swords } from 'lucide-react';
import { useLang, useT } from '../lib/i18n';
import { loadRecentMatches, matchUrl, newMatchCode, parseMatchCode, type RecentMatch } from '../lib/match';
import { useSettings } from '../lib/settings';
import { readJSON } from '../lib/storage';
import { copyToClipboard } from '../modes/classic/share';
import { GAMES } from '../modes/games';
import { MODES, modeById } from '../modes/registry';
import { MAX_GUESSES } from '../modes/shared/rules';
import { PageShell } from './PageShell';
import type { PageProps } from './registry';
import './match.css';

const liveModes = () => MODES.filter((m) => m.status === 'live' && GAMES[m.id]);

export default function MatchPage({ params }: PageProps) {
  const [modeId, codeRaw] = params;
  if (modeId && codeRaw !== undefined) return <MatchGame modeId={modeId} codeRaw={codeRaw} />;
  return <MatchHub initialMode={modeId && GAMES[modeId] ? modeId : undefined} />;
}

/** #/match/<mode>/<code>: everyone with the link plays the same secret. */
function MatchGame({ modeId, codeRaw }: { modeId: string; codeRaw: string }) {
  const t = useT();
  const { navigate } = useSettings();
  const code = parseMatchCode(codeRaw);
  const Game = GAMES[modeId];
  if (!Game || !code) {
    return (
      <PageShell
        eyebrow={t({ en: 'Private matches', es: 'Partidas privadas' })}
        title={t({ en: 'Match not found', es: 'Partida no encontrada' })}
        lead={t({
          en: 'This link is missing its mode or code, or got cut off when it was pasted. Ask for the link again, or start your own match.',
          es: 'A este enlace le falta el modo o el código, o se cortó al pegarlo. Pide el enlace otra vez o crea tu propia partida.',
        })}
      >
        <a className="btn btn--primary" href="#/match">
          <Swords size={18} /> {t({ en: 'Create a match', es: 'Crear una partida' })}
        </a>
      </PageShell>
    );
  }
  return <Game key={`${modeId}-${code}`} variant="daily" navigate={navigate} source={{ kind: 'match', code }} />;
}

type CopyState = 'idle' | 'ok' | 'fail';

/** #/match: pick a mode, get a link, see the matches you played. */
function MatchHub({ initialMode }: { initialMode?: string }) {
  const t = useT();
  const { navigate } = useSettings();
  const modes = useMemo(liveModes, []);
  const [modeId, setModeId] = useState(initialMode ?? modes[0]!.id);
  const [created, setCreated] = useState<{ modeId: string; code: string } | null>(null);
  const [copied, setCopied] = useState<CopyState>('idle');
  const [joinCode, setJoinCode] = useState('');
  const recent = useMemo(loadRecentMatches, []);
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const create = () => {
    setCreated({ modeId, code: newMatchCode() });
    setCopied('idle');
  };
  const link = created ? matchUrl(created.modeId, created.code) : '';
  const mode = created ? modeById(created.modeId) : null;
  const selected = modeById(modeId);
  const modeName = selected ? t(selected.name) : modeId;

  const copy = async () => {
    const ok = await copyToClipboard(link);
    setCopied(ok ? 'ok' : 'fail');
    window.setTimeout(() => setCopied('idle'), 2200);
  };
  const share = async () => {
    try {
      await navigator.share({
        title: 'Rocketdle',
        text: t({ en: `Private Rocketdle match · ${mode ? t(mode.name) : ''}. Same secret for both of us:`, es: `Partida privada de Rocketdle · ${mode ? t(mode.name) : ''}. El mismo secreto para los dos:` }),
        url: link,
      });
    } catch {
      /* cancelled */
    }
  };
  const join = (e: FormEvent) => {
    e.preventDefault();
    const code = parseMatchCode(joinCode);
    if (code) navigate(`/match/${modeId}/${code}`);
  };
  const joinValid = !!parseMatchCode(joinCode);

  return (
    <PageShell
      wide
      eyebrow={t({ en: 'Play', es: 'Jugar' })}
      title={t({ en: 'Private matches', es: 'Partidas privadas' })}
      lead={t({
        en: 'Make a one-off puzzle for your friends. Pick a mode, send the link, and everyone who opens it gets the same secret. Matches don’t count towards your stats or streak.',
        es: 'Crea un reto único para tus amigos. Elige un modo, manda el enlace y todos los que lo abran tendrán el mismo secreto. Las partidas no cuentan para tus estadísticas ni tu racha.',
      })}
    >
      <section className="mt-create" aria-labelledby="mt-pick">
        <h2 id="mt-pick" className="mt-step">
          <span>1</span> {t({ en: 'Pick a mode', es: 'Elige un modo' })}
        </h2>
        <div className="mt-modes" role="radiogroup" aria-labelledby="mt-pick">
          {modes.map((m) => {
            const Icon = m.icon;
            const on = m.id === modeId;
            return (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={on}
                className={`mt-mode mt-mode--${m.accent} ${on ? 'is-on' : ''}`}
                onClick={() => {
                  setModeId(m.id);
                  setCreated(null);
                }}
              >
                <span className="mt-mode__icon">
                  <Icon size={22} aria-hidden="true" />
                </span>
                <span className="mt-mode__title">{t(m.name)}</span>
                <span className="mt-mode__tag">{t(m.blurb)}</span>
                <span className="mt-mode__check" aria-hidden="true">
                  <Check size={14} strokeWidth={3} />
                </span>
              </button>
            );
          })}
        </div>

        <h2 className="mt-step">
          <span>2</span> {t({ en: 'Send the link', es: 'Manda el enlace' })}
        </h2>
        {!created ? (
          <button className="btn btn--primary btn--lg mt-go" onClick={create}>
            <Swords size={18} /> {t({ en: 'Create match', es: 'Crear partida' })}
          </button>
        ) : (
          <div className="mt-ready" key={created.code}>
            <div className="mt-ready__code">
              <span>{t({ en: 'Match code', es: 'Código' })}</span>
              <strong>{created.code}</strong>
              <em>{mode ? t(mode.name) : null}</em>
            </div>
            <div className="mt-ready__body">
              <label className="mt-link">
                <span className="sr-only">{t({ en: 'Invite link', es: 'Enlace de invitación' })}</span>
                <input readOnly value={link} onFocus={(e) => e.currentTarget.select()} />
              </label>
              <div className="mt-ready__actions">
                <button className={`btn btn--primary ${copied === 'ok' ? 'is-done' : ''}`} onClick={copy}>
                  <span className="btn__swap" key={copied}>
                    {copied === 'ok' ? <Check size={18} /> : <Link2 size={18} />}
                    {copied === 'ok'
                      ? t({ en: 'Link copied', es: 'Enlace copiado' })
                      : copied === 'fail'
                        ? t({ en: 'Copy failed, select it', es: 'No se pudo copiar, selecciónalo' })
                        : t({ en: 'Copy link', es: 'Copiar enlace' })}
                  </span>
                </button>
                {canShare && (
                  <button className="btn btn--ghost" onClick={share}>
                    <Share2 size={18} /> {t({ en: 'Share', es: 'Compartir' })}
                  </button>
                )}
                <a className="btn btn--ghost" href={`#/match/${created.modeId}/${created.code}`}>
                  <Play size={18} /> {t({ en: 'Play it now', es: 'Jugar ya' })}
                </a>
              </div>
              <p className="mt-ready__note">
                <button className="link-btn" onClick={create}>
                  {t({ en: 'Roll a different code', es: 'Generar otro código' })}
                </button>
              </p>
            </div>
            <p className="sr-only" aria-live="polite">
              {copied === 'ok' ? t({ en: 'Invite link copied', es: 'Enlace de invitación copiado' }) : ''}
            </p>
          </div>
        )}

        <form className="mt-join" onSubmit={join}>
          <label htmlFor="mt-join-code">
            {t({ en: `Got a code from a friend? Join their ${modeName} match:`, es: `¿Te han pasado un código? Únete a su partida de ${modeName}:` })}
          </label>
          <div className="mt-join__row">
            <input
              id="mt-join-code"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12))}
              placeholder="K7Q2XM"
              autoComplete="off"
              spellCheck={false}
              inputMode="text"
            />
            <button className="btn btn--ghost" type="submit" disabled={!joinValid}>
              {t({ en: 'Join', es: 'Unirse' })} <ArrowRight size={18} />
            </button>
          </div>
        </form>
      </section>

      <section className="mt-recent" aria-labelledby="mt-recent-title">
        <h2 id="mt-recent-title">{t({ en: 'Your recent matches', es: 'Tus partidas recientes' })}</h2>
        {recent.length === 0 ? (
          <p className="muted">
            {t({
              en: 'Matches you open show up here, on this device, so you can get back to one or compare later.',
              es: 'Las partidas que abras aparecerán aquí, en este dispositivo, para que puedas volver a ellas o comparar luego.',
            })}
          </p>
        ) : (
          <ul className="mt-list">
            {recent.map((m) => (
              <RecentRow key={`${m.modeId}-${m.code}`} match={m} />
            ))}
          </ul>
        )}
      </section>
    </PageShell>
  );
}

function RecentRow({ match }: { match: RecentMatch }) {
  const t = useT();
  const lang = useLang();
  const mode = modeById(match.modeId);
  if (!mode) return null;
  const Icon = mode.icon;
  const save = readJSON<{ guesses?: number[]; answers?: boolean[] }>(`${match.modeId}:match:${match.code}`, {});
  const turns = (save.guesses ?? save.answers ?? []).length;

  let status: string;
  let tone: string;
  if (match.result) {
    if (mode.resultLabel === 'score') {
      status = `${match.result.value}/10`;
      tone = 'score';
    } else if (match.result.won) {
      status = t({ en: `Solved in ${match.result.value}/${MAX_GUESSES}`, es: `Resuelto en ${match.result.value}/${MAX_GUESSES}` });
      tone = 'won';
    } else {
      status = t({ en: 'Missed', es: 'Fallado' });
      tone = 'lost';
    }
  } else if (turns > 0) {
    status = t({ en: 'In progress', es: 'En curso' });
    tone = 'playing';
  } else {
    status = t({ en: 'Not started', es: 'Sin empezar' });
    tone = 'new';
  }
  const when = new Intl.DateTimeFormat(lang === 'es' ? 'es-ES' : 'en-GB', { day: 'numeric', month: 'short' }).format(match.at);

  return (
    <li>
      <a className={`mt-row mt-row--${tone}`} href={`#/match/${match.modeId}/${match.code}`}>
        <Icon size={18} aria-hidden="true" />
        <span className="mt-row__code">{match.code}</span>
        <span className="mt-row__mode">{t(mode.name)}</span>
        <span className="mt-row__when">{when}</span>
        <span className="mt-row__status">{status}</span>
      </a>
    </li>
  );
}
