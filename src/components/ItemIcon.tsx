import type { CSSProperties } from 'react';
import { Bomb, Car, Crown, Disc3, Flame, RadioTower, Sticker, Wind, type LucideIcon } from 'lucide-react';
import type { ItemType, RLItem } from '../data/items';

export const TYPE_ICON: Record<ItemType, LucideIcon> = {
  Body: Car,
  Decal: Sticker,
  Wheels: Disc3,
  'Rocket Boost': Flame,
  'Goal Explosion': Bomb,
  Trail: Wind,
  Topper: Crown,
  Antenna: RadioTower,
};

export const rarityClass = (rarity: string) => `rarity-${rarity.toLowerCase().replace(/\s+/g, '-')}`;

const thumbUrl = (id: number) => `${import.meta.env.BASE_URL}items/${id}.webp`;

/**
 * Item thumbnail.
 *  - icon:  in-game render
 *  - mask:  decal paint mask, tinted with the rarity colour
 *  - none:  rarity-tinted type glyph
 */
export function ItemIcon({ item, size = 40 }: { item: RLItem; size?: number }) {
  const kind = item.img;
  const src = thumbUrl(item.id);
  const Icon = TYPE_ICON[item.type];

  return (
    <span className={`item-icon ${rarityClass(item.rarity)}`} style={{ width: size, height: size }} aria-hidden="true">
      {kind === 'icon' && <img src={src} alt="" loading="lazy" decoding="async" width={size} height={size} />}
      {kind === 'mask' && (
        <span className="item-icon__mask" style={{ '--mask': `url("${src}")` } as CSSProperties} />
      )}
      {!kind && <Icon size={Math.round(size * 0.5)} strokeWidth={1.75} />}
    </span>
  );
}
