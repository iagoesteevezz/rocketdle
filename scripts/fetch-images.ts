/**
 * Builds item thumbnails from OpenRLApi (https://github.com/bitsfdb/OpenRLApi).
 *
 *   npm run items:images            → download missing originals, (re)build all WebPs
 *   npm run items:images -- --force → re-download originals too
 *
 * Pipeline: API PNG → scripts/out/raw/<id>.png (cache, gitignored)
 *                   → public/items/<id>.webp (160px, self-hosted, no API calls at runtime)
 *                   → src/data/images.json  ({ id: "icon" | "mask" }) read by <ItemIcon>.
 *
 * OpenRLApi uses the same product ids as @rocketleagueapi/items, so ids map 1:1.
 * Item artwork belongs to Psyonix / Epic Games; Rocketdle uses it as a non-commercial fan project.
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { ITEMS, type RLItem } from '../src/data/items.ts';

const API = 'https://api.velocityrl.tech';
const ROOT = join(import.meta.dirname, '..');
const RAW = join(ROOT, 'scripts', 'out', 'raw');
const OUT = join(ROOT, 'public', 'items');
const MANIFEST = join(ROOT, 'src', 'data', 'images.json');
const FORCE = process.argv.includes('--force');
const HEADERS = { 'User-Agent': 'rocketdle-item-sync' };
const SIZE = 160;

/**
 * Thumbnails that come out of the extraction pipeline broken (wireframes, blank,
 * texture atlases). Reviewed by eye — these keep the styled placeholder.
 */
const BROKEN = new Set([25, 30, 31, 2070, 376, 731, 822, 825, 1580, 1656]);

/** Decal thumbnails are greyscale paint masks, not renders: the UI tints them by rarity. */
const kindOf = (item: RLItem): 'icon' | 'mask' => (item.type === 'Decal' ? 'mask' : 'icon');

const isPng = (b: Buffer) => b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function download(item: RLItem, file: string): Promise<void> {
  const meta = await fetch(`${API}/v2/rl/products/${item.id}`, { headers: HEADERS });
  if (!meta.ok) throw new Error(`product ${meta.status}`);
  const { thumbnail_url } = (await meta.json()) as { thumbnail_url?: string };
  if (!thumbnail_url?.startsWith('/thumbnails/')) throw new Error('no thumbnail');
  const img = await fetch(API + thumbnail_url, { headers: HEADERS });
  if (!img.ok) throw new Error(`thumbnail ${img.status}`);
  const buf = Buffer.from(await img.arrayBuffer());
  if (!isPng(buf)) throw new Error('not a PNG');
  writeFileSync(file, buf);
  await sleep(150); // be polite to a free community API
}

mkdirSync(RAW, { recursive: true });
mkdirSync(OUT, { recursive: true });

const manifest: Record<string, 'icon' | 'mask'> = {};
const skipped: string[] = [];
let bytes = 0;

for (const item of ITEMS) {
  const raw = join(RAW, `${item.id}.png`);
  const out = join(OUT, `${item.id}.webp`);
  if (BROKEN.has(item.id)) {
    rmSync(out, { force: true });
    skipped.push(`#${item.id} ${item.name}: marked broken`);
    continue;
  }
  try {
    if (FORCE || !existsSync(raw)) await download(item, raw);
    const kind = kindOf(item);
    const resized = sharp(readFileSync(raw)).resize(SIZE, SIZE, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } });
    let img = resized;
    if (kind === 'mask') {
      // Luminance → alpha on a white canvas, so a plain CSS `mask-image` (alpha mode) works everywhere.
      const lum = await resized.flatten({ background: '#000' }).greyscale().extractChannel(0).png().toBuffer();
      img = sharp({ create: { width: SIZE, height: SIZE, channels: 3, background: '#fff' } }).joinChannel(lum);
    }
    const buf = await img.webp({ quality: 82, alphaQuality: 90 }).toBuffer();
    writeFileSync(out, buf);
    bytes += buf.length;
    manifest[item.id] = kind;
  } catch (e) {
    skipped.push(`#${item.id} ${item.name}: ${(e as Error).message}`);
  }
}

// Old PNG output from earlier versions of this script.
for (const item of ITEMS) rmSync(join(OUT, `${item.id}.png`), { force: true });

writeFileSync(MANIFEST, JSON.stringify(manifest, null, 0) + '\n');
console.log(`${Object.keys(manifest).length}/${ITEMS.length} thumbnails · ${Math.round(bytes / 1024)} kB total`);
if (skipped.length) console.log(`Placeholder used for:\n  ${skipped.join('\n  ')}`);
