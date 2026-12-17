import { useState } from 'react';
import { Modal } from './Modal';
import { liveStreak, loadStats, saveStats, EMPTY_STATS, type Settings } from '../lib/storage';
import { utcDayNumber } from '../lib/seed';
import { modeById, MODES } from '../modes/registry';
import { useLang, useT } from '../lib/i18n';
import { LangSelect, NotifySwitch, ThemePills } from './SiteControls';

export function HelpModal({ open, onClose, modeId = 'classic' }: { open: boolean; onClose: () => void; modeId?: string }) {
  const t = useT();
  const lang = useLang();
  const mode = modeById(modeId);
  const footer = t({
    en: 'A new puzzle starts every day at 00:00 UTC. Rocketdle is a fan project and is not affiliated with Psyonix or Epic Games.',
    es: 'Cada día a las 00:00 UTC empieza un reto nuevo. Rocketdle es un proyecto fan y no está afiliado a Psyonix ni a Epic Games.',
  });
  if (mode && mode.id !== 'classic' && mode.rules.length) {
    const others = MODES.filter((m) => m.status === 'live' && m.id !== mode.id)
      .map((m) => t(m.name))
      .join(', ');
    return (
      <Modal open={open} onClose={onClose} title={t({ en: `How to play · ${mode.title}`, es: `Cómo se juega · ${t(mode.name)}` })}>
        <div className="prose">
          <ul>
            {mode.rules.map((r) => (
              <li key={r.en}>{t(r)}</li>
            ))}
          </ul>
          <p>
            {t({
              en: 'Every mode has a Daily puzzle, the same for everyone, and an unlimited Practice mode that never touches your streak.',
              es: 'Cada modo tiene un reto Diario, el mismo para todos, y un modo Práctica ilimitado que nunca toca tu racha.',
            })}
          </p>
          <p className="muted">
            {t({ en: `Other modes: ${others}.`, es: `Otros modos: ${others}.` })} {footer}
          </p>
        </div>
      </Modal>
    );
  }
  return (
    <Modal open={open} onClose={onClose} title={t({ en: 'How to play · Classic', es: 'Cómo se juega · Clásico' })}>
      <div className="prose">
        {lang === 'en' ? (
          <p>
            Guess the secret <strong>Rocket League item</strong>. Every guess reveals how its attributes compare with the
            answer. You have <strong>8 guesses</strong>; run out and the answer is revealed and your streak resets.
          </p>
        ) : (
          <p>
            Adivina el <strong>objeto secreto de Rocket League</strong>. Cada intento muestra cómo se comparan sus atributos
            con la respuesta. Tienes <strong>8 intentos</strong>; si se acaban, se revela la respuesta y tu racha vuelve a cero.
          </p>
        )}
        <ul className="help-legend">
          <li>
            <i className="swatch swatch--correct" /> <strong>{t({ en: 'Exact', es: 'Exacto' })}</strong>{' '}
            {t({ en: '— same value as the secret item.', es: '— el mismo valor que el objeto secreto.' })}
          </li>
          <li>
            <i className="swatch swatch--partial" /> <strong>{t({ en: 'Close', es: 'Cerca' })}</strong>{' '}
            {t({
              en: '— same family (e.g. Body vs Wheels, Crate vs Rocket Pass… see the column tooltips), one rarity tier away, or released one year / one season apart.',
              es: '— misma familia (p. ej. Coche y Ruedas, Caja y Rocket Pass… mira la ayuda de cada columna), a un nivel de rareza, o salido con un año / una temporada de diferencia.',
            })}
          </li>
          <li>
            <i className="swatch swatch--wrong" /> <strong>{t({ en: 'No match.', es: 'Sin coincidencia.' })}</strong>
          </li>
          <li>
            <strong>↑ / ↓</strong>{' '}
            {t({
              en: 'on Rarity, Year and Season point towards the secret: ↑ = rarer / newer.',
              es: 'en Rareza, Año y Temporada apuntan hacia el secreto: ↑ = más raro / más nuevo.',
            })}
          </li>
        </ul>
        {lang === 'en' ? (
          <p>
            Hover or focus a column header for details. Clues unlock after 3 and 6 guesses. No idea? Press <strong>Skip this guess</strong> to use up
            a turn without naming an item, so the clues come sooner.
          </p>
        ) : (
          <p>
            Pasa el ratón o enfoca la cabecera de una columna para ver los detalles. Las pistas se desbloquean tras 3 y 6 intentos. ¿Ni idea? Pulsa{' '}
            <strong>Saltar este intento</strong> para gastar un turno sin decir ningún objeto, y así las pistas llegan antes.
          </p>
        )}
        <h3>{t({ en: 'Shortcuts', es: 'Atajos' })}</h3>
        <ul>
          <li>
            <kbd>/</kbd> {t({ en: 'focus the search', es: 'ir al buscador' })}
          </li>
          <li>
            <kbd>↑</kbd> <kbd>↓</kbd> {t({ en: 'move through suggestions,', es: 'moverte por las sugerencias,' })} <kbd>Enter</kbd>{' '}
            {t({ en: 'to guess', es: 'para adivinar' })}
          </li>
          <li>
            <kbd>Esc</kbd> {t({ en: 'close suggestions or dialogs', es: 'cerrar sugerencias o ventanas' })}
          </li>
        </ul>
        <p className="muted">{footer}</p>
      </div>
    </Modal>
  );
}

export function StatsModal({ open, onClose, modeId = 'classic' }: { open: boolean; onClose: () => void; modeId?: string }) {
  const t = useT();
  const lang = useLang();
  const mode = modeById(modeId) ?? MODES[0]!;
  const byScore = mode.resultLabel === 'score';
  const stats = loadStats(mode.id);
  const today = utcDayNumber();
  const buckets = Object.entries(stats.distribution)
    .map(([k, v]) => [Number(k), v] as const)
    .sort((a, b) => a[0] - b[0]);
  const max = Math.max(1, ...buckets.map(([, v]) => v));
  const avg = stats.wins ? (stats.totalGuesses / stats.wins).toLocaleString(lang === 'es' ? 'es-ES' : 'en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : '–';

  return (
    <Modal open={open} onClose={onClose} title={t({ en: `Statistics · ${mode.title}`, es: `Estadísticas · ${t(mode.name)}` })}>
      <dl className="stat-grid">
        <div>
          <dd>{stats.played}</dd>
          <dt>{t({ en: 'Played', es: 'Jugadas' })}</dt>
        </div>
        <div>
          <dd>{stats.wins}</dd>
          <dt>{byScore ? t({ en: 'Finished', es: 'Acabadas' }) : t({ en: 'Solved', es: 'Resueltas' })}</dt>
        </div>
        <div>
          <dd>{avg}</dd>
          <dt>{byScore ? t({ en: 'Avg. score', es: 'Nota media' }) : t({ en: 'Avg. guesses', es: 'Media' })}</dt>
        </div>
        <div>
          <dd>{liveStreak(stats, today)}</dd>
          <dt>{t({ en: 'Streak', es: 'Racha' })}</dt>
        </div>
        <div>
          <dd>{stats.maxStreak}</dd>
          <dt>{t({ en: 'Best streak', es: 'Mejor racha' })}</dt>
        </div>
      </dl>
      <h3 className="dist-title">
        {byScore ? t({ en: 'Score distribution', es: 'Distribución de notas' }) : t({ en: 'Guess distribution', es: 'Distribución de intentos' })}
      </h3>
      {buckets.length === 0 ? (
        <p className="muted">
          {t({
            en: `Finish your first daily ${mode.title} puzzle to see your distribution.`,
            es: `Termina tu primer reto diario de ${t(mode.name)} para ver tu distribución.`,
          })}
        </p>
      ) : (
        <ol className="dist">
          {buckets.map(([guesses, count]) => (
            <li key={guesses}>
              <span className="dist__label">{guesses}</span>
              <span className="dist__bar" style={{ width: `${Math.max(8, (count / max) * 100)}%` }}>
                {count}
              </span>
            </li>
          ))}
        </ol>
      )}
    </Modal>
  );
}

export function SettingsModal({
  open,
  onClose,
  settings,
  onChange,
}: {
  open: boolean;
  onClose: () => void;
  settings: Settings;
  onChange: (s: Settings) => void;
}) {
  const [confirmReset, setConfirmReset] = useState(false);
  const t = useT();
  return (
    <Modal open={open} onClose={onClose} title={t({ en: 'Settings', es: 'Ajustes' })}>
      <div className="settings">
        <section className="settings__group">
          <h3 className="settings__head">{t({ en: 'Language', es: 'Idioma' })}</h3>
          <LangSelect compact />
        </section>
        <section className="settings__group">
          <h3 className="settings__head">{t({ en: 'Theme', es: 'Tema' })}</h3>
          <ThemePills showNotes />
        </section>
        <section className="settings__group">
          <h3 className="settings__head">{t({ en: 'Notifications', es: 'Notificaciones' })}</h3>
          <p className="settings__note">
            {t({
              en: 'A heads-up when the new daily puzzles go live at 00:00 UTC.',
              es: 'Un aviso cuando salen los nuevos retos diarios, a las 00:00 UTC.',
            })}
          </p>
          <NotifySwitch />
        </section>
        <section className="settings__group settings__group--toggles">
          <h3 className="settings__head">{t({ en: 'Display', es: 'Pantalla' })}</h3>
          <label className="toggle">
            <span>
              <strong>{t({ en: 'Colorblind mode', es: 'Modo daltónico' })}</strong>
              <small>{t({ en: 'Orange / blue instead of green / yellow', es: 'Naranja / azul en vez de verde / amarillo' })}</small>
            </span>
            <input
              type="checkbox"
              checked={settings.colorblind}
              onChange={(e) => onChange({ ...settings, colorblind: e.target.checked })}
            />
          </label>
          <label className="toggle">
            <span>
              <strong>{t({ en: 'Reduce motion', es: 'Reducir animaciones' })}</strong>
              <small>{t({ en: 'Skip the tile flip animations', es: 'Sin las animaciones de giro de las casillas' })}</small>
            </span>
            <input
              type="checkbox"
              checked={settings.reduceMotion}
              onChange={(e) => onChange({ ...settings, reduceMotion: e.target.checked })}
            />
          </label>
          <label className="toggle">
            <span>
              <strong>{t({ en: 'Streamer mode', es: 'Modo streamer' })}</strong>
              <small>
                {t({
                  en: "Hide answers until you click them, so chat can't see spoilers",
                  es: 'Oculta las respuestas hasta que hagas clic, para que el chat no vea spoilers',
                })}
              </small>
            </span>
            <input
              type="checkbox"
              checked={settings.streamer}
              onChange={(e) => onChange({ ...settings, streamer: e.target.checked })}
            />
          </label>
        </section>
        <div className="settings__danger">
          {confirmReset ? (
            <>
              <span>{t({ en: 'Erase the stats of every mode?', es: '¿Borrar las estadísticas de todos los modos?' })}</span>
              <button
                className="btn btn--danger"
                onClick={() => {
                  for (const m of MODES) {
                    saveStats(m.id, EMPTY_STATS);
                    saveStats(`${m.id}-practice`, EMPTY_STATS);
                  }
                  setConfirmReset(false);
                }}
              >
                {t({ en: 'Yes, reset', es: 'Sí, borrar' })}
              </button>
              <button className="btn btn--ghost" onClick={() => setConfirmReset(false)}>
                {t({ en: 'Cancel', es: 'Cancelar' })}
              </button>
            </>
          ) : (
            <button className="btn btn--ghost" onClick={() => setConfirmReset(true)}>
              {t({ en: 'Reset statistics', es: 'Reiniciar estadísticas' })}
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
