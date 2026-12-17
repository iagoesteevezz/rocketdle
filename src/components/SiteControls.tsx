import { useEffect, useId, useState } from 'react';
import { Bell, BellOff, Check, ChevronDown, Languages } from 'lucide-react';
import { LANGS, useT, type Text } from '../lib/i18n';
import { notifySupport, requestNotify, type NotifySupport } from '../lib/notify';
import { useSettings } from '../lib/settings';
import type { Lang, ThemeId } from '../lib/storage';
import './site-footer.css';

/**
 * Site-wide controls shared by the footer and the settings dialog: language, theme and the
 * daily-puzzle notification switch. All of them write straight to settings.
 */

export const THEMES: { id: ThemeId; name: Text; note: Text }[] = [
  { id: 'arena', name: { en: 'Arena', es: 'Arena' }, note: { en: 'Blue vs orange', es: 'Azul y naranja' } },
  {
    id: 'champion',
    name: { en: 'Champion', es: 'Campeón' },
    note: { en: 'Gold and white', es: 'Oro y blanco' },
  },
  { id: 'neon', name: { en: 'Neon', es: 'Neón' }, note: { en: 'Magenta and cyan', es: 'Magenta y cian' } },
];

export function LangSelect({ compact = false }: { compact?: boolean }) {
  const { settings, setSettings } = useSettings();
  const t = useT();
  const id = useId();
  return (
    <div className={`lang-select${compact ? ' lang-select--compact' : ''}`}>
      <label htmlFor={id} className={compact ? 'sr-only' : 'ctl-label'}>
        {t({ en: 'Language', es: 'Idioma' })}
      </label>
      <div className="lang-select__box">
        <Languages size={16} aria-hidden="true" />
        <select
          id={id}
          value={settings.lang}
          onChange={(e) => setSettings({ ...settings, lang: e.target.value as Lang })}
        >
          {LANGS.map((l) => (
            <option key={l.id} value={l.id} lang={l.id}>
              {l.label}
            </option>
          ))}
        </select>
        <ChevronDown size={16} aria-hidden="true" className="lang-select__chev" />
      </div>
    </div>
  );
}

export function ThemePills({ showNotes = false }: { showNotes?: boolean }) {
  const { settings, setSettings } = useSettings();
  const t = useT();
  return (
    <div className="theme-pills" role="radiogroup" aria-label={t({ en: 'Theme', es: 'Tema' })}>
      {THEMES.map((th) => {
        const on = settings.theme === th.id;
        return (
          <button
            key={th.id}
            type="button"
            role="radio"
            aria-checked={on}
            className={`theme-pill theme-pill--${th.id}${on ? ' is-on' : ''}`}
            onClick={() => setSettings({ ...settings, theme: th.id })}
            title={t(th.note)}
          >
            <i className="theme-pill__swatch" aria-hidden="true" />
            <span className="theme-pill__text">
              <span className="theme-pill__name">{t(th.name)}</span>
              {showNotes && <small>{t(th.note)}</small>}
            </span>
            {on && <Check size={14} className="theme-pill__check" aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  );
}

const SUPPORT_REASON: Partial<Record<NotifySupport, Text>> = {
  unsupported: { en: 'This browser has no notifications.', es: 'Este navegador no admite notificaciones.' },
  insecure: { en: 'Notifications need the https:// site.', es: 'Las notificaciones necesitan la web en https://.' },
  denied: {
    en: 'Blocked in your browser. Allow them in the site settings to turn this on.',
    es: 'Bloqueadas en tu navegador. Permítelas en los ajustes del sitio para activarlas.',
  },
};

/** Notification switch with honest states: unsupported / blocked / on / off. */
export function NotifySwitch({ withHint = true }: { withHint?: boolean }) {
  const { settings, setSettings } = useSettings();
  const t = useT();
  const [support, setSupport] = useState<NotifySupport>(() => notifySupport());
  const [busy, setBusy] = useState(false);
  const hintId = useId();

  // Permission can change in the browser UI while the page is open.
  useEffect(() => {
    const sync = () => setSupport(notifySupport());
    window.addEventListener('focus', sync);
    return () => window.removeEventListener('focus', sync);
  }, []);

  const blocked = support === 'unsupported' || support === 'insecure' || support === 'denied';
  const on = settings.notify && support === 'granted';
  const reason = SUPPORT_REASON[support];

  const toggle = async () => {
    if (on) return setSettings({ ...settings, notify: false });
    setBusy(true);
    const ok = support === 'granted' || (await requestNotify());
    setBusy(false);
    setSupport(notifySupport());
    if (ok) setSettings({ ...settings, notify: true });
  };

  return (
    <div className="notify">
      <button
        type="button"
        role="switch"
        aria-checked={on}
        className={`notify__switch${on ? ' is-on' : ''}`}
        disabled={blocked || busy}
        onClick={toggle}
        aria-describedby={withHint ? hintId : undefined}
      >
        {on ? <Bell size={16} aria-hidden="true" /> : <BellOff size={16} aria-hidden="true" />}
        <span className="notify__label">
          {on
            ? t({ en: 'Daily reminder on', es: 'Aviso diario activado' })
            : t({ en: 'Remind me at 00:00 UTC', es: 'Avísame a las 00:00 UTC' })}
        </span>
        <i className="notify__track" aria-hidden="true" />
      </button>
      {withHint && (
        <small id={hintId} className={`notify__hint${blocked ? ' is-warn' : ''}`}>
          {blocked && reason
            ? t(reason)
            : t({ en: 'Works while Rocketdle is open in a tab.', es: 'Funciona mientras tengas Rocketdle abierto en una pestaña.' })}
        </small>
      )}
    </div>
  );
}
