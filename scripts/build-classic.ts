/**
 * Builds the Classic catalogue (also used by Higher or Lower).
 *
 *   npm run items:build            → rebuild src/data/catalog.json + missing thumbnails
 *   npm run items:build -- --force → re-download every thumbnail
 *
 * - Item data (name, slot, rarity, paintable, tradable) comes from the in-game product dump in
 *   `@rocketleagueapi/items`.
 * - Thumbnails come from OpenRLApi (https://github.com/bitsfdb/OpenRLApi), same product ids,
 *   cached in scripts/out/raw/ and written to public/items/<id>.webp (160px).
 *   Decal thumbnails are paint masks, stored as alpha masks and tinted by rarity in the UI.
 *   Broken extractions (blank or wireframe) get no image and show the type glyph instead.
 * - `answer` marks items that can be the daily secret: Rare or better, not Limited, so the
 *   answer is something players recognise. Every item can be guessed.
 *
 * Item artwork © Psyonix / Epic Games, used by a non-commercial fan project.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import sharp from 'sharp';

const API = 'https://api.velocityrl.tech';
const ROOT = join(import.meta.dirname, '..');
const RAW = join(ROOT, 'scripts', 'out', 'raw');
const OUT = join(ROOT, 'public', 'items');
const FORCE = process.argv.includes('--force');
const HEADERS = { 'User-Agent': 'rocketdle-item-sync' };
const SIZE = 160;

const TYPES = ['Body', 'Decal', 'Wheels', 'Rocket Boost', 'Goal Explosion', 'Trail', 'Topper', 'Antenna'];
const RARITIES = ['Common', 'Uncommon', 'Rare', 'Very Rare', 'Import', 'Exotic', 'Black Market', 'Limited'];
const ANSWER_RARITIES = new Set(['Rare', 'Very Rare', 'Import', 'Exotic', 'Black Market']);

/** Thumbnails checked by eye that pass the automatic check but are broken. */
const BROKEN = new Set([25, 30, 31, 2070, 376, 731, 822, 825, 1580, 1656, 27, 723, 1919, 2298]);

/** The original 73 hand-picked items stay in, whatever the filters say. */
const CURATED = new Set([
  23, 22, 25, 26, 29, 30, 31, 403, 402, 803, 1018, 1416, 1568, 1603, 1624, 2070, 4284, 376, 358, 359, 363, 374, 386,
  731, 822, 825, 1580, 1656, 1661, 63, 33, 36, 53, 62, 45, 32, 384, 387, 1092, 1542, 1552, 2789, 1903, 1905, 1907,
  1908, 2044, 2817, 3071, 3953, 4118, 4549, 1435, 1436, 1577, 1578, 1579, 1684, 2854, 2966, 3239, 3460, 4434, 4625,
  4989, 1948, 228, 232, 242, 243, 748, 224, 6,
]);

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
const parsed = join(dirname(require.resolve('@rocketleagueapi/items/package.json')), 'dist', 'esm', 'parsed');
const load = <T>(f: string): T => JSON.parse(readFileSync(join(parsed, f), 'utf8')) as T;
const products = load<Record<string, Product>>('products.json');
const slots = load<Record<string, string>>('slots.json');
const qualities = load<Record<string, string>>('qualities.json');

const clean = (n: string) =>
  n
    .replace(/^\([^)]*\)\s*/, '')
    .replace(/\{TM\}|™|®/g, '')
    .replace(/\s+/g, ' ')
    .trim();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ── 1. Pick the items ────────────────────────────────────────────────────────
interface Entry {
  id: number;
  name: string;
  type: string;
  rarity: string;
  paintable: boolean;
  tradable: boolean;
  img: 'icon' | 'mask' | null;
  answer: boolean;
}

/** Goal explosions that passed the logo/variant filters of the Goal Explosion mode. */
const GOOD_EXPLOSIONS = new Set(
  (JSON.parse(readFileSync(join(ROOT, 'src', 'data', 'explosions.json'), 'utf8')) as { id: number }[]).map((e) => e.id),
);

/**
 * Whether an item makes a fair daily answer (it can always be guessed). Very Rare antennas and
 * toppers are almost all sports-team licences (NBA flags, MLB caps, NFL helmets), and many goal
 * explosions are just esports logos: both make dull, near-identical answers.
 */
function isAnswer(id: number, type: string, rarity: string, name: string): boolean {
  if (CURATED.has(id)) return true;
  if (!ANSWER_RARITIES.has(rarity)) return false;
  if ((type === 'Antenna' || type === 'Topper') && rarity === 'Very Rare') return false;
  if (type === 'Goal Explosion' && !GOOD_EXPLOSIONS.has(id)) return false;
  return !/Preview/i.test(name);
}

const entries = new Map<number, Entry>();
const seen = new Set<string>();
for (const [idStr, p] of Object.entries(products).sort((a, b) => Number(a[0]) - Number(b[0]))) {
  const id = Number(idStr);
  const type = slots[p.slot] ?? '';
  const rarity = qualities[p.quality] ?? '';
  const name = clean(p.name);
  const curated = CURATED.has(id);
  if (!curated) {
    if (!TYPES.includes(type) || !RARITIES.includes(rarity)) continue; // Legacy, Premium, banners…
    if (p.blueprint || p.currency || p.special !== 0) continue;
    if (name.includes(':')) continue; // car-specific variants
    if (/^Season \d+|^Formula 1|^RLCS|^\d{4} |Drop$|^Mystery|^Random/i.test(name)) continue;
    if (/ (Blue|Green|Pink|Purple|Red|Yellow|Orange)$/.test(name)) continue; // legacy colour variants
    if (type === 'Antenna' && rarity === 'Common') continue; // country flags / sports team antennas
  }
  const key = `${type}|${name.toLowerCase()}`;
  if (seen.has(key)) continue;
  seen.add(key);
  entries.set(id, {
    id,
    name,
    type,
    rarity,
    paintable: p.paintable,
    tradable: p.tradable,
    img: null,
    answer: isAnswer(id, type, rarity, name),
  });
}
console.log(`Catalogue: ${entries.size} items`);

// ── 2. Thumbnail URLs from OpenRLApi (listed per category, 250 a page) ──────
const thumbUrl = new Map<number, string>();
for (const category of ['Body', 'Wheels', 'Rocket Boost', 'Goal Explosion', 'Topper', 'Antenna', 'Trail', 'Decal']) {
  for (let offset = 0; ; offset += 250) {
    const res = await fetch(`${API}/v2/rl/products?category=${encodeURIComponent(category)}&limit=250&offset=${offset}`, { headers: HEADERS });
    if (!res.ok) throw new Error(`${res.status} listing ${category}`);
    const page = (await res.json()) as { meta: { total_filtered: number }; products: { id: number; thumbnail_url?: string }[] };
    for (const p of page.products) if (p.thumbnail_url?.startsWith('/thumbnails/')) thumbUrl.set(p.id, p.thumbnail_url);
    if (offset + 250 >= page.meta.total_filtered) break;
    await sleep(200);
  }
}

// ── 3. Download, check and convert ──────────────────────────────────────────
mkdirSync(RAW, { recursive: true });
mkdirSync(OUT, { recursive: true });

async function coverage(buf: Buffer): Promise<number> {
  const { data, info } = await sharp(buf).resize(64, 64, { fit: 'fill' }).flatten({ background: '#000' }).raw().toBuffer({ resolveWithObject: true });
  let on = 0;
  for (let i = 0; i < data.length; i += info.channels) if (Math.max(data[i]!, data[i + 1]!, data[i + 2]!) > 24) on++;
  return on / (info.width * info.height);
}

let downloaded = 0;
const queue = [...entries.values()];
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (queue.length) {
      const e = queue.shift()!;
      if (BROKEN.has(e.id)) continue;
      const raw = join(RAW, `${e.id}.png`);
      const out = join(OUT, `${e.id}.webp`);
      try {
        if (FORCE || !existsSync(raw)) {
          const url = thumbUrl.get(e.id);
          if (!url) continue;
          const res = await fetch(API + url, { headers: HEADERS });
          if (!res.ok) continue;
          const buf = Buffer.from(await res.arrayBuffer());
          if (buf[0] !== 0x89 || buf[1] !== 0x50) continue;
          writeFileSync(raw, buf);
          downloaded++;
          await sleep(100);
        }
        const buf = readFileSync(raw);
        const kind = e.type === 'Decal' ? 'mask' : 'icon';
        if (kind === 'icon' && (await coverage(buf)) < 0.05) continue; // blank / wireframe
        if (FORCE || !existsSync(out)) {
          const resized = sharp(buf).resize(SIZE, SIZE, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } });
          let img = resized;
          if (kind === 'mask') {
            const lum = await resized.flatten({ background: '#000' }).greyscale().extractChannel(0).png().toBuffer();
            img = sharp({ create: { width: SIZE, height: SIZE, channels: 3, background: '#fff' } }).joinChannel(lum);
          }
          await img.webp({ quality: 80, alphaQuality: 85 }).toFile(out);
        }
        e.img = kind;
      } catch {
        /* no image: the UI shows the type glyph */
      }
    }
  }),
);

const list = [...entries.values()].sort((a, b) => a.id - b.id);
writeFileSync(join(ROOT, 'src', 'data', 'catalog.json'), JSON.stringify(list) + '\n');
const withImg = list.filter((e) => e.img).length;
console.log(`Downloaded ${downloaded} new thumbnails · ${withImg}/${list.length} items have an image · ${list.filter((e) => e.answer).length} can be the daily answer`);
