import { useState } from 'react';
import { Check, Copy, EyeOff, Lightbulb, MessageSquareShare, MonitorPlay, Radio, Shuffle, Swords, ZoomIn } from 'lucide-react';
import { useT } from '../lib/i18n';
import { useSettings } from '../lib/settings';
import { Spoiler } from './explore/Spoiler';
import { HelpCard, PageLink, TickList } from './HelpKit';
import { PageShell } from './PageShell';
import type { PageProps } from './registry';

const siteUrl = () => `${window.location.origin}${window.location.pathname}`;

export default function StreamersPage(_props: PageProps) {
  const t = useT();
  const { settings, setSettings } = useSettings();
  const on = settings.streamer;
  const [copied, setCopied] = useState<'site' | 'versus' | null>(null);

  const copy = async (which: 'site' | 'versus') => {
    const text =
      which === 'site'
        ? t({
            en: `Play today's Rocketdle, the daily Rocket League guessing game: ${siteUrl()}`,
            es: `Juega al Rocketdle de hoy, el juego diario de adivinar de Rocket League: ${siteUrl()}`,
          })
        : t({
            en: `Play Rocketdle against me and compare results: ${siteUrl()}#/versus`,
            es: `Juega a Rocketdle contra mí y comparad resultados: ${siteUrl()}#/versus`,
          });
    try {
      await navigator.clipboard.writeText(text);
      setCopied(which);
      window.setTimeout(() => setCopied(null), 2000);
    } catch {
      window.prompt(t({ en: 'Copy this for your chat:', es: 'Copia esto para tu chat:' }), text);
    }
  };

  return (
    <PageShell
      wide
      eyebrow={t({ en: 'Explore', es: 'Explorar' })}
      title={t({ en: 'For streamers', es: 'Para streamers' })}
      lead={t({
        en: 'Play Rocketdle live with your chat without spoiling the day for everyone watching.',
        es: 'Juega a Rocketdle en directo con tu chat sin destripar el día a quien te está viendo.',
      })}
    >
      <div className="hp-stack">
        <HelpCard
          icon={Radio}
          accent="orange"
          kicker={<span className={`hp-live ${on ? '' : 'hp-live--off'}`}>{on ? t({ en: 'On', es: 'Activado' }) : t({ en: 'Off', es: 'Desactivado' })}</span>}
          title={t({ en: 'Streamer mode', es: 'Modo streamer' })}
          index={0}
        >
          <button
            type="button"
            role="switch"
            aria-checked={on}
            className="hp-switch"
            onClick={() => setSettings({ ...settings, streamer: !on })}
          >
            <span className="hp-switch__text">
              <strong>
                {on
                  ? t({ en: 'Streamer mode is on', es: 'El modo streamer está activado' })
                  : t({ en: 'Turn on streamer mode', es: 'Activa el modo streamer' })}
              </strong>
              <small>
                {t({
                  en: 'Answers stay hidden until you click them. Saved on this device, change it any time here or in Settings.',
                  es: 'Las respuestas quedan ocultas hasta que hagas clic. Se guarda en este dispositivo; cámbialo cuando quieras aquí o en Ajustes.',
                })}
              </small>
            </span>
            <span className="hp-switch__track" aria-hidden="true">
              <span className="hp-switch__thumb">{on ? <EyeOff size={15} /> : <MonitorPlay size={15} />}</span>
            </span>
          </button>

          <div className="hp-grid" style={{ marginTop: 18 }}>
            <div>
              <h3>{t({ en: 'What it does', es: 'Qué hace' })}</h3>
              <TickList
                items={[
                  t({
                    en: 'Answers stay hidden behind a veil until you click them, for example yesterday’s answers.',
                    es: 'Las respuestas quedan tapadas hasta que hagas clic, por ejemplo las respuestas de ayer.',
                  }),
                  t({
                    en: 'Nothing else changes: same puzzles, same stats, same streak.',
                    es: 'No cambia nada más: mismos retos, mismas estadísticas, misma racha.',
                  }),
                ]}
              />
            </div>
            <div className="hp-try">
              <h3>{t({ en: 'Try it', es: 'Pruébalo' })}</h3>
              {on ? (
                <Spoiler resetKey="demo">
                  <span className="hp-demo-spoiler">
                    {t({ en: 'Example answer: Octane', es: 'Respuesta de ejemplo: Octane' })}
                  </span>
                </Spoiler>
              ) : (
                <span className="hp-demo-spoiler">
                  {t({
                    en: 'Turn the mode on to see how answers get hidden.',
                    es: 'Activa el modo para ver cómo se ocultan las respuestas.',
                  })}
                </span>
              )}
            </div>
          </div>
        </HelpCard>

        <div className="hp-grid hp-grid--pairs">
          <HelpCard icon={Shuffle} accent="blue" title={t({ en: 'Play practice on stream', es: 'Juega la práctica en directo' })} index={1}>
            <p>
              {t({
                en: 'Your viewers have the same daily puzzle as you. Play the daily off stream, and on stream use Practice: unlimited random rounds that never touch your streak, so chat can shout guesses freely.',
                es: 'Tus espectadores tienen el mismo reto diario que tú. Juega el diario fuera del directo y en directo usa la Práctica: rondas al azar sin límite que no tocan tu racha, así el chat puede gritar lo que quiera.',
              })}
            </p>
          </HelpCard>
          <HelpCard icon={MessageSquareShare} accent="orange" title={t({ en: 'Share without spoilers', es: 'Comparte sin spoilers' })} index={2}>
            <p>
              {t({
                en: 'The Share result text is only coloured squares and your turns, never the answer. Paste it in chat or Discord when you finish.',
                es: 'El texto de Compartir resultado son solo cuadrados de colores y tus turnos, nunca la respuesta. Pégalo en el chat o en Discord al terminar.',
              })}
            </p>
          </HelpCard>
          <HelpCard icon={ZoomIn} accent="blue" title={t({ en: 'Readable on a small player', es: 'Legible en un reproductor pequeño' })} index={3}>
            <p>
              {t({
                en: 'Viewers often watch in a small window. Zoom the browser to 125–150% (Ctrl/Cmd and +) so the guess table and clues stay readable. The layout adapts.',
                es: 'Mucha gente ve el directo en una ventana pequeña. Haz zoom en el navegador al 125–150 % (Ctrl/Cmd y +) para que la tabla y las pistas se lean bien. El diseño se adapta.',
              })}
            </p>
          </HelpCard>
          <HelpCard icon={Swords} accent="orange" title={t({ en: 'Challenge your chat', es: 'Reta a tu chat' })} index={4}>
            <p>
              {t({ en: 'Drop a ', es: 'Pon un enlace de ' })}
              <PageLink to="/versus">{t({ en: 'Versus friends', es: 'Versus amigos' })}</PageLink>
              {t({ en: ' link in chat, or set up a ', es: ' en el chat, o monta una ' })}
              <PageLink to="/match">{t({ en: 'private match', es: 'partida privada' })}</PageLink>
              {t({
                en: ' so everyone plays the same puzzle with you.',
                es: ' para que todo el mundo juegue el mismo reto contigo.',
              })}
            </p>
          </HelpCard>
        </div>

        <HelpCard icon={Lightbulb} accent="neutral" title={t({ en: 'Links for your chat', es: 'Enlaces para tu chat' })} index={5}>
          <p>
            {t({
              en: 'One click copies a ready-to-paste message with the link, for chat commands, panels or your stream description.',
              es: 'Un clic copia un mensaje listo para pegar con el enlace, para comandos del chat, paneles o la descripción del directo.',
            })}
          </p>
          <div className="hp-btn-row">
            <button type="button" className={`btn btn--primary btn--sm ${copied === 'site' ? 'is-done' : ''}`} onClick={() => copy('site')}>
              {copied === 'site' ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
              {copied === 'site' ? t({ en: 'Copied', es: 'Copiado' }) : t({ en: 'Copy the link for your chat', es: 'Copiar el enlace para tu chat' })}
            </button>
            <button type="button" className={`btn btn--ghost btn--sm ${copied === 'versus' ? 'is-done' : ''}`} onClick={() => copy('versus')}>
              {copied === 'versus' ? <Check size={16} aria-hidden="true" /> : <Swords size={16} aria-hidden="true" />}
              {copied === 'versus' ? t({ en: 'Copied', es: 'Copiado' }) : t({ en: 'Copy the Versus link', es: 'Copiar el enlace de Versus' })}
            </button>
          </div>
          <p className="muted" style={{ marginTop: 12 }} aria-live="polite">
            {copied ? t({ en: 'Copied to your clipboard.', es: 'Copiado al portapapeles.' }) : ' '}
          </p>
        </HelpCard>
      </div>
    </PageShell>
  );
}
