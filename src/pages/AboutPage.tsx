import { CalendarClock, Dices, Heart, Library, Rocket } from 'lucide-react';
import { AUTHOR } from '../config';
import { GithubIcon } from '../components/GithubIcon';
import { useT, type Text } from '../lib/i18n';
import { MODES } from '../modes/registry';
import { MAX_GUESSES } from '../modes/shared/rules';
import { MODE_NAME } from './explore/labels';
import { ExtLink, HelpCard, PageLink, TickList } from './HelpKit';
import { PageShell } from './PageShell';
import type { PageProps } from './registry';
import { url } from '../lib/urls';

const REPO = `https://github.com/${AUTHOR.github}/rocketdle`;

const TAGLINE: Record<string, Text> = {
  classic: { en: 'Guess the item from its attributes', es: 'Adivina el objeto por sus atributos' },
  silhouette: { en: 'Name the car body from its shadow', es: 'Adivina el coche por su silueta' },
  explosion: { en: 'Name the explosion from a zoomed-in frame', es: 'Adivina la explosión desde un plano cerrado' },
  rarer: { en: 'Two items, pick the rarer one', es: 'Dos objetos: elige el más raro' },
};

export default function AboutPage(_props: PageProps) {
  const t = useT();
  const live = MODES.filter((m) => m.status === 'live');
  const soon = MODES.filter((m) => m.status === 'soon');

  const credits: { name: string; href: string; what: Text; licence: Text }[] = [
    {
      name: 'rocketleagueapi/items',
      href: 'https://github.com/rocketleagueapi/items',
      what: { en: 'Item list: names, types, rarities, paintable and tradable flags.', es: 'Lista de objetos: nombres, tipos, rarezas y si son pintables o intercambiables.' },
      licence: { en: 'LGPL-3.0', es: 'LGPL-3.0' },
    },
    {
      name: 'OpenRLApi',
      href: 'https://github.com/bitsfdb/OpenRLApi',
      what: { en: 'Item pictures, also used for the silhouettes and explosion crops.', es: 'Imágenes de los objetos, también usadas para las siluetas y los recortes de explosiones.' },
      licence: { en: 'Item artwork © Psyonix / Epic Games', es: 'Arte de los objetos © Psyonix / Epic Games' },
    },
    {
      name: 'RL Garage',
      href: 'https://rocket-league.com/items',
      what: {
        en: 'Release dates and crate / blueprint series, via the kaiserdj/rl-garage-assets data export.',
        es: 'Fechas de salida y series de crates / blueprints, a través del volcado de datos kaiserdj/rl-garage-assets.',
      },
      licence: { en: 'Data credited to RL Garage', es: 'Datos atribuidos a RL Garage' },
    },
    {
      name: 'Rocket League Wiki (Fandom)',
      href: 'https://rocketleague.fandom.com/',
      what: {
        en: 'Release dates and how items first entered the game (crate, Rocket Pass, Item Shop…). Rocketdle’s release history file is shared under the same licence.',
        es: 'Fechas de salida y cómo llegó cada objeto al juego (crate, Rocket Pass, Item Shop…). El archivo de historial de Rocketdle se comparte con la misma licencia.',
      },
      licence: { en: 'CC BY-SA', es: 'CC BY-SA' },
    },
    {
      name: 'Rocket League (Steam store)',
      href: 'https://store.steampowered.com/app/252950/Rocket_League/',
      what: { en: 'The stadium photo behind the site is an official screenshot.', es: 'La foto del estadio del fondo es una captura oficial.' },
      licence: { en: '© Psyonix / Epic Games', es: '© Psyonix / Epic Games' },
    },
  ];

  return (
    <PageShell
      wide
      eyebrow={t({ en: 'Help', es: 'Ayuda' })}
      title={t({ en: 'About Rocketdle', es: 'Sobre Rocketdle' })}
      lead={t({
        en: 'A daily Rocket League guessing game, in the spirit of Wordle and Loldle. Free, no sign-up, made by one fan.',
        es: 'Un juego diario de adivinar de Rocket League, al estilo de Wordle y Loldle. Gratis, sin registro, hecho por un fan.',
      })}
    >
      <div className="hp-stack">
        <HelpCard icon={Rocket} accent="blue" kicker={t({ en: 'The game', es: 'El juego' })} title={t({ en: 'What it is', es: 'Qué es' })} index={0}>
          <p>
            {t({
              en: `Every day at 00:00 UTC each mode gets a new secret built from real Rocket League items: cars, wheels, boosts, goal explosions, decals, trails, toppers and antennas, with their real pictures and rarities. Guess modes give you ${MAX_GUESSES} turns, and you can share a spoiler-free result when you’re done.`,
              es: `Cada día a las 00:00 UTC cada modo tiene un secreto nuevo hecho con objetos reales de Rocket League: coches, ruedas, boosts, explosiones de gol, decals, estelas, toppers y antenas, con sus imágenes y rarezas reales. Los modos de adivinar te dan ${MAX_GUESSES} turnos, y al terminar puedes compartir un resultado sin spoilers.`,
            })}
          </p>
          <ul className="hp-modes">
            {live.map((m) => (
              <li key={m.id}>
                <a href={url(`/${m.id}`)} data-accent={m.accent}>
                  <m.icon size={22} aria-hidden="true" />
                  <span>
                    <b>{MODE_NAME[m.id] ? t(MODE_NAME[m.id]!) : m.title}</b>
                    <small>{TAGLINE[m.id] ? t(TAGLINE[m.id]!) : m.tagline}</small>
                  </span>
                </a>
              </li>
            ))}
          </ul>
          {soon.length > 0 && (
            <p className="muted" style={{ marginTop: 12 }}>
              {t({ en: 'In the works: ', es: 'En camino: ' })}
              {soon.map((m) => t(m.name)).join(', ')}.
            </p>
          )}
        </HelpCard>

        <div className="hp-grid hp-grid--2">
          <HelpCard icon={Heart} accent="orange" kicker={t({ en: 'Who', es: 'Quién' })} title={t({ en: 'Who makes it', es: 'Quién lo hace' })} index={1}>
            <div className="hp-author">
              <img src={AUTHOR.avatar} alt="" width={72} height={72} loading="lazy" />
              <div className="hp-author__text">
                <strong>@{AUTHOR.github}</strong>
                <span className="muted">
                  {t({
                    en: 'Designs and builds Rocketdle, and looks after its item data.',
                    es: 'Diseña y programa Rocketdle, y cuida sus datos de objetos.',
                  })}
                </span>
              </div>
            </div>
            <div className="hp-btn-row" style={{ marginTop: 16 }}>
              <a className="btn btn--github btn--sm" href={AUTHOR.url} target="_blank" rel="noreferrer">
                <GithubIcon size={16} /> {t({ en: 'Follow on GitHub', es: 'Seguir en GitHub' })}
              </a>
              <a className="btn btn--ghost btn--sm" href={REPO} target="_blank" rel="noreferrer">
                {t({ en: 'Source code', es: 'Código fuente' })}
              </a>
            </div>
            <p className="muted" style={{ marginTop: 12 }}>
              {t({
                en: 'A fan project, not affiliated with Psyonix or Epic Games. See the ',
                es: 'Un proyecto fan, sin relación con Psyonix ni Epic Games. Mira el ',
              })}
              <PageLink to="/legal">{t({ en: 'Legal notice', es: 'Aviso legal' })}</PageLink>.
            </p>
          </HelpCard>

          <HelpCard
            icon={Dices}
            accent="blue"
            kicker={t({ en: 'Fair for everyone', es: 'Justo para todos' })}
            title={t({ en: 'How puzzles are chosen', es: 'Cómo se eligen los retos' })}
            index={2}
          >
            <TickList
              items={[
                t({
                  en: 'The answer comes from the date: the UTC day number feeds a seeded shuffle, so everyone on Earth gets the same puzzle that day.',
                  es: 'La respuesta sale de la fecha: el número de día UTC alimenta un barajado con semilla, así que todo el mundo tiene el mismo reto ese día.',
                }),
                t({
                  en: 'In Classic, Silhouette and Goal Explosion the pool is shuffled once per cycle: no answer repeats until every item in it has had its day, and never two days in a row.',
                  es: 'En Clásico, Silueta y Goal Explosion la lista se baraja una vez por ciclo: ninguna respuesta se repite hasta que todos los objetos hayan tenido su día, y nunca dos días seguidos.',
                }),
                t({
                  en: 'Higher or Lower draws its 10 matchups from the same kind of seed.',
                  es: 'Más o menos saca sus 10 duelos del mismo tipo de semilla.',
                }),
                t({
                  en: 'It all runs in your browser. There’s no server picking answers and no way to peek ahead from it.',
                  es: 'Todo funciona en tu navegador. No hay un servidor que elija respuestas ni al que se pueda espiar.',
                }),
              ]}
            />
            <p className="muted">
              <CalendarClock size={14} aria-hidden="true" style={{ verticalAlign: '-2px' }} />{' '}
              {t({ en: 'Puzzle #1 was 17 December 2026.', es: 'El reto n.º 1 fue el 17 de diciembre de 2026.' })}
            </p>
          </HelpCard>
        </div>

        <HelpCard
          icon={Library}
          accent="neutral"
          kicker={t({ en: 'Credits', es: 'Créditos' })}
          title={t({ en: 'Where the data comes from', es: 'De dónde salen los datos' })}
          index={3}
        >
          <ul className="hp-rows">
            {credits.map((c) => (
              <li key={c.name}>
                <span className="hp-rows__k">
                  <ExtLink href={c.href}>{c.name}</ExtLink>
                </span>
                <span className="hp-rows__v">
                  {t(c.what)}
                  <small>{t(c.licence)}</small>
                </span>
              </li>
            ))}
          </ul>
          <p className="muted" style={{ marginTop: 14 }}>
            {t({
              en: 'Fonts: Chakra Petch and Barlow (SIL Open Font License), served by Google Fonts. Icons: Lucide (ISC) and the GitHub mark from Octicons (MIT). Thanks to everyone who keeps Rocket League’s item history documented.',
              es: 'Fuentes: Chakra Petch y Barlow (SIL Open Font License), servidas por Google Fonts. Iconos: Lucide (ISC) y el logo de GitHub de Octicons (MIT). Gracias a toda la gente que mantiene documentada la historia de los objetos de Rocket League.',
            })}
          </p>
        </HelpCard>
      </div>
    </PageShell>
  );
}
