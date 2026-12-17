import { Bomb, Car, Film, Scale, Search, Volume2, type LucideIcon } from 'lucide-react';
import type { Text } from '../lib/i18n';

/**
 * Every minigame is declared here. To ship a new mode:
 *  1. build it under src/modes/<id>/ (own components, storage keys `<id>:daily` / `stats:<id>`),
 *  2. set `status: 'live'` and add it to ROUTES in App.tsx.
 */
export interface ModeDef {
  id: string;
  /** Mode name in every language: render with `t(mode.name)`. */
  name: Text;
  /** One-line pitch in every language: render with `t(mode.blurb)`. */
  blurb: Text;
  /** English name (= name.en), for share texts and older callers. Prefer `t(name)` in UI. */
  title: string;
  /** English pitch (= blurb.en). Prefer `t(blurb)` in UI. */
  tagline: string;
  icon: LucideIcon;
  status: 'live' | 'soon';
  accent: 'blue' | 'orange';
  /** How to play, shown in the help dialog while you're in this mode. */
  rules: Text[];
  /** What the stats call a result: guesses to solve, or a score out of 10. */
  resultLabel: 'guesses' | 'score';
  /** Why a planned mode isn't playable yet. */
  blockedBy?: Text;
}

type ModeInput = Omit<ModeDef, 'title' | 'tagline'>;

const mode = (m: ModeInput): ModeDef => ({ ...m, title: m.name.en, tagline: m.blurb.en });

export const MODES: ModeDef[] = [
  mode({
    id: 'classic',
    name: { en: 'Classic', es: 'Clásico' },
    blurb: { en: 'Guess the item from its attributes', es: 'Adivina el objeto por sus atributos' },
    icon: Search,
    status: 'live',
    accent: 'blue',
    resultLabel: 'guesses',
    rules: [], // Classic has its own detailed help.
  }),
  mode({
    id: 'silhouette',
    name: { en: 'Silhouette', es: 'Silueta' },
    blurb: { en: 'Name the car body from its shadow', es: 'Adivina el coche por su sombra' },
    icon: Car,
    status: 'live',
    accent: 'orange',
    resultLabel: 'guesses',
    rules: [
      {
        en: 'A car body is shown as a solid silhouette. Type its name to guess. You have 8 guesses; run out and the answer is revealed.',
        es: 'Ves un coche como una silueta sólida. Escribe su nombre para adivinarlo. Tienes 8 intentos; si se acaban, se revela la respuesta.',
      },
      {
        en: 'A yellow guess shares the secret car’s hitbox (Octane, Dominus, Plank, Breakout, Hybrid or Merc).',
        es: 'Un intento en amarillo comparte la hitbox del coche secreto (Octane, Dominus, Plank, Breakout, Hybrid o Merc).',
      },
      {
        en: 'The hitbox unlocks after 3 guesses and after 6 the colours start showing through. No idea? Skip a guess to use up a turn.',
        es: 'La hitbox se desbloquea tras 3 intentos y a partir de 6 empiezan a verse los colores. ¿Ni idea? Sáltate un intento para gastar un turno.',
      },
    ],
  }),
  mode({
    id: 'explosion',
    name: { en: 'Goal Explosion', es: 'Goal Explosion' },
    blurb: { en: 'Name the explosion from a zoomed-in frame', es: 'Adivina la explosión por un fotograma ampliado' },
    icon: Bomb,
    status: 'live',
    accent: 'blue',
    resultLabel: 'guesses',
    rules: [
      {
        en: 'You see a tight, blurry crop of a goal explosion. Type its name to guess. You have 8 guesses; run out and the answer is revealed.',
        es: 'Ves un recorte cerrado y borroso de una explosión de gol. Escribe su nombre para adivinarla. Tienes 8 intentos; si se acaban, se revela la respuesta.',
      },
      {
        en: 'Every miss zooms the camera out and sharpens the picture.',
        es: 'Cada fallo aleja la cámara y enfoca más la imagen.',
      },
      {
        en: 'A yellow guess has the same rarity. The rarity unlocks after 3 guesses, the first letter after 6. No idea? Skip a guess to use up a turn.',
        es: 'Un intento en amarillo tiene la misma rareza. La rareza se desbloquea tras 3 intentos y la primera letra tras 6. ¿Ni idea? Sáltate un intento para gastar un turno.',
      },
    ],
  }),
  mode({
    id: 'rarer',
    name: { en: 'Higher or Lower', es: 'Más o menos' },
    blurb: { en: 'Two items, pick the rarer one', es: 'Dos objetos: elige el más raro' },
    icon: Scale,
    status: 'live',
    accent: 'orange',
    resultLabel: 'score',
    rules: [
      {
        en: 'Two real items face off. Tap the one with the higher rarity (or use ← →).',
        es: 'Se enfrentan dos objetos reales. Toca el de mayor rareza (o usa ← →).',
      },
      {
        en: 'Rarity order: Common, Uncommon, Rare, Very Rare, Import, Exotic, Black Market.',
        es: 'Orden de rareza: Common, Uncommon, Rare, Very Rare, Import, Exotic, Black Market.',
      },
      {
        en: 'Daily: 10 matchups, the same for everyone, scored out of 10. Practice: an endless run until your first miss.',
        es: 'Diario: 10 duelos, los mismos para todos, con nota sobre 10. Práctica: una racha sin fin hasta tu primer fallo.',
      },
    ],
  }),
  mode({
    id: 'rank',
    name: { en: 'Rank by Clip', es: 'Rango por clip' },
    blurb: { en: 'Watch a clip, guess the player rank', es: 'Mira un clip y adivina el rango del jugador' },
    icon: Film,
    status: 'soon',
    accent: 'orange',
    resultLabel: 'guesses',
    rules: [],
    blockedBy: {
      en: 'Needs gameplay clips with a known rank, submitted by players.',
      es: 'Necesita clips de partidas con rango conocido, enviados por jugadores.',
    },
  }),
  mode({
    id: 'sound',
    name: { en: 'Boost Sound', es: 'Sonido de boost' },
    blurb: { en: 'Name the boost from its sound', es: 'Adivina el boost por su sonido' },
    icon: Volume2,
    status: 'soon',
    accent: 'blue',
    resultLabel: 'guesses',
    rules: [],
    blockedBy: {
      en: 'Needs licensed boost audio, which no public item data includes.',
      es: 'Necesita audio de boosts con licencia, y ningún dato público de objetos lo incluye.',
    },
  }),
];

export const modeById = (id: string) => MODES.find((m) => m.id === id);
