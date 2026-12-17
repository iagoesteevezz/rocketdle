/** Anything the autocomplete can search: every mode's pool satisfies this. */
export interface Searchable {
  id: number;
  name: string;
  aliases?: string[];
}

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // "Jäger" matches "jager"
    .replace(/[^a-z0-9]/g, '');

/**
 * Ranks items for the autocomplete: name prefix > word prefix > alias prefix > substring.
 * Excludes ids already guessed.
 */
export function searchItems<T extends Searchable>(
  items: readonly T[],
  query: string,
  exclude: ReadonlySet<number>,
  limit = 8,
): T[] {
  const q = normalize(query);
  if (!q) return [];
  const scored: { item: T; score: number }[] = [];
  for (const item of items) {
    if (exclude.has(item.id)) continue;
    const name = normalize(item.name);
    const words = item.name.toLowerCase().split(/[\s\-()]+/).map(normalize);
    const aliases = (item.aliases ?? []).map(normalize);
    let score = 0;
    if (name.startsWith(q)) score = 4;
    else if (words.some((w) => w.startsWith(q))) score = 3;
    else if (aliases.some((a) => a.startsWith(q))) score = 2;
    else if (name.includes(q) || aliases.some((a) => a.includes(q))) score = 1;
    if (score) scored.push({ item, score });
  }
  return scored
    .sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name))
    .slice(0, limit)
    .map((s) => s.item);
}
