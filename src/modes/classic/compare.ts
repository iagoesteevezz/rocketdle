import { ORIGIN_GROUP, RARITIES, TYPE_GROUP, type RLItem } from '../../data/items';

/** `unknown`: one of the two items has no data for this attribute, so no hint either way. */
export type Status = 'correct' | 'partial' | 'wrong' | 'unknown';
/** Direction the *secret* lies in relative to the guess. */
export type Direction = 'up' | 'down';

export interface CellResult {
  status: Status;
  direction?: Direction;
}

export const ATTRIBUTES = ['type', 'rarity', 'year', 'origin', 'paintable', 'tradable'] as const;
export type AttributeKey = (typeof ATTRIBUTES)[number];

export type GuessResult = Record<AttributeKey, CellResult>;

export const ATTRIBUTE_META: Record<AttributeKey, { label: string; help: string }> = {
  type: {
    label: 'Type',
    help: 'Item slot. Yellow = same family (Car parts: Body/Decal/Wheels · Effects: Boost/Trail/Goal Explosion · Attachments: Topper/Antenna).',
  },
  rarity: {
    label: 'Rarity',
    help: 'Common → Uncommon → Rare → Very Rare → Import → Exotic → Black Market → Limited. Yellow = one tier away. Arrow points to the secret.',
  },
  year: {
    label: 'Year',
    help: 'Release year. Yellow = one year away. Arrow points to the secret (↑ newer, ↓ older). “?” = no release date on record for that item.',
  },
  origin: {
    label: 'Origin',
    help: 'How it first entered the game. Yellow = same family (Free: Starter · Loot: Crate/Blueprint · Purchase: Item Shop/DLC · Earned: Rocket Pass/Event/Reward). Hover a cell for the exact series.',
  },
  paintable: { label: 'Paintable', help: 'Whether the item can come in painted variants.' },
  tradable: { label: 'Tradable', help: 'Whether the item could be traded between players (before trading was retired).' },
};

const UNKNOWN: CellResult = { status: 'unknown' };

function ordinal(guess: number | undefined, secret: number | undefined): CellResult {
  if (guess === undefined || secret === undefined) return UNKNOWN;
  if (guess === secret) return { status: 'correct' };
  return {
    status: Math.abs(guess - secret) === 1 ? 'partial' : 'wrong',
    direction: secret > guess ? 'up' : 'down',
  };
}

function grouped<K extends string>(guess: K | undefined, secret: K | undefined, groups: Record<K, string>): CellResult {
  if (guess === undefined || secret === undefined) return UNKNOWN;
  if (guess === secret) return { status: 'correct' };
  return { status: groups[guess] === groups[secret] ? 'partial' : 'wrong' };
}

const exact = (a: unknown, b: unknown): CellResult => ({ status: a === b ? 'correct' : 'wrong' });

export function compareItems(guess: RLItem, secret: RLItem): GuessResult {
  return {
    type: grouped(guess.type, secret.type, TYPE_GROUP),
    rarity: ordinal(RARITIES.indexOf(guess.rarity), RARITIES.indexOf(secret.rarity)),
    year: ordinal(guess.year, secret.year),
    origin: grouped(guess.origin, secret.origin, ORIGIN_GROUP),
    paintable: exact(guess.paintable, secret.paintable),
    tradable: exact(guess.tradable, secret.tradable),
  };
}
