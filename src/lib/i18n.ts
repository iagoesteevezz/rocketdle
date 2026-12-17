import { useCallback } from 'react';
import { useSettings } from './settings';
import type { Lang } from './storage';

/**
 * Inline translations: every string carries all its languages right where it's used.
 *
 *   const t = useT();
 *   <h1>{t({ en: 'Past days', es: 'Días anteriores' })}</h1>
 *
 * Interpolate with template literals: t({ en: `${n} guesses`, es: `${n} intentos` }).
 * Item names, mode names that are brands ("Rocketdle") and Rocket League terms that the
 * Spanish community uses in English (Octane, Black Market, Rocket Pass…) stay untranslated.
 */
export type Text = Record<Lang, string>;

export const LANGS: { id: Lang; label: string; flag: string }[] = [
  { id: 'en', label: 'English', flag: '🇬🇧' },
  { id: 'es', label: 'Español', flag: '🇪🇸' },
];

export function translate(text: Text, lang: Lang): string {
  return text[lang] ?? text.en;
}

export function useT() {
  const { settings } = useSettings();
  return useCallback((text: Text) => translate(text, settings.lang), [settings.lang]);
}

export function useLang(): Lang {
  return useSettings().settings.lang;
}
