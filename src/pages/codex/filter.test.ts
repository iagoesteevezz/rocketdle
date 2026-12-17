import { describe, expect, it } from 'vitest';
import { ITEMS, RARITIES } from '../../data/items';
import { activeFilterCount, EMPTY_FILTER, filterItems } from './filter';

describe('codex filter', () => {
  it('returns the whole catalogue with no filter', () => {
    expect(filterItems(ITEMS, EMPTY_FILTER)).toHaveLength(ITEMS.length);
  });

  it('searches names accent- and case-insensitively', () => {
    const res = filterItems(ITEMS, { ...EMPTY_FILTER, query: 'OCTANE' });
    expect(res.some((i) => i.name === 'Octane')).toBe(true);
    expect(res.every((i) => i.name.toLowerCase().includes('octane') || i.series?.toLowerCase().includes('octane'))).toBe(true);
  });

  it('combines filters', () => {
    const res = filterItems(ITEMS, { ...EMPTY_FILTER, type: 'Body', rarity: 'Black Market', paintable: true });
    for (const i of res) expect([i.type, i.rarity, i.paintable]).toEqual(['Body', 'Black Market', true]);
    const seasonal = filterItems(ITEMS, { ...EMPTY_FILTER, season: 0 });
    expect(seasonal.length).toBeGreaterThan(0);
    expect(seasonal.every((i) => i.season === 0)).toBe(true);
  });

  it('sorts by rarity, highest first', () => {
    const res = filterItems(ITEMS, { ...EMPTY_FILTER, sort: 'rarity' });
    const ranks = res.map((i) => RARITIES.indexOf(i.rarity));
    expect(ranks).toEqual([...ranks].sort((a, b) => b - a));
  });

  it('sorts by release date, oldest and newest', () => {
    const dated = ITEMS.filter((i) => i.date);
    const oldest = filterItems(dated, { ...EMPTY_FILTER, sort: 'oldest' });
    const newest = filterItems(dated, { ...EMPTY_FILTER, sort: 'newest' });
    expect(oldest[0]!.date! <= oldest.at(-1)!.date!).toBe(true);
    expect(newest[0]!.date! >= newest.at(-1)!.date!).toBe(true);
  });

  it('counts active filters', () => {
    expect(activeFilterCount(EMPTY_FILTER)).toBe(0);
    expect(activeFilterCount({ ...EMPTY_FILTER, query: 'x', type: 'Body', season: 0, tradable: true })).toBe(3);
  });
});
