import { translate } from '../../lib/i18n';
import { matchKey } from '../../lib/match';
import { LAUNCH_DATE_UTC, puzzleNumber } from '../../lib/seed';
import type { Lang } from '../../lib/storage';

/**
 * Where a game's puzzle comes from when it isn't today's daily or a practice round.
 *  - archive: a past day's exact daily puzzle, replayed. Saved apart, no stats/streak effect.
 *  - match:   a private match, secret seeded from the code. No stats, streak or results log.
 */
export type PlaySource = { kind: 'archive'; day: number } | { kind: 'match'; code: string };

export const LAUNCH_DAY = Math.floor(LAUNCH_DATE_UTC / 86_400_000);

export const archiveKey = (modeId: string, day: number) => `${modeId}:archive:${day}`;

/** Storage key for a sourced game's progress. Never the daily key. */
export const sourceKey = (modeId: string, source: PlaySource) =>
  source.kind === 'archive' ? archiveKey(modeId, source.day) : matchKey(modeId, source.code);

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

/** Link in the share text: the same archive day or match, so friends can play it too. */
export function sourceShareUrl(source: PlaySource, modeId: string, base = location.href.split('#')[0]!): string {
  return source.kind === 'archive' ? `${base}#/archive/${modeId}/${source.day}` : `${base}#/match/${modeId}/${source.code}`;
}

/** First line of the share text for a sourced game. */
export function sourceShareTitle(source: PlaySource, mode: string, icon: string, lang: Lang = 'en'): string {
  return source.kind === 'archive'
    ? `Rocketdle #${puzzleNumber(source.day)} · ${mode} (${translate({ en: 'Archive', es: 'Archivo' }, lang)}) ${icon}`
    : `Rocketdle · ${mode} · ${translate({ en: 'Private match', es: 'Partida privada' }, lang)} ${source.code} ${icon}`;
}
