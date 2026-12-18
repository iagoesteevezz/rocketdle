import type { CSSProperties } from 'react';
import { CalendarDays, Flame, Keyboard, Play, Shuffle, Sparkles, Timer } from 'lucide-react';
import { Countdown } from '../components/Countdown';
import { useT, type Text } from '../lib/i18n';
import { MODES, type ModeDef } from '../modes/registry';
import { HINT_AT, MAX_GUESSES } from '../modes/shared/rules';
import { MODE_NAME } from './explore/labels';
import { FactRow, HelpCard, JumpNav, PageLink, TickList } from './HelpKit';
import { PageShell } from './PageShell';
import type { PageProps } from './registry';
import { url } from '../lib/urls';

const TAGLINE: Record<string, Text> = {
  classic: { en: 'Guess the item from its attributes', es: 'Adivina el objeto por sus atributos' },
  silhouette: { en: 'Name the car body from its shadow', es: 'Adivina el coche por su silueta' },
  explosion: { en: 'Name the explosion from a zoomed-in frame', es: 'Adivina la explosión desde un plano muy cerrado' },
  rarer: { en: 'Two items, pick the rarer one', es: 'Dos objetos: elige el más raro' },
};

/** Classic's seven columns, in table order (see src/modes/classic/compare.ts). */
const COLUMNS: { name: Text; what: Text }[] = [
  {
    name: { en: 'Type', es: 'Tipo' },
    what: {
      en: 'Item slot. Yellow = same family: car parts (Body, Decal, Wheels), effects (Boost, Trail, Goal Explosion) or attachments (Topper, Antenna).',
      es: 'Ranura del objeto. Amarillo = misma familia: piezas del coche (Body, Decal, Wheels), efectos (Boost, Trail, Goal Explosion) o accesorios (Topper, Antenna).',
    },
  },
  {
    name: { en: 'Rarity', es: 'Rareza' },
    what: {
      en: 'Common → Uncommon → Rare → Very Rare → Import → Exotic → Black Market → Limited. Yellow = one tier away.',
      es: 'Common → Uncommon → Rare → Very Rare → Import → Exotic → Black Market → Limited. Amarillo = a un nivel.',
    },
  },
  {
    name: { en: 'Year', es: 'Año' },
    what: { en: 'Release year. Yellow = one year away.', es: 'Año de salida. Amarillo = a un año.' },
  },
  {
    name: { en: 'Season', es: 'Temporada' },
    what: {
      en: 'Launch, Legacy 1–14 (2015–2020), then Season 1 onwards (free to play). Yellow = one season away.',
      es: 'Launch, Legacy 1–14 (2015–2020) y después Season 1 en adelante (free to play). Amarillo = a una temporada.',
    },
  },
  {
    name: { en: 'Origin', es: 'Origen' },
    what: {
      en: 'How it first entered the game. Yellow = same family: free (Starter), loot (Crate, Blueprint), purchase (Item Shop, DLC) or earned (Rocket Pass, Event, Reward).',
      es: 'Cómo llegó al juego por primera vez. Amarillo = misma familia: gratis (Starter), botín (Crate, Blueprint), compra (Item Shop, DLC) o ganado (Rocket Pass, evento, recompensa).',
    },
  },
  {
    name: { en: 'Paintable', es: 'Pintable' },
    what: { en: 'Whether it can come in painted variants.', es: 'Si puede salir en variantes pintadas.' },
  },
  {
    name: { en: 'Tradable', es: 'Intercambiable' },
    what: {
      en: 'Whether it could be traded between players (before trading was retired).',
      es: 'Si se podía intercambiar entre jugadores (antes de que se retirase el trading).',
    },
  },
];

export default function HowToPlayPage(_props: PageProps) {
  const t = useT();
  const live = MODES.filter((m) => m.status === 'live');
  const mode = (id: string) => live.find((m) => m.id === id);

  const playActions = (m: ModeDef) => (
    <>
      <a className="btn btn--primary btn--sm" href={url(`/${m.id}`)}>
        <Play size={15} fill="currentColor" aria-hidden="true" /> {t({ en: 'Play daily', es: 'Jugar el diario' })}
      </a>
      <a className="btn btn--ghost btn--sm" href={url(`/${m.id}/practice`)}>
        <Shuffle size={15} aria-hidden="true" /> {t({ en: 'Practice', es: 'Práctica' })}
      </a>
    </>
  );

  const modeCard = (id: string, index: number, body: React.ReactNode) => {
    const m = mode(id);
    if (!m) return null;
    return (
      <HelpCard
        id={`mode-${m.id}`}
        icon={m.icon}
        accent={m.accent}
        kicker={TAGLINE[m.id] ? t(TAGLINE[m.id]!) : m.tagline}
        title={MODE_NAME[m.id] ? t(MODE_NAME[m.id]!) : m.title}
        index={index}
        action={playActions(m)}
      >
        {body}
      </HelpCard>
    );
  };

  const hint = (at: number, what: string, fill = 1) => (
    <div className="hp-hint" style={{ '--fill': `${fill * 100}%` } as CSSProperties}>
      <span className="hp-hint__at">{t({ en: `After ${at} guesses`, es: `Tras ${at} intentos` })}</span>
      <span className="hp-hint__what">{what}</span>
    </div>
  );

  const skipLine = t({
    en: `No idea? **Skip this guess** uses up a turn without naming anything, so the hints arrive sooner.`,
    es: `¿Ni idea? **Saltar este intento** gasta un turno sin decir nada, así las pistas llegan antes.`,
  });
  const bold = (s: string) => s.split('**').map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part));

  return (
    <PageShell
      wide
      eyebrow={t({ en: 'Help', es: 'Ayuda' })}
      title={t({ en: 'How to play', es: 'Cómo se juega' })}
      lead={t({
        en: `${live.length} daily Rocket League puzzles built from real items. Every mode resets at 00:00 UTC and everyone gets the same puzzle.`,
        es: `${live.length} retos diarios de Rocket League con objetos reales. Todos los modos cambian a las 00:00 UTC y todo el mundo tiene el mismo reto.`,
      })}
    >
      <JumpNav
        label={t({ en: 'Jump to a section', es: 'Ir a una sección' })}
        items={[
          ...live.map((m) => ({ id: `mode-${m.id}`, label: MODE_NAME[m.id] ? t(MODE_NAME[m.id]!) : m.title, icon: m.icon, accent: m.accent })),
          { id: 'daily', label: t({ en: 'Daily & practice', es: 'Diario y práctica' }), icon: CalendarDays, accent: 'neutral' as const },
          { id: 'keys', label: t({ en: 'Shortcuts', es: 'Atajos' }), icon: Keyboard, accent: 'neutral' as const },
        ]}
      />

      <FactRow
        facts={[
          { value: MAX_GUESSES, label: t({ en: 'turns in every guess mode', es: 'turnos en cada modo de adivinar' }) },
          {
            value: `${HINT_AT[0]} · ${HINT_AT[1]}`,
            label: t({ en: 'hints unlock after these turns', es: 'las pistas se abren tras estos turnos' }),
            accent: 'orange',
          },
          { value: 10, label: t({ en: 'daily Higher or Lower matchups', es: 'duelos diarios en Más o menos' }) },
          {
            value: <Countdown />,
            label: t({ en: 'until the next puzzles (00:00 UTC)', es: 'para los próximos retos (00:00 UTC)' }),
            accent: 'orange',
          },
        ]}
      />

      <div className="hp-stack">
        {modeCard(
          'classic',
          0,
          <>
            <p>
              {t({
                en: `Type any Rocket League item and pick it from the list. Each guess becomes a row that compares it with the secret item, column by column. You have ${MAX_GUESSES} turns; run out and the answer is revealed.`,
                es: `Escribe cualquier objeto de Rocket League y elígelo de la lista. Cada intento es una fila que lo compara con el objeto secreto, columna a columna. Tienes ${MAX_GUESSES} turnos; si se acaban, se muestra la respuesta.`,
              })}
            </p>
            <h3>{t({ en: 'Colours', es: 'Colores' })}</h3>
            <ul className="hp-legend">
              <li>
                <span className="hp-tile hp-tile--correct" aria-hidden="true" />
                <span>
                  <strong>{t({ en: 'Exact.', es: 'Exacto.' })}</strong>{' '}
                  {t({ en: 'Same value as the secret item.', es: 'El mismo valor que el objeto secreto.' })}
                </span>
              </li>
              <li>
                <span className="hp-tile hp-tile--partial" aria-hidden="true" />
                <span>
                  <strong>{t({ en: 'Close.', es: 'Cerca.' })}</strong>{' '}
                  {t({
                    en: 'Same family, one rarity tier away, or released one year / one season apart.',
                    es: 'Misma familia, a un nivel de rareza, o salió con un año / una temporada de diferencia.',
                  })}
                </span>
              </li>
              <li>
                <span className="hp-tile hp-tile--wrong" aria-hidden="true" />
                <span>
                  <strong>{t({ en: 'No match.', es: 'No coincide.' })}</strong>
                </span>
              </li>
              <li>
                <span className="hp-tile hp-tile--unknown" aria-hidden="true">?</span>
                <span>
                  {t({
                    en: 'One of the two items has no data for that column, so it gives no hint either way.',
                    es: 'Uno de los dos objetos no tiene datos en esa columna, así que no da pista en ningún sentido.',
                  })}
                </span>
              </li>
              <li>
                <span className="hp-tile hp-tile--wrong" aria-hidden="true">↑↓</span>
                <span>
                  {t({
                    en: 'On Rarity, Year and Season the arrow points towards the secret: ↑ = rarer / newer, ↓ = less rare / older.',
                    es: 'En Rareza, Año y Temporada la flecha apunta hacia el secreto: ↑ = más raro / más nuevo, ↓ = menos raro / más antiguo.',
                  })}
                </span>
              </li>
            </ul>
            <p className="muted">
              {t({
                en: 'Colourblind mode in the settings swaps green / yellow for orange / blue. These swatches follow it.',
                es: 'El modo daltónico de los ajustes cambia verde / amarillo por naranja / azul. Estas muestras lo siguen.',
              })}
            </p>
            <h3>{t({ en: 'The columns', es: 'Las columnas' })}</h3>
            <ul className="hp-columns">
              {COLUMNS.map((c) => (
                <li key={c.name.en}>
                  <b>{t(c.name)}</b>
                  {t(c.what)}
                </li>
              ))}
            </ul>
            <p className="muted">
              {t({
                en: 'In the game, hover or focus a column header for the same details.',
                es: 'En el juego, pasa el ratón o el foco por la cabecera de una columna para ver estos detalles.',
              })}
            </p>
            <h3>{t({ en: 'Hints', es: 'Pistas' })}</h3>
            <div className="hp-hints">
              {hint(HINT_AT[0], t({ en: 'The first letter of the name', es: 'La primera letra del nombre' }), 0.5)}
              {hint(HINT_AT[1], t({ en: 'The shape of the name: _ _ _ _ _', es: 'La forma del nombre: _ _ _ _ _' }))}
            </div>
            <p>{bold(skipLine)}</p>
          </>,
        )}

        {modeCard(
          'silhouette',
          1,
          <>
            <p>
              {t({
                en: `A car body is shown as a solid black silhouette. Type its name to guess. You have ${MAX_GUESSES} turns.`,
                es: `Se muestra un coche como una silueta negra. Escribe su nombre para adivinarlo. Tienes ${MAX_GUESSES} turnos.`,
              })}
            </p>
            <TickList
              items={[
                t({
                  en: 'A yellow guess shares the secret car’s hitbox: Octane, Dominus, Plank, Breakout, Hybrid or Merc.',
                  es: 'Un intento en amarillo comparte hitbox con el coche secreto: Octane, Dominus, Plank, Breakout, Hybrid o Merc.',
                }),
              ]}
            />
            <div className="hp-hints">
              {hint(HINT_AT[0], t({ en: 'The hitbox is revealed', es: 'Se revela la hitbox' }), 0.5)}
              {hint(HINT_AT[1], t({ en: 'The colours start showing through', es: 'Empiezan a verse los colores' }))}
            </div>
            <p>{bold(skipLine)}</p>
          </>,
        )}

        {modeCard(
          'explosion',
          2,
          <>
            <p>
              {t({
                en: `You start with a tight, blurry close-up of a goal explosion. Type its name to guess. You have ${MAX_GUESSES} turns.`,
                es: `Empiezas con un primer plano borroso de una explosión de gol. Escribe su nombre para adivinarla. Tienes ${MAX_GUESSES} turnos.`,
              })}
            </p>
            <TickList
              items={[
                t({
                  en: 'Every miss pulls the camera back and sharpens the picture.',
                  es: 'Cada fallo aleja la cámara y enfoca más la imagen.',
                }),
                t({ en: 'A yellow guess has the same rarity.', es: 'Un intento en amarillo tiene la misma rareza.' }),
              ]}
            />
            <div className="hp-hints">
              {hint(HINT_AT[0], t({ en: 'The rarity', es: 'La rareza' }), 0.5)}
              {hint(HINT_AT[1], t({ en: 'The first letter', es: 'La primera letra' }))}
            </div>
            <p>{bold(skipLine)}</p>
          </>,
        )}

        {modeCard(
          'rarer',
          3,
          <>
            <p>
              {t({
                en: 'Two real items face off. Tap the one with the higher rarity, or use the ← → keys.',
                es: 'Dos objetos reales cara a cara. Toca el de mayor rareza, o usa las teclas ← →.',
              })}
            </p>
            <TickList
              items={[
                t({
                  en: 'Rarity order: Common, Uncommon, Rare, Very Rare, Import, Exotic, Black Market.',
                  es: 'Orden de rareza: Common, Uncommon, Rare, Very Rare, Import, Exotic, Black Market.',
                }),
                t({
                  en: 'Daily: 10 matchups, the same for everyone, scored out of 10. Finishing all 10 keeps your streak going.',
                  es: 'Diario: 10 duelos, los mismos para todos, con nota sobre 10. Terminar los 10 mantiene tu racha.',
                }),
                t({
                  en: 'Practice: an endless run until your first miss. Your best run is saved.',
                  es: 'Práctica: una racha sin fin hasta el primer fallo. Se guarda tu mejor racha.',
                }),
              ]}
            />
          </>,
        )}

        <HelpCard
          id="daily"
          icon={CalendarDays}
          accent="neutral"
          kicker={t({ en: 'Every mode', es: 'Todos los modos' })}
          title={t({ en: 'Daily, practice and streaks', es: 'Diario, práctica y rachas' })}
          index={4}
        >
          <div className="hp-grid">
            <div>
              <h3>
                <Timer size={14} aria-hidden="true" /> {t({ en: 'Daily', es: 'Diario' })}
              </h3>
              <p>
                {t({
                  en: 'One puzzle per mode each day, the same for every player, new at 00:00 UTC. Your turns are saved in this browser, so you can close the tab and come back.',
                  es: 'Un reto por modo cada día, el mismo para todos, nuevo a las 00:00 UTC. Tus turnos se guardan en este navegador, así que puedes cerrar la pestaña y volver.',
                })}
              </p>
            </div>
            <div>
              <h3>
                <Shuffle size={14} aria-hidden="true" /> {t({ en: 'Practice', es: 'Práctica' })}
              </h3>
              <p>
                {t({
                  en: 'Unlimited rounds with random answers. It has its own stats and never touches your daily streak.',
                  es: 'Rondas ilimitadas con respuestas al azar. Tiene sus propias estadísticas y nunca toca tu racha diaria.',
                })}
              </p>
            </div>
            <div>
              <h3>
                <Flame size={14} aria-hidden="true" /> {t({ en: 'Streaks', es: 'Rachas' })}
              </h3>
              <p>
                {t({
                  en: 'Solve the daily puzzle on consecutive days to build a streak, one per mode. Missing a day or running out of turns resets it.',
                  es: 'Resuelve el reto diario días seguidos para sumar racha, una por modo. Si te saltas un día o te quedas sin turnos, vuelve a cero.',
                })}
              </p>
            </div>
            <div>
              <h3>
                <Sparkles size={14} aria-hidden="true" /> {t({ en: 'Share', es: 'Compartir' })}
              </h3>
              <p>
                {t({
                  en: 'When you finish, Share result copies a spoiler-free grid of coloured squares for Discord, WhatsApp or X.',
                  es: 'Al terminar, Compartir resultado copia una cuadrícula de colores sin spoilers para Discord, WhatsApp o X.',
                })}
              </p>
            </div>
          </div>
          <p className="muted">
            {t({ en: 'Missed a day? Play it in ', es: '¿Te perdiste un día? Juégalo en ' })}
            <PageLink to="/archive">{t({ en: 'Past days', es: 'Días anteriores' })}</PageLink>
            {t({ en: '. Track yourself in ', es: '. Sigue tu progreso en ' })}
            <PageLink to="/my-stats">{t({ en: 'My statistics', es: 'Mis estadísticas' })}</PageLink>
            {t({ en: ' and ', es: ' y ' })}
            <PageLink to="/streak">{t({ en: 'My streak', es: 'Mi racha' })}</PageLink>.
          </p>
        </HelpCard>

        <HelpCard
          id="keys"
          icon={Keyboard}
          accent="neutral"
          kicker={t({ en: 'Keyboard', es: 'Teclado' })}
          title={t({ en: 'Shortcuts', es: 'Atajos' })}
          index={5}
        >
          <ul className="hp-keys">
            <li>
              <span className="hp-keys__k">
                <kbd>/</kbd>
              </span>
              {t({
                en: 'Focus the search box (Classic, Silhouette, Goal Explosion)',
                es: 'Ir al buscador (Clásico, Silueta, Goal Explosion)',
              })}
            </li>
            <li>
              <span className="hp-keys__k">
                <kbd>↑</kbd> <kbd>↓</kbd>
              </span>
              {t({ en: 'Move through the suggestions', es: 'Moverte por las sugerencias' })}
            </li>
            <li>
              <span className="hp-keys__k">
                <kbd>Enter</kbd>
              </span>
              {t({ en: 'Guess the highlighted item', es: 'Elegir el objeto marcado' })}
            </li>
            <li>
              <span className="hp-keys__k">
                <kbd>Esc</kbd>
              </span>
              {t({ en: 'Close the suggestions or a dialog', es: 'Cerrar las sugerencias o un diálogo' })}
            </li>
            <li>
              <span className="hp-keys__k">
                <kbd>←</kbd> <kbd>→</kbd>
              </span>
              {t({ en: 'Pick the left / right item in Higher or Lower', es: 'Elegir el objeto de la izquierda / derecha en Más o menos' })}
            </li>
          </ul>
        </HelpCard>
      </div>
    </PageShell>
  );
}
