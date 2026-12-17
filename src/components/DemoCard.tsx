import type { CSSProperties } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { ITEMS_BY_ID } from '../data/items';
import { REVEAL_STAGGER_MS } from '../lib/motion';
import { ItemIcon } from './ItemIcon';

type Tile = { label: string; value: string; status: 'correct' | 'partial' | 'wrong'; dir?: 'up' | 'down' };

/** A fixed example guess (Fennec against a hidden Black Market decal), flipped once on load. */
const TILES: Tile[] = [
  { label: 'Type', value: 'Body', status: 'partial' },
  { label: 'Rarity', value: 'Import', status: 'wrong', dir: 'up' },
  { label: 'Year', value: '2019', status: 'partial', dir: 'up' },
  { label: 'Season', value: 'Legacy 11', status: 'wrong', dir: 'up' },
  { label: 'Origin', value: 'Crate', status: 'correct' },
  { label: 'Paintable', value: 'Yes', status: 'correct' },
];

export function DemoCard() {
  const fennec = ITEMS_BY_ID.get(4284)!;
  return (
    <figure className="demo" aria-label="Example guess: Fennec compared with the secret item">
      <div className="demo__guess">
        <ItemIcon item={fennec} size={64} />
        <div>
          <span className="demo__hint">Your guess</span>
          <strong>Fennec</strong>
        </div>
        <span className="demo__secret" aria-hidden="true">
          ?
        </span>
      </div>
      <div className="demo__tiles">
        {TILES.map((t, i) => (
          <div
            key={t.label}
            className={`demo__tile cell--${t.status}`}
            style={{ '--delay': `${600 + i * REVEAL_STAGGER_MS}ms` } as CSSProperties}
          >
            <span className="demo__label">{t.label}</span>
            <span className="demo__value">
              {t.value}
              {t.dir === 'up' && <ArrowUp size={14} strokeWidth={2.6} />}
              {t.dir === 'down' && <ArrowDown size={14} strokeWidth={2.6} />}
            </span>
          </div>
        ))}
      </div>
    </figure>
  );
}
