import { useState } from 'react';
import { Bell, Database, Globe, HardDrive, ShieldCheck, Trash2 } from 'lucide-react';
import { useT, type Text } from '../lib/i18n';
import { useSettings } from '../lib/settings';
import { collectProgress, STORAGE_PREFIX } from '../lib/transfer';
import { ExtLink, FactRow, HelpCard, PageLink } from './HelpKit';
import { PageShell } from './PageShell';
import type { PageProps } from './registry';

/** Every kind of key Rocketdle writes (names without the `rocketdle:v1:` prefix). Keep in sync when adding storage. */
const KEYS: { pattern: RegExp; label: string; what: Text }[] = [
  { pattern: /^settings$/, label: 'settings', what: { en: 'Your settings: language, theme, colourblind, reduce motion, reminders, streamer mode.', es: 'Tus ajustes: idioma, tema, daltónico, reducir movimiento, recordatorios, modo streamer.' } },
  { pattern: /^stats:[a-z]+$/, label: 'stats:<mode>', what: { en: 'Daily stats for a mode: played, solved, streaks, guess distribution.', es: 'Estadísticas diarias de un modo: jugados, resueltos, rachas, distribución de intentos.' } },
  { pattern: /^stats:[a-z]+-practice$/, label: 'stats:<mode>-practice', what: { en: 'The same, for practice rounds.', es: 'Lo mismo, para las rondas de práctica.' } },
  { pattern: /^[a-z]+:daily$/, label: '<mode>:daily', what: { en: 'Today’s turns, so you can close the tab and come back.', es: 'Los turnos de hoy, para que puedas cerrar la pestaña y volver.' } },
  { pattern: /^results:[a-z]+$/, label: 'results:<mode>', what: { en: 'One line per finished daily or past-day puzzle (solved, turns or score, time), for the streak calendar and your stats.', es: 'Una línea por reto diario o pasado terminado (resuelto, turnos o nota, hora), para el calendario de rachas y tus estadísticas.' } },
  { pattern: /^[a-z]+:archive:\d+$/, label: '<mode>:archive:<day>', what: { en: 'Your turns in a past day you played from the archive.', es: 'Tus turnos en un día anterior jugado desde el archivo.' } },
  { pattern: /^[a-z]+:match:.+$/, label: '<mode>:match:<code>', what: { en: 'Your turns in a private match.', es: 'Tus turnos en una partida privada.' } },
  { pattern: /^matches:recent$/, label: 'matches:recent', what: { en: 'The private matches you played recently, to find them again.', es: 'Las partidas privadas que has jugado hace poco, para volver a encontrarlas.' } },
  { pattern: /^rarer:best$/, label: 'rarer:best', what: { en: 'Your best Higher or Lower practice run.', es: 'Tu mejor racha de práctica en Más o menos.' } },
  { pattern: /^notify:lastDay$/, label: 'notify:lastDay', what: { en: 'The last day a reminder was shown, so open tabs don’t repeat it.', es: 'El último día que se mostró un recordatorio, para que las pestañas abiertas no lo repitan.' } },
  { pattern: /^seenHelp(:[a-z]+)?$/, label: 'seenHelp[:<mode>]', what: { en: 'Whether you’ve already seen the rules, so they only pop up once.', es: 'Si ya has visto las reglas, para que solo salgan una vez.' } },
];

const describe = (fullKey: string) => KEYS.find((k) => k.pattern.test(fullKey.slice(STORAGE_PREFIX.length)));

export default function PrivacyPage(_props: PageProps) {
  const t = useT();
  const { openDialog } = useSettings();
  const [onDevice, setOnDevice] = useState(() => Object.keys(collectProgress()).sort((a, b) => a.localeCompare(b)));
  const [confirm, setConfirm] = useState(false);

  const counts = new Map<string, number>();
  for (const k of onDevice) {
    const label = describe(k)?.label ?? t({ en: 'other', es: 'otro' });
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }

  const wipe = () => {
    try {
      for (const k of Object.keys(collectProgress())) localStorage.removeItem(k);
    } catch {
      /* storage blocked: nothing stored anyway */
    }
    setOnDevice([]);
    setConfirm(false);
    // Reload so the running app doesn't write the old settings straight back.
    window.setTimeout(() => window.location.reload(), 600);
  };

  return (
    <PageShell
      eyebrow={t({ en: 'Legal', es: 'Legal' })}
      title={t({ en: 'Privacy', es: 'Privacidad' })}
      lead={t({
        en: 'Rocketdle doesn’t know who you are and doesn’t want to. Here is exactly what is stored, where, and what other services see.',
        es: 'Rocketdle no sabe quién eres ni quiere saberlo. Aquí tienes exactamente qué se guarda, dónde y qué ven otros servicios.',
      })}
    >
      <FactRow
        facts={[
          { value: '0', label: t({ en: 'accounts', es: 'cuentas' }) },
          { value: '0', label: t({ en: 'cookies', es: 'cookies' }), accent: 'orange' },
          { value: '0', label: t({ en: 'analytics or trackers', es: 'analíticas o rastreadores' }) },
          { value: '0', label: t({ en: 'ads', es: 'anuncios' }), accent: 'orange' },
        ]}
      />

      <div className="hp-stack">
        <HelpCard
          icon={HardDrive}
          accent="blue"
          kicker={t({ en: 'On your device', es: 'En tu dispositivo' })}
          title={t({ en: 'What is stored', es: 'Qué se guarda' })}
          index={0}
        >
          <p>
            {t({
              en: 'Your progress is saved in your browser’s local storage, under keys that start with ',
              es: 'Tu progreso se guarda en el almacenamiento local de tu navegador, con claves que empiezan por ',
            })}
            <code>{STORAGE_PREFIX}</code>
            {t({
              en: '. It never leaves your device unless you copy it yourself from ',
              es: '. Nunca sale de tu dispositivo salvo que tú lo copies desde ',
            })}
            <PageLink to="/save">{t({ en: 'Save & transfer', es: 'Guardar y transferir' })}</PageLink>.
          </p>
          <ul className="hp-rows">
            {KEYS.map((k) => (
              <li key={k.label}>
                <span className="hp-rows__k">
                  <code>{k.label}</code>
                </span>
                <span className="hp-rows__v">
                  {t(k.what)}
                  {counts.get(k.label) ? (
                    <small>
                      {t({
                        en: `${counts.get(k.label)} on this device now`,
                        es: `${counts.get(k.label)} en este dispositivo ahora`,
                      })}
                    </small>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
          <p className="muted" style={{ marginTop: 12 }}>
            {t({
              en: `<mode> is classic, silhouette, explosion or rarer. Right now this device holds ${onDevice.length} Rocketdle ${onDevice.length === 1 ? 'entry' : 'entries'}.`,
              es: `<mode> es classic, silhouette, explosion o rarer. Ahora mismo este dispositivo tiene ${onDevice.length} ${onDevice.length === 1 ? 'dato' : 'datos'} de Rocketdle.`,
            })}
          </p>
        </HelpCard>

        <HelpCard
          icon={Trash2}
          accent="orange"
          kicker={t({ en: 'Your call', es: 'Tú decides' })}
          title={t({ en: 'How to delete it', es: 'Cómo borrarlo' })}
          index={1}
        >
          <ul className="hp-ticks">
            <li>
              {t({ en: 'Only the stats: ', es: 'Solo las estadísticas: ' })}
              <button type="button" className="hp-inline-btn" onClick={() => openDialog('settings')}>
                {t({ en: 'Settings → Reset statistics', es: 'Ajustes → Reiniciar estadísticas' })}
              </button>
              .
            </li>
            <li>
              {t({
                en: 'Everything: use the button below, or clear this site’s data in your browser settings.',
                es: 'Todo: usa el botón de abajo o borra los datos de este sitio en los ajustes del navegador.',
              })}
            </li>
            <li>
              {t({ en: 'Want a backup first? Download it from ', es: '¿Quieres una copia antes? Descárgala en ' })}
              <PageLink to="/save">{t({ en: 'Save & transfer', es: 'Guardar y transferir' })}</PageLink>.
            </li>
          </ul>
          {confirm ? (
            <div className="hp-confirm" role="alertdialog" aria-labelledby="privacy-wipe">
              <p id="privacy-wipe">
                {t({
                  en: 'Delete all Rocketdle data on this device? Stats, streaks, today’s turns and settings will be gone.',
                  es: '¿Borrar todos los datos de Rocketdle de este dispositivo? Se perderán estadísticas, rachas, turnos de hoy y ajustes.',
                })}
              </p>
              <div className="hp-btn-row">
                <button type="button" className="btn btn--danger btn--sm" onClick={wipe}>
                  {t({ en: 'Yes, delete everything', es: 'Sí, borrarlo todo' })}
                </button>
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => setConfirm(false)}>
                  {t({ en: 'Cancel', es: 'Cancelar' })}
                </button>
              </div>
            </div>
          ) : (
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setConfirm(true)} disabled={onDevice.length === 0}>
              <Trash2 size={16} aria-hidden="true" />
              {onDevice.length === 0
                ? t({ en: 'Nothing stored on this device', es: 'No hay nada guardado en este dispositivo' })
                : t({ en: 'Delete all Rocketdle data', es: 'Borrar todos los datos de Rocketdle' })}
            </button>
          )}
        </HelpCard>

        <HelpCard
          icon={Globe}
          accent="blue"
          kicker={t({ en: 'Other services', es: 'Otros servicios' })}
          title={t({ en: 'Requests to third parties', es: 'Peticiones a terceros' })}
          index={2}
        >
          <p>
            {t({
              en: 'Like any website, loading Rocketdle means your browser sends your IP address and browser details to the servers it fetches from. These are the only ones:',
              es: 'Como en cualquier web, al cargar Rocketdle tu navegador envía tu dirección IP y los datos del navegador a los servidores de los que descarga cosas. Estos son los únicos:',
            })}
          </p>
          <ul className="hp-rows">
            <li>
              <span className="hp-rows__k">GitHub Pages</span>
              <span className="hp-rows__v">
                {t({
                  en: 'Hosts the site and every item picture. GitHub may keep access logs (including IP addresses) for security.',
                  es: 'Aloja la web y todas las imágenes de objetos. GitHub puede guardar registros de acceso (con direcciones IP) por seguridad.',
                })}{' '}
                <ExtLink href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">
                  {t({ en: 'GitHub privacy statement', es: 'Política de privacidad de GitHub' })}
                </ExtLink>
              </span>
            </li>
            <li>
              <span className="hp-rows__k">Google Fonts</span>
              <span className="hp-rows__v">
                {t({
                  en: 'The Chakra Petch and Barlow fonts load from fonts.googleapis.com and fonts.gstatic.com.',
                  es: 'Las fuentes Chakra Petch y Barlow se cargan desde fonts.googleapis.com y fonts.gstatic.com.',
                })}{' '}
                <ExtLink href="https://developers.google.com/fonts/faq/privacy">{t({ en: 'Google Fonts privacy', es: 'Privacidad de Google Fonts' })}</ExtLink>
              </span>
            </li>
            <li>
              <span className="hp-rows__k">{t({ en: 'GitHub avatar', es: 'Avatar de GitHub' })}</span>
              <span className="hp-rows__v">
                {t({
                  en: 'The maker’s profile picture (on the home screen and the About page) loads from github.com, which serves it from avatars.githubusercontent.com.',
                  es: 'La foto de perfil del autor (en la portada y en Acerca de) se carga desde github.com, que la sirve desde avatars.githubusercontent.com.',
                })}
              </span>
            </li>
          </ul>
          <p className="muted" style={{ marginTop: 12 }}>
            {t({
              en: 'Links to GitHub, the wiki and other sites only send anything when you click them. The feedback page builds the issue in your browser; nothing is sent until you post it on GitHub yourself.',
              es: 'Los enlaces a GitHub, la wiki y otras webs solo envían algo cuando haces clic. La página de sugerencias prepara la issue en tu navegador; no se envía nada hasta que tú la publicas en GitHub.',
            })}
          </p>
        </HelpCard>

        <div className="hp-grid hp-grid--2">
          <HelpCard icon={Bell} accent="neutral" title={t({ en: 'Notifications', es: 'Notificaciones' })} index={3}>
            <p>
              {t({
                en: 'Daily reminders are off unless you turn them on. They are created by the page itself on your device while Rocketdle is open: there is no push service, and no server knows you turned them on.',
                es: 'Los recordatorios diarios están apagados salvo que los actives. Los crea la propia página en tu dispositivo mientras Rocketdle está abierto: no hay servicio push y ningún servidor sabe que los has activado.',
              })}
            </p>
          </HelpCard>
          <HelpCard icon={ShieldCheck} accent="neutral" title={t({ en: 'Your rights and changes', es: 'Tus derechos y cambios' })} index={4}>
            <p>
              {t({
                en: 'Since nothing personal is collected, there’s nothing to request, correct or export beyond what you already control on this page. If this ever changes, this page will say so first.',
                es: 'Como no se recoge nada personal, no hay nada que solicitar, corregir o exportar más allá de lo que ya controlas en esta página. Si esto cambia algún día, esta página lo dirá primero.',
              })}
            </p>
          </HelpCard>
        </div>
      </div>

      <p className="hp-meta">
        <Database size={12} aria-hidden="true" style={{ verticalAlign: '-1px' }} />{' '}
        {t({ en: 'Last updated: 17 December 2026', es: 'Última actualización: 17 de diciembre de 2026' })}
      </p>
    </PageShell>
  );
}
