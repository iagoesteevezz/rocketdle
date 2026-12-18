import { translate } from '../../lib/i18n';
import { LAUNCH_DATE_UTC, puzzleNumber } from '../../lib/seed';
import type { Lang } from '../../lib/storage';
import { absoluteUrl } from '../../lib/urls';

/** A past day's exact daily puzzle, replayed: saved apart, no stats or streak effect. */
export type PlaySource = { kind: 'archive'; day: number };

export const LAUNCH_DAY = Math.floor(LAUNCH_DATE_UTC / 86_400_000);

export const archiveKey = (modeId: string, day: number) => `${modeId}:archive:${day}`;

/** Storage key for a replayed game's progress. Never the daily key. */
export const sourceKey = (modeId: string, source: PlaySource) => archiveKey(modeId, source.day);

/** "Thu 17 Dec 2026" in the UI language, for a UTC day number. */
export function formatDay(day: number, lang: Lang, opts: Intl.DateTimeFormatOptions = {}): string {
  return new Intl.DateTimeFormat(lang === 'es' ? 'es-ES' : 'en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
    ...opts,
  }).format(new Date(day * 86_400_000));
}

/** Link in the share text: the same archive day, so friends can play it too. */
export function sourceShareUrl(source: PlaySource, modeId: string, base = absoluteUrl()): string {
  return `${base}archive/${modeId}/${source.day}`;
}

/** First line of the share text for a sourced game. */
export function sourceShareTitle(source: PlaySource, mode: string, icon: string, lang: Lang = 'en'): string {
  return `Rocketdle #${puzzleNumber(source.day)} · ${mode} (${translate({ en: 'Archive', es: 'Archivo' }, lang)}) ${icon}`;
}
