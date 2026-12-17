import type { CSSProperties } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { ITEMS_BY_ID } from '../data/items';
import { useT, type Text } from '../lib/i18n';
import { REVEAL_STAGGER_MS } from '../lib/motion';
import { ItemIcon } from './ItemIcon';

type Tile = { label: Text; value: Text; status: 'correct' | 'partial' | 'wrong'; dir?: 'up' | 'down' };

/** A fixed example guess (Fennec against a hidden Black Market decal), flipped once on load. */
const TILES: Tile[] = [
  { label: { en: 'Type', es: 'Tipo' }, value: { en: 'Body', es: 'Coche' }, status: 'partial' },
  { label: { en: 'Rarity', es: 'Rareza' }, value: { en: 'Import', es: 'Import' }, status: 'wrong', dir: 'up' },
  { label: { en: 'Year', es: 'Año' }, value: { en: '2019', es: '2019' }, status: 'partial', dir: 'up' },
  { label: { en: 'Season', es: 'Temporada' }, value: { en: 'Legacy 11', es: 'Legacy 11' }, status: 'wrong', dir: 'up' },
  { label: { en: 'Origin', es: 'Origen' }, value: { en: 'Crate', es: 'Caja' }, status: 'correct' },
  { label: { en: 'Paintable', es: 'Pintable' }, value: { en: 'Yes', es: 'Sí' }, status: 'correct' },
];

export function DemoCard() {
  const t = useT();
  const fennec = ITEMS_BY_ID.get(4284)!;
  return (
    <figure className="demo" aria-label={t({ en: 'Example guess: Fennec compared with the secret item', es: 'Intento de ejemplo: el Fennec comparado con el objeto secreto' })}>
      <div className="demo__guess">
        <ItemIcon item={fennec} size={64} />
        <div>
          <span className="demo__hint">{t({ en: 'Your guess', es: 'Tu intento' })}</span>
          <strong>Fennec</strong>
        </div>
        <span className="demo__secret" aria-hidden="true">
          ?
        </span>
      </div>
      <div className="demo__tiles">
        {TILES.map((tile, i) => (
          <div
            key={tile.label.en}
            className={`demo__tile cell--${tile.status}`}
            style={{ '--delay': `${600 + i * REVEAL_STAGGER_MS}ms` } as CSSProperties}
          >
            <span className="demo__label">{t(tile.label)}</span>
            <span className="demo__value">
              {t(tile.value)}
              {tile.dir === 'up' && <ArrowUp size={14} strokeWidth={2.6} />}
              {tile.dir === 'down' && <ArrowDown size={14} strokeWidth={2.6} />}
            </span>
          </div>
        ))}
      </div>
    </figure>
  );
}
