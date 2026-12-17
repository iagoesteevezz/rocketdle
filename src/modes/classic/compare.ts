import { RARITIES, TYPE_GROUP, type RLItem } from '../../data/items';

export type Status = 'correct' | 'partial' | 'wrong';
/** Direction the *secret* lies in relative to the guess. */
export type Direction = 'up' | 'down';

export interface CellResult {
  status: Status;
  direction?: Direction;
}

export const ATTRIBUTES = ['type', 'rarity', 'added', 'paintable', 'tradable'] as const;
export type AttributeKey = (typeof ATTRIBUTES)[number];

export type GuessResult = Record<AttributeKey, CellResult>;

/** Product numbers this close count as "added around the same time". */
export const ADDED_CLOSE = 250;

export const ATTRIBUTE_META: Record<AttributeKey, { label: string; help: string }> = {
  type: {
    label: 'Type',
    help: 'Item slot. Yellow = same family (Car parts: Body/Decal/Wheels · Effects: Boost/Trail/Goal Explosion · Attachments: Topper/Antenna).',
  },
  rarity: {
    label: 'Rarity',
    help: 'Common → Uncommon → Rare → Very Rare → Import → Exotic → Black Market → Limited. Yellow = one tier away. Arrow points to the secret.',
  },
  added: {
    label: 'Added',
    help: `The game's product number. Items are numbered as they're added, so ↑ means the secret came out later and ↓ earlier. Yellow = within ${ADDED_CLOSE}.`,
  },
  paintable: { label: 'Paintable', help: 'Whether the item can come in painted variants.' },
  tradable: { label: 'Tradable', help: 'Whether the item could be traded between players (before trading was retired).' },
};

function ordinal(guess: number, secret: number, close: number): CellResult {
  if (guess === secret) return { status: 'correct' };
  return {
    status: Math.abs(guess - secret) <= close ? 'partial' : 'wrong',
    direction: secret > guess ? 'up' : 'down',
  };
}

const exact = (a: unknown, b: unknown): CellResult => ({ status: a === b ? 'correct' : 'wrong' });

export function compareItems(guess: RLItem, secret: RLItem): GuessResult {
  return {
    type:
      guess.type === secret.type
        ? { status: 'correct' }
        : { status: TYPE_GROUP[guess.type] === TYPE_GROUP[secret.type] ? 'partial' : 'wrong' },
    rarity: ordinal(RARITIES.indexOf(guess.rarity), RARITIES.indexOf(secret.rarity), 1),
    added: ordinal(guess.id, secret.id, ADDED_CLOSE),
    paintable: exact(guess.paintable, secret.paintable),
    tradable: exact(guess.tradable, secret.tradable),
  };
}
