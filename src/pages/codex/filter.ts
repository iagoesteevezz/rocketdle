import { RARITIES, type ItemType, type Origin, type Rarity, type RLItem } from '../../data/items';

export type SortKey = 'name' | 'newest' | 'oldest' | 'rarity';

export interface CodexFilter {
  query: string;
  type: ItemType | '';
  rarity: Rarity | '';
  /** Index into SEASONS, or -1 for any. */
  season: number;
  origin: Origin | '';
  paintable: boolean;
  tradable: boolean;
  sort: SortKey;
}

export const EMPTY_FILTER: CodexFilter = {
  query: '',
  type: '',
  rarity: '',
  season: -1,
  origin: '',
  paintable: false,
  tradable: false,
  sort: 'newest',
};

export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');

const rarityRank = (r: Rarity) => RARITIES.indexOf(r);

/**
 * Release order: the full date when known, else the year, else the product id (the game numbers
 * products as they are added, so ids also follow release order).
 */
const releaseKey = (i: RLItem) => i.date ?? (i.year ? `${i.year}-00-00` : '');

function compareRelease(a: RLItem, b: RLItem): number {
  const ka = releaseKey(a);
  const kb = releaseKey(b);
  if (ka && kb && ka !== kb) return ka < kb ? -1 : 1;
  return a.id - b.id;
}

export function filterItems(items: readonly RLItem[], f: CodexFilter): RLItem[] {
  const q = normalize(f.query);
  const out = items.filter(
    (i) =>
      (!f.type || i.type === f.type) &&
      (!f.rarity || i.rarity === f.rarity) &&
      (f.season < 0 || i.season === f.season) &&
      (!f.origin || i.origin === f.origin) &&
      (!f.paintable || i.paintable) &&
      (!f.tradable || i.tradable) &&
      (!q ||
        normalize(i.name).includes(q) ||
        (i.series && normalize(i.series).includes(q)) ||
        (i.aliases ?? []).some((a) => normalize(a).includes(q))),
  );
  switch (f.sort) {
    case 'name':
      return out.sort((a, b) => a.name.localeCompare(b.name) || a.id - b.id);
    case 'oldest':
      return out.sort(compareRelease);
    case 'newest':
      return out.sort((a, b) => compareRelease(b, a));
    case 'rarity':
      return out.sort((a, b) => rarityRank(b.rarity) - rarityRank(a.rarity) || a.name.localeCompare(b.name));
  }
}

/** How many filters (beyond search and sort) are active, for the "clear" button badge. */
export const activeFilterCount = (f: CodexFilter) =>
  [f.type, f.rarity, f.season >= 0, f.origin, f.paintable, f.tradable].filter(Boolean).length;
