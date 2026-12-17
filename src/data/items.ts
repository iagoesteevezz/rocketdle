/**
 * Rocketdle item database.
 *
 * Field provenance:
 *  - `id`, `type`, `rarity`, `paintable`, `tradable` come straight from the
 *    in-game product dump shipped in `@rocketleagueapi/items` (products.json).
 *    `npm run items:check` re-validates every entry against that package.
 *  - `year`, `source` and `series` are NOT in the dump, so they are curated by hand.
 *    Treat them as the editorial layer of the game and fix them here if needed.
 *
 * IMPORTANT: this file must stay plain, type-strippable TypeScript (no enums,
 * no imports) so `scripts/sync-items.ts` can load it directly with Node.
 */

export const ITEM_TYPES = [
  'Body',
  'Decal',
  'Wheels',
  'Rocket Boost',
  'Goal Explosion',
  'Trail',
  'Topper',
  'Antenna',
] as const;
export type ItemType = (typeof ITEM_TYPES)[number];

/** Ordered from lowest to highest — used for the ↑/↓ hints. */
export const RARITIES = [
  'Common',
  'Uncommon',
  'Rare',
  'Very Rare',
  'Import',
  'Exotic',
  'Black Market',
  'Limited',
] as const;
export type Rarity = (typeof RARITIES)[number];

export const SOURCES = [
  'Starter',
  'Drop',
  'Crate',
  'Blueprint',
  'Item Shop',
  'DLC',
  'Event',
  'Reward',
] as const;
export type Source = (typeof SOURCES)[number];

/** Types in the same group give a partial (yellow) match. */
export const TYPE_GROUP: Record<ItemType, 'Car' | 'Effect' | 'Attachment'> = {
  Body: 'Car',
  Decal: 'Car',
  Wheels: 'Car',
  'Rocket Boost': 'Effect',
  'Goal Explosion': 'Effect',
  Trail: 'Effect',
  Topper: 'Attachment',
  Antenna: 'Attachment',
};

/** Sources in the same group give a partial (yellow) match. */
export const SOURCE_GROUP: Record<Source, 'Free' | 'Loot' | 'Purchase' | 'Earned'> = {
  Starter: 'Free',
  Drop: 'Free',
  Crate: 'Loot',
  Blueprint: 'Loot',
  'Item Shop': 'Purchase',
  DLC: 'Purchase',
  Event: 'Earned',
  Reward: 'Earned',
};

export interface RLItem {
  /** Product id in the game / @rocketleagueapi/items. Stable and unique. */
  id: number;
  /** Display name (cleaned: no "(Alpha Reward)" style prefixes). */
  name: string;
  /** Extra names the search should match, e.g. community nicknames. */
  aliases?: string[];
  type: ItemType;
  rarity: Rarity;
  year: number;
  source: Source;
  /** Human-readable origin detail shown in the tooltip, e.g. "Supersonic Fury DLC". */
  series?: string;
  paintable: boolean;
  tradable: boolean;
  /** Optional image URL. When missing the UI renders a styled placeholder. */
  image?: string;
}

type Row = [
  id: number,
  name: string,
  type: ItemType,
  rarity: Rarity,
  year: number,
  source: Source,
  paintable: boolean,
  tradable: boolean,
  extra?: Pick<RLItem, 'aliases' | 'series' | 'image'>,
];

const Y = true;
const N = false;

// prettier-ignore
const ROWS: Row[] = [
  // ── Bodies ────────────────────────────────────────────────────────────────
  [23,   'Octane',           'Body', 'Common',    2015, 'Starter',   Y, Y],
  [22,   'Breakout',         'Body', 'Common',    2015, 'Starter',   Y, Y],
  [25,   'Road Hog',         'Body', 'Common',    2015, 'Starter',   Y, Y],
  [26,   'Gizmo',            'Body', 'Common',    2015, 'Starter',   Y, Y],
  [29,   'Hotshot',          'Body', 'Common',    2015, 'Starter',   Y, Y],
  [30,   'Merc',             'Body', 'Common',    2015, 'Starter',   Y, Y],
  [31,   'Venom',            'Body', 'Common',    2015, 'Starter',   Y, Y],
  [403,  'Dominus',          'Body', 'Common',    2015, 'DLC',       Y, Y, { series: 'Supersonic Fury DLC' }],
  [402,  'Takumi',           'Body', 'Very Rare', 2015, 'DLC',       Y, Y, { series: 'Supersonic Fury DLC' }],
  [803,  'Batmobile (2016)', 'Body', 'Exotic',    2016, 'DLC',       N, N, { aliases: ['Batmobile'], series: 'Batman v Superman DLC' }],
  [1018, 'Dominus GT',       'Body', 'Import',    2016, 'Crate',     Y, Y],
  [1416, 'Breakout Type-S',  'Body', 'Import',    2017, 'Crate',     Y, Y],
  [1568, 'Octane ZSR',       'Body', 'Import',    2017, 'Crate',     Y, Y],
  [1603, 'Twin Mill III',    'Body', 'Very Rare', 2017, 'DLC',       N, Y, { series: 'Hot Wheels Triple Threat DLC' }],
  [1624, 'Endo',             'Body', 'Import',    2017, 'Crate',     Y, Y],
  [2070, 'Werewolf',         'Body', 'Import',    2018, 'Event',     Y, Y, { series: 'Haunted Hallows' }],
  [4284, 'Fennec',           'Body', 'Import',    2020, 'Item Shop', Y, Y],

  // ── Wheels ────────────────────────────────────────────────────────────────
  [376,  'OEM',              'Wheels', 'Common',    2015, 'Starter', Y, Y],
  [358,  'Goldstone',        'Wheels', 'Limited',   2015, 'Reward',  N, Y, { series: 'Alpha Reward' }],
  [359,  'Tunica',           'Wheels', 'Uncommon',  2016, 'Crate',   Y, Y],
  [363,  'Dieci',            'Wheels', 'Uncommon',  2016, 'Crate',   Y, Y],
  [374,  'Alchemist',        'Wheels', 'Uncommon',  2016, 'Crate',   Y, Y],
  [386,  'Cristiano',        'Wheels', 'Very Rare', 2016, 'Crate',   Y, Y],
  [731,  'Voltaic',          'Wheels', 'Exotic',    2016, 'Crate',   Y, Y],
  [822,  'Discotheque',      'Wheels', 'Exotic',    2016, 'Crate',   Y, Y],
  [825,  'Equalizer',        'Wheels', 'Exotic',    2016, 'Crate',   Y, Y],
  [1580, 'Zomba',            'Wheels', 'Exotic',    2017, 'Crate',   Y, Y, { aliases: ['TW Zomba', 'Titanium White Zomba'] }],
  [1656, 'Septem',           'Wheels', 'Very Rare', 2017, 'Crate',   Y, Y],
  [1661, 'Draco',            'Wheels', 'Exotic',    2017, 'Crate',   Y, Y],

  // ── Rocket Boosts ─────────────────────────────────────────────────────────
  [63,   'Standard',         'Rocket Boost', 'Common',   2015, 'Starter', Y, Y],
  [33,   'Bubbles',          'Rocket Boost', 'Common',   2015, 'Starter', N, N],
  [36,   'Flamethrower',     'Rocket Boost', 'Common',   2015, 'Drop',    Y, Y],
  [53,   'Thermal',          'Rocket Boost', 'Uncommon', 2015, 'Drop',    Y, Y],
  [62,   'Sparkles',         'Rocket Boost', 'Uncommon', 2015, 'Drop',    Y, Y],
  [45,   'Ion',              'Rocket Boost', 'Rare',     2015, 'Drop',    Y, Y],
  [32,   'Gold Rush',        'Rocket Boost', 'Limited',  2015, 'Reward',  N, Y, { aliases: ['Alpha Boost'], series: 'Alpha Reward' }],
  [384,  'Nitrous',          'Rocket Boost', 'Rare',     2016, 'Crate',   Y, Y],
  [387,  'Burnout',          'Rocket Boost', 'Rare',     2016, 'Crate',   Y, Y],
  [1092, 'Pixel Fire',       'Rocket Boost', 'Import',   2016, 'Crate',   Y, Y],
  [1542, 'Hypernova',        'Rocket Boost', 'Import',   2017, 'Crate',   Y, Y],
  [1552, 'Tachyon',          'Rocket Boost', 'Import',   2017, 'Crate',   Y, Y],
  [2789, 'Cherry Blossom',   'Rocket Boost', 'Limited',  2019, 'Event',   N, Y, { series: 'Lunar New Year' }],

  // ── Goal Explosions ───────────────────────────────────────────────────────
  [1903, 'Classic',          'Goal Explosion', 'Common',       2017, 'Starter',   N, N],
  [1905, 'Fireworks',        'Goal Explosion', 'Black Market', 2017, 'Crate',     Y, Y],
  [1907, 'Sub-Zero',         'Goal Explosion', 'Black Market', 2017, 'Crate',     Y, Y],
  [1908, 'Hellfire',         'Goal Explosion', 'Black Market', 2017, 'Crate',     Y, Y],
  [2044, 'Dueling Dragons',  'Goal Explosion', 'Black Market', 2018, 'Crate',     Y, Y],
  [2817, 'Atomizer',         'Goal Explosion', 'Black Market', 2019, 'Crate',     Y, Y],
  [3071, 'Singularity',      'Goal Explosion', 'Black Market', 2019, 'Crate',     Y, Y],
  [3953, 'Big Splash',       'Goal Explosion', 'Limited',      2019, 'Event',     Y, Y, { series: 'Beach Blast' }],
  [4118, 'Neuro-Agitator',   'Goal Explosion', 'Black Market', 2020, 'Blueprint', Y, Y],
  [4549, 'Gravity Bomb',     'Goal Explosion', 'Black Market', 2020, 'Blueprint', Y, Y],

  // ── Decals ────────────────────────────────────────────────────────────────
  [1435, 'Heatwave',         'Decal', 'Black Market', 2017, 'Crate',     N, Y],
  [1436, 'Labyrinth',        'Decal', 'Black Market', 2017, 'Crate',     N, Y],
  [1577, 'Biomass',          'Decal', 'Black Market', 2017, 'Crate',     N, Y],
  [1578, 'Hexed',            'Decal', 'Black Market', 2017, 'Crate',     Y, Y],
  [1579, 'Spectre',          'Decal', 'Black Market', 2017, 'Crate',     N, Y],
  [1684, '20XX',             'Decal', 'Black Market', 2017, 'Crate',     Y, Y],
  [2854, 'Dissolver',        'Decal', 'Black Market', 2019, 'Crate',     N, Y],
  [2966, 'Fire God',         'Decal', 'Black Market', 2019, 'Crate',     N, Y],
  [3239, 'Mainframe',        'Decal', 'Black Market', 2019, 'Crate',     Y, Y],
  [3460, 'Wet Paint',        'Decal', 'Black Market', 2019, 'Crate',     Y, Y],
  [4434, 'Tidal Stream',     'Decal', 'Black Market', 2020, 'Blueprint', N, Y],
  [4625, 'Stipple Gait',     'Decal', 'Black Market', 2020, 'Blueprint', N, Y],
  [4989, 'Interstellar',     'Decal', 'Black Market', 2021, 'Blueprint', Y, Y],

  // ── Trails, Toppers & Antennas ────────────────────────────────────────────
  [1948, 'Classic',          'Trail',   'Common',   2017, 'Starter', Y, Y, { aliases: ['Classic Trail'] }],
  [228,  'Royal Crown',      'Topper',  'Common',   2015, 'Drop',    Y, Y],
  [232,  'Halo',             'Topper',  'Uncommon', 2015, 'Drop',    Y, Y],
  [242,  "Witch's Hat",      'Topper',  'Uncommon', 2015, 'Drop',    Y, Y],
  [243,  'Wizard Hat',       'Topper',  'Uncommon', 2015, 'Drop',    Y, Y],
  [748,  'Unicorn',          'Topper',  'Uncommon', 2016, 'Drop',    Y, Y],
  [224,  'Gold Cap',         'Topper',  'Limited',  2015, 'Reward',  N, Y, { series: 'Alpha Reward' }],
  [6,    'Gold Nugget',      'Antenna', 'Limited',  2015, 'Reward',  N, Y, { series: 'Beta Reward' }],
];

export const ITEMS: readonly RLItem[] = ROWS.map(
  ([id, name, type, rarity, year, source, paintable, tradable, extra]) => ({
    id,
    name,
    type,
    rarity,
    year,
    source,
    paintable,
    tradable,
    ...extra,
  }),
);

export const ITEMS_BY_ID: ReadonlyMap<number, RLItem> = new Map(ITEMS.map((i) => [i.id, i]));

/** Two items can share a name (Classic GE / Classic Trail); this disambiguates. */
export function itemLabel(item: RLItem): string {
  const dupes = ITEMS.filter((i) => i.name === item.name).length;
  return dupes > 1 ? `${item.name} (${item.type})` : item.name;
}
