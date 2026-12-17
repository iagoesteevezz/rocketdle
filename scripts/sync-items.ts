/**
 * Keeps src/data/items.ts honest against the in-game product dump in
 * `@rocketleagueapi/items`.
 *
 *   npm run items:check        → validate every curated item (exit 1 on mismatch)
 *   npm run items:candidates   → also write scripts/out/candidates.json: playable
 *                                items from the dump that are not in the game yet,
 *                                ready to paste into items.ts once you add year/source.
 *
 * Runs with Node >= 22.18 / 24 (native TypeScript type stripping), no build step.
 */
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { ITEMS, ITEM_TYPES, RARITIES } from '../src/data/items.ts';

interface Product {
  name: string;
  blueprint: boolean;
  special: number;
  paintable: boolean;
  currency: boolean;
  quality: number;
  slot: number;
  tradable: boolean;
}

const require = createRequire(import.meta.url);
const pkgDir = dirname(require.resolve('@rocketleagueapi/items/package.json'));
const parsed = join(pkgDir, 'dist', 'esm', 'parsed');
const load = <T>(file: string): T => JSON.parse(readFileSync(join(parsed, file), 'utf8')) as T;

const products = load<Record<string, Product>>('products.json');
const slots = load<Record<string, string>>('slots.json');
const qualities = load<Record<string, string>>('qualities.json');

/** "(Alpha Reward) Gold Rush" → "Gold Rush" */
const cleanName = (name: string) => name.replace(/^\([^)]*\)\s*/, '').trim();

// ── 1. Validate curated items ────────────────────────────────────────────────
let errors = 0;
const fail = (msg: string) => {
  errors++;
  console.error(`  ✗ ${msg}`);
};

console.log(`Checking ${ITEMS.length} curated items against @rocketleagueapi/items…`);
const seen = new Set<number>();
for (const item of ITEMS) {
  if (seen.has(item.id)) fail(`duplicate id ${item.id} (${item.name})`);
  seen.add(item.id);

  const p = products[String(item.id)];
  if (!p) {
    fail(`#${item.id} ${item.name}: id not found in dump`);
    continue;
  }
  const tag = `#${item.id} ${item.name}`;
  if (cleanName(p.name) !== item.name) fail(`${tag}: name is "${p.name}" in dump`);
  if (slots[p.slot] !== item.type) fail(`${tag}: type ${item.type} ≠ ${slots[p.slot]}`);
  if (qualities[p.quality] !== item.rarity) fail(`${tag}: rarity ${item.rarity} ≠ ${qualities[p.quality]}`);
  if (p.paintable !== item.paintable) fail(`${tag}: paintable ${item.paintable} ≠ ${p.paintable}`);
  if (p.tradable !== item.tradable) fail(`${tag}: tradable ${item.tradable} ≠ ${p.tradable}`);
  if (item.year < 2015 || item.year > new Date().getFullYear()) fail(`${tag}: suspicious year ${item.year}`);
}
console.log(errors ? `${errors} problem(s) found.` : '✓ All curated items match the dump.');

// ── 2. Optional: list playable candidates ────────────────────────────────────
if (process.argv.includes('--candidates')) {
  const playableTypes = new Set<string>(ITEM_TYPES);
  const playableRarities = new Set<string>(RARITIES);
  const taken = new Set(ITEMS.map((i) => `${i.type}|${i.name}`));
  const out: unknown[] = [];

  for (const [id, p] of Object.entries(products)) {
    const type = slots[p.slot] ?? '';
    const rarity = qualities[p.quality] ?? '';
    const name = cleanName(p.name);
    const key = `${type}|${name}`;
    if (!playableTypes.has(type) || !playableRarities.has(rarity)) continue; // Legacy, Premium, banners…
    if (p.blueprint || p.currency || p.special !== 0) continue; // blueprints, special editions
    if (name.includes(':')) continue; // car-specific variants ("Dominus GT: Sunburst")
    if (/^Season \d+|^Formula 1|^RLCS|^\d{4} /i.test(name)) continue; // ranked/esports/licensed spam
    if (/ (Blue|Green|Pink|Purple|Red|Yellow|Orange)$/.test(name)) continue; // legacy colour variants
    if (taken.has(key)) continue;
    taken.add(key);
    out.push({ id: Number(id), name, type, rarity, paintable: p.paintable, tradable: p.tradable, year: null, source: null });
  }

  const outDir = join(import.meta.dirname, 'out');
  mkdirSync(outDir, { recursive: true });
  const file = join(outDir, 'candidates.json');
  writeFileSync(file, JSON.stringify(out, null, 2));
  console.log(`Wrote ${out.length} candidates to ${file}. Fill in year + source, then add them to ROWS.`);
}

process.exit(errors ? 1 : 0);
