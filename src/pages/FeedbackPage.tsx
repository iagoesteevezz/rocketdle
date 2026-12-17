import { useMemo, useState } from 'react';
import { Bug, Database, Info, Lightbulb, type LucideIcon } from 'lucide-react';
import { AUTHOR } from '../config';
import { GithubIcon } from '../components/GithubIcon';
import { useT, type Text } from '../lib/i18n';
import { puzzleNumber, utcDayNumber } from '../lib/seed';
import { useSettings } from '../lib/settings';
import type { Settings } from '../lib/storage';
import { MODES } from '../modes/registry';
import { MODE_NAME } from './explore/labels';
import { ExtLink, HelpCard, type Accent } from './HelpKit';
import { PageShell } from './PageShell';
import type { PageProps } from './registry';

const REPO = `https://github.com/${AUTHOR.github}/rocketdle`;

type Kind = 'bug' | 'idea' | 'data';

const KINDS: { id: Kind; icon: LucideIcon; accent: Accent; prefix: string; title: Text; blurb: Text }[] = [
  {
    id: 'bug',
    icon: Bug,
    accent: 'orange',
    prefix: '[Bug]',
    title: { en: 'Report a bug', es: 'Informar de un error' },
    blurb: {
      en: 'Something broke, looks wrong or doesn’t load. We’ll attach some technical details so it can be reproduced.',
      es: 'Algo falla, se ve mal o no carga. Adjuntamos unos datos técnicos para poder reproducirlo.',
    },
  },
  {
    id: 'idea',
    icon: Lightbulb,
    accent: 'blue',
    prefix: '[Idea]',
    title: { en: 'Suggest an idea', es: 'Proponer una idea' },
    blurb: {
      en: 'A new mode, a better clue, something you’d like to see. Tell us what and why.',
      es: 'Un modo nuevo, una pista mejor, algo que te gustaría ver. Cuéntanos qué y por qué.',
    },
  },
  {
    id: 'data',
    icon: Database,
    accent: 'blue',
    prefix: '[Item data]',
    title: { en: 'Wrong item data', es: 'Datos incorrectos' },
    blurb: {
      en: 'An item has the wrong rarity, year, season, origin or picture. A source helps a lot.',
      es: 'Un objeto tiene mal la rareza, el año, la temporada, el origen o la imagen. Una fuente ayuda mucho.',
    },
  },
];

/** Technical details for bug reports. Everything here is shown to the player before sending. */
function diagnostics(settings: Settings, mode: string): string {
  const day = utcDayNumber();
  const s = settings;
  return [
    `- Page: ${window.location.origin}${window.location.pathname}${window.location.hash}`,
    `- Mode: ${mode}`,
    `- Puzzle: #${puzzleNumber(day)} (UTC day ${day})`,
    `- Browser: ${navigator.userAgent}`,
    `- Screen: ${window.screen.width}×${window.screen.height}, window ${window.innerWidth}×${window.innerHeight}, DPR ${window.devicePixelRatio}`,
    `- Settings: lang=${s.lang}, theme=${s.theme}, colorblind=${s.colorblind}, reduceMotion=${s.reduceMotion}, streamer=${s.streamer}, notify=${s.notify}`,
  ].join('\n');
}

/** The prefilled GitHub "new issue" link. */
function issueUrl(title: string, body: string): string {
  const q = new URLSearchParams({ title, body });
  return `${REPO}/issues/new?${q.toString()}`;
}

export default function FeedbackPage(_props: PageProps) {
  const t = useT();
  const { settings } = useSettings();
  const [kind, setKind] = useState<Kind>('bug');
  const [summary, setSummary] = useState('');
  const [details, setDetails] = useState('');
  const [item, setItem] = useState('');
  const [mode, setMode] = useState('classic');
  const [withDiag, setWithDiag] = useState(true);

  const def = KINDS.find((k) => k.id === kind)!;
  const live = MODES.filter((m) => m.status === 'live');
  const modeName = mode === 'other' ? 'Other / whole site' : (live.find((m) => m.id === mode)?.title ?? mode);
  const diag = useMemo(() => diagnostics(settings, modeName), [settings, modeName]);

  // Issue text stays in English so every report reads the same in the tracker; the player's own words go in as typed.
  const title = `${def.prefix} ${kind === 'data' && item.trim() ? `${item.trim()}: ` : ''}${summary.trim() || '…'}`;
  const body = (() => {
    const desc = details.trim() || '_Describe it here._';
    if (kind === 'bug') {
      return [
        '### What happened?',
        desc,
        '',
        '### Steps to reproduce',
        '1. ',
        '',
        '### What did you expect?',
        '',
        ...(withDiag ? ['', '### Diagnostics', diag] : []),
      ].join('\n');
    }
    if (kind === 'idea') {
      return ['### The idea', desc, '', '### Why would it be fun or useful?', ''].join('\n');
    }
    return [
      `### Item`,
      item.trim() || '_Item name_',
      '',
      `### Mode`,
      modeName,
      '',
      '### What is wrong, and what should it be?',
      desc,
      '',
      '### Source (link to RL Garage, the wiki, a screenshot…)',
      '',
    ].join('\n');
  })();

  return (
    <PageShell
      wide
      eyebrow={t({ en: 'Help', es: 'Ayuda' })}
      title={t({ en: 'Feedback & bugs', es: 'Sugerencias y errores' })}
      lead={t({
        en: 'Rocketdle’s feedback lives in public GitHub issues. Pick what you want to send, fill in a line or two, and we’ll open a prefilled issue for you to review and post.',
        es: 'Las sugerencias de Rocketdle van en issues públicas de GitHub. Elige qué quieres enviar, escribe una o dos líneas y te abrimos una issue ya rellenada para que la revises y la publiques.',
      })}
    >
      <div className="hp-grid" role="radiogroup" aria-label={t({ en: 'What do you want to send?', es: '¿Qué quieres enviar?' })}>
        {KINDS.map((k, i) => (
          <button
            key={k.id}
            type="button"
            role="radio"
            aria-checked={kind === k.id}
            className={`hp-pick hp-pick--${k.accent}`}
            style={{ '--i': i } as React.CSSProperties}
            onClick={() => setKind(k.id)}
          >
            <span className="hp-badge" aria-hidden="true">
              <k.icon size={20} />
            </span>
            <span className="hp-pick__text">
              <strong>{t(k.title)}</strong>
              <small>{t(k.blurb)}</small>
            </span>
          </button>
        ))}
      </div>

      <HelpCard
        accent={def.accent}
        icon={def.icon}
        kicker={t({ en: 'Your report', es: 'Tu mensaje' })}
        title={t(def.title)}
        index={3}
        className="hp-compose"
      >
        <form
          className="hp-form"
          onSubmit={(e) => {
            e.preventDefault();
            window.open(issueUrl(title, body), '_blank', 'noopener,noreferrer');
          }}
        >
          {kind === 'data' && (
            <label className="hp-field">
              <span>{t({ en: 'Item name', es: 'Nombre del objeto' })}</span>
              <input value={item} onChange={(e) => setItem(e.target.value)} placeholder="Octane" maxLength={80} />
            </label>
          )}
          {kind !== 'idea' && (
            <label className="hp-field">
              <span>{t({ en: 'Mode', es: 'Modo' })}</span>
              <select value={mode} onChange={(e) => setMode(e.target.value)}>
                {live.map((m) => (
                  <option key={m.id} value={m.id}>
                    {MODE_NAME[m.id] ? t(MODE_NAME[m.id]!) : m.title}
                  </option>
                ))}
                <option value="other">{t({ en: 'Other / whole site', es: 'Otro / toda la web' })}</option>
              </select>
            </label>
          )}
          <label className="hp-field hp-field--wide">
            <span>{t({ en: 'In one line', es: 'En una línea' })}</span>
            <input
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              maxLength={120}
              placeholder={t(
                kind === 'bug'
                  ? { en: 'The share button does nothing on iPhone', es: 'El botón de compartir no hace nada en iPhone' }
                  : kind === 'idea'
                    ? { en: 'A mode where you guess the decal', es: 'Un modo para adivinar el decal' }
                    : { en: 'Rarity should be Import, not Exotic', es: 'La rareza debería ser Import, no Exotic' },
              )}
            />
          </label>
          <label className="hp-field hp-field--wide">
            <span>{t({ en: 'Details (optional)', es: 'Detalles (opcional)' })}</span>
            <textarea value={details} onChange={(e) => setDetails(e.target.value)} rows={4} maxLength={3000} />
          </label>

          {kind === 'bug' && (
            <div className="hp-field hp-field--wide">
              <label className="hp-check">
                <input type="checkbox" checked={withDiag} onChange={(e) => setWithDiag(e.target.checked)} />
                <span>
                  {t({
                    en: 'Attach these technical details (nothing else is sent):',
                    es: 'Adjuntar estos datos técnicos (no se envía nada más):',
                  })}
                </span>
              </label>
              {withDiag && <pre className="hp-pre">{diag}</pre>}
            </div>
          )}

          <div className="hp-form__foot">
            <button type="submit" className="btn btn--github">
              <GithubIcon size={18} /> {t({ en: 'Open on GitHub', es: 'Abrir en GitHub' })}
            </button>
            <p className="muted">
              {t({
                en: 'Opens GitHub in a new tab with everything filled in. Nothing is sent until you press “Create” there.',
                es: 'Abre GitHub en otra pestaña con todo rellenado. No se envía nada hasta que pulses «Create» allí.',
              })}
            </p>
          </div>
        </form>
      </HelpCard>

      <div className="hp-note" style={{ marginTop: 18 }}>
        <Info size={20} aria-hidden="true" />
        <p>
          {t({
            en: 'You need a free GitHub account to post an issue, and issues are public, so don’t include anything private. You can also browse ',
            es: 'Necesitas una cuenta gratuita de GitHub para publicar una issue, y las issues son públicas, así que no incluyas nada privado. También puedes ver las ',
          })}
          <ExtLink href={`${REPO}/issues`}>{t({ en: 'existing issues', es: 'issues que ya existen' })}</ExtLink>
          {t({ en: ' first: someone may have reported it already.', es: ': puede que alguien ya lo haya avisado.' })}
        </p>
      </div>
    </PageShell>
  );
}
