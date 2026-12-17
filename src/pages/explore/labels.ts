import type { ItemType, Origin } from '../../data/items';
import type { Text } from '../../lib/i18n';
import type { Lang } from '../../lib/storage';
import { MODES } from '../../modes/registry';

/** Mode names in every language, straight from the mode registry so every page agrees. */
export const MODE_NAME: Record<string, Text> = Object.fromEntries(MODES.map((m) => [m.id, m.name]));

export const TYPE_NAME: Record<ItemType, Text> = {
  Body: { en: 'Car body', es: 'Coche' },
  Decal: { en: 'Decal', es: 'Decal' },
  Wheels: { en: 'Wheels', es: 'Ruedas' },
  'Rocket Boost': { en: 'Rocket Boost', es: 'Boost' },
  'Goal Explosion': { en: 'Goal Explosion', es: 'Explosión de gol' },
  Trail: { en: 'Trail', es: 'Estela' },
  Topper: { en: 'Topper', es: 'Topper' },
  Antenna: { en: 'Antenna', es: 'Antena' },
};

export const ORIGIN_NAME: Record<Origin, Text> = {
  Starter: { en: 'Starter', es: 'Inicial' },
  'Crate / Blueprint': { en: 'Crate / Blueprint', es: 'Caja / Plano' },
  'Rocket Pass': { en: 'Rocket Pass', es: 'Rocket Pass' },
  'Item Shop': { en: 'Item Shop', es: 'Item Shop' },
  Event: { en: 'Event', es: 'Evento' },
  Reward: { en: 'Reward', es: 'Recompensa' },
  DLC: { en: 'DLC', es: 'DLC' },
};

/** "Season 12" → "Temporada 12"; Launch / Legacy stay as the community calls them. */
export function seasonName(label: string, lang: Lang): string {
  if (lang !== 'es') return label;
  if (label === 'Launch') return 'Lanzamiento';
  return label.replace(/^Season /, 'Temporada ');
}

const LOCALE: Record<Lang, string> = { en: 'en-GB', es: 'es-ES' };

/** UTC day number → "17 Dec 2026" / "17 dic 2026". */
export function formatDay(day: number, lang: Lang, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) {
  return new Date(day * 86_400_000).toLocaleDateString(LOCALE[lang], { timeZone: 'UTC', ...opts });
}

/** "YYYY-MM-DD" → localised long date. */
export function formatIsoDate(iso: string, lang: Lang) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString(LOCALE[lang], {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export const formatNumber = (n: number, lang: Lang) => n.toLocaleString(LOCALE[lang]);
