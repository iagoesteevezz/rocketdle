/**
 * Builds the data + images for the image-based modes (Silhouette, Goal Explosion, Higher or Lower)
 * from OpenRLApi (https://github.com/bitsfdb/OpenRLApi).
 *
 *   npm run modes:build            → fetch lists, download missing thumbnails, rebuild outputs
 *   npm run modes:build -- --force → also re-download thumbnails
 *
 * Outputs (all committed, the site never calls the API at runtime):
 *   public/modes/silhouette/<id>.webp     colour render (revealed on win)
 *   public/modes/silhouette/<id>-m.webp   white silhouette with alpha (tinted by CSS)
 *   public/modes/explosion/<id>.webp      goal explosion art
 *   src/data/bodies.json, src/data/explosions.json
 *
 * Broken extractions (wireframes, blank frames) are dropped by a coverage check, plus the
 * EXCLUDE list below for anything that slips through (reviewed by eye on a contact sheet).
 * Item artwork © Psyonix / Epic Games, used by a non-commercial fan project.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const API = 'https://api.velocityrl.tech';
const ROOT = join(import.meta.dirname, '..');
const RAW = join(ROOT, 'scripts', 'out', 'raw');
const FORCE = process.argv.includes('--force');
const HEADERS = { 'User-Agent': 'rocketdle-item-sync' };

/**
 * Reviewed by eye on contact sheets: broken extractions that pass the automatic check, and
 * goal explosions that are just an esports/brand logo (unfair or trivially easy to guess).
 */
const EXCLUDE = new Set<number>([
  // bodies: broken or not a car
  27, 30, 723, 1919, 2298, 7341, 10822,
  // goal explosions: team / brand logos
  5759, 7478, 7481, 7488, 7493, 7506, 7509, 7529, 7530, 8391, 8584, 8586, 8592, 8630, 8637, 8638, 8673,
  11247, 11255, 11556, 11558, 11560, 11614, 11717, 11719,
]);
/** Not real items, or near-identical tiered rewards ("S12 - Gold" vs "S12 - Diamond"). */
const EXCLUDE_NAME = /Drop$|^Mystery|^Random|^S\d+ - |\(20\d\d\)$|Esports|Gaming$/i;

const RARITIES = ['Common', 'Uncommon', 'Rare', 'Very Rare', 'Import', 'Exotic', 'Black Market', 'Limited'];

interface ApiProduct {
  id: number;
  name: string;
  category: string;
  quality: string;
  thumbnail_url?: string;
  hitbox?: string | null;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const clean = (n: string) =>
  n
    .replace(/^\([^)]*\)\s*/, '')
    .replace(/\{TM\}|™|®/g, '')
    .replace(/\s+/g, ' ')
    .trim();

async function getJSON<T>(url: string): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { headers: HEADERS });
    if (res.ok) return (await res.json()) as T;
    if (attempt >= 3) throw new Error(`${res.status} ${url}`);
    await sleep(1000 * (attempt + 1));
  }
}

async function listCategory(category: string): Promise<ApiProduct[]> {
  const out: ApiProduct[] = [];
  for (let offset = 0; ; offset += 250) {
    const page = await getJSON<{ meta: { total_filtered: number }; products: ApiProduct[] }>(
      `${API}/v2/rl/products?category=${encodeURIComponent(category)}&limit=250&offset=${offset}`,
    );
    out.push(...page.products);
    if (offset + 250 >= page.meta.total_filtered) break;
    await sleep(200);
  }
  return out;
}

/** Plays nice with the free API: a few requests at a time. */
async function pool<T>(items: T[], size: number, fn: (t: T) => Promise<void>) {
  let i = 0;
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (i < items.length) {
        const item = items[i++]!;
        await fn(item);
      }
    }),
  );
}

async function download(p: ApiProduct): Promise<Buffer | null> {
  const file = join(RAW, `${p.id}.png`);
  if (!FORCE && existsSync(file)) return readFileSync(file);
  if (!p.thumbnail_url?.startsWith('/thumbnails/')) return null;
  const res = await fetch(API + p.thumbnail_url, { headers: HEADERS });
  if (!res.ok) return null;
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf[0] !== 0x89 || buf[1] !== 0x50) return null;
  writeFileSync(file, buf);
  await sleep(120);
  return buf;
}

/**
 * Average colour saturation of the lit pixels. Esports/brand logos are white on black
 * (close to 0); real goal explosions are colourful.
 */
async function saturation(buf: Buffer): Promise<number> {
  const { data, info } = await sharp(buf).resize(64, 64, { fit: 'fill' }).flatten({ background: '#000' }).raw().toBuffer({ resolveWithObject: true });
  let sum = 0;
  let n = 0;
  for (let i = 0; i < data.length; i += info.channels) {
    const max = Math.max(data[i]!, data[i + 1]!, data[i + 2]!);
    const min = Math.min(data[i]!, data[i + 1]!, data[i + 2]!);
    if (max < 40) continue;
    sum += (max - min) / max;
    n++;
  }
  return n ? sum / n : 0;
}

/** Share of pixels that are clearly not background (renders sit on pure black). */
async function coverage(buf: Buffer): Promise<number> {
  const { data, info } = await sharp(buf).resize(96, 96, { fit: 'fill' }).flatten({ background: '#000' }).raw().toBuffer({ resolveWithObject: true });
  let on = 0;
  for (let i = 0; i < data.length; i += info.channels) {
    if (Math.max(data[i]!, data[i + 1]!, data[i + 2]!) > 24) on++;
  }
  return on / (info.width * info.height);
}

/** "Supernova III" / "Striker Legend" / "Standard Pink" → one family, so near-identical art never competes. */
const familyKey = (name: string) =>
  name
    .toLowerCase()
    .replace(/\s+(i{1,3}|iv|v|pro|legend|ultra|gxt|g1|green|orange|pink|purple|blue|red|gold)$/i, '')
    .trim();

function uniqueByName(list: ApiProduct[], byFamily = false): ApiProduct[] {
  const seen = new Map<string, ApiProduct>();
  for (const p of list.sort((a, b) => a.id - b.id)) {
    const name = clean(p.name);
    const key = byFamily ? familyKey(name) : name.toLowerCase();
    if (!name || name.includes(':') || /^Season \d|^RLCS|^\d{4} |Formula 1/i.test(name)) continue;
    if (EXCLUDE.has(p.id) || EXCLUDE_NAME.test(name)) continue;
    if (!RARITIES.includes(p.quality)) continue; // Legacy / Premium / Unknown
    if (!seen.has(key)) seen.set(key, { ...p, name });
  }
  return [...seen.values()];
}

mkdirSync(RAW, { recursive: true });

// ── Bodies → Silhouette ──────────────────────────────────────────────────────
{
  const outDir = join(ROOT, 'public', 'modes', 'silhouette');
  mkdirSync(outDir, { recursive: true });
  const bodies = uniqueByName(await listCategory('Body'));
  console.log(`Bodies: ${bodies.length} candidates`);
  const keep: { id: number; name: string; rarity: string; hitbox: string | null }[] = [];

  await pool(bodies, 4, async (p) => {
    if (EXCLUDE.has(p.id)) return;
    const buf = await download(p);
    if (!buf) return;
    const cov = await coverage(buf);
    if (cov < 0.1 || cov > 0.75) return; // wireframes / blank / not a car render

    // Hitbox lives on the detail endpoint only.
    let hitbox: string | null = null;
    try {
      hitbox = (await getJSON<{ hitbox?: string | null }>(`${API}/v2/rl/products/${p.id}`)).hitbox ?? null;
    } catch {
      /* optional */
    }

    const SIZE = 320;
    const base = sharp(buf).resize(SIZE, SIZE, { fit: 'contain', background: '#000' }).flatten({ background: '#000' });
    await base.clone().webp({ quality: 82 }).toFile(join(outDir, `${p.id}.webp`));
    // Silhouette: brightness → hard mask (blurred first to close gaps in dark tyres/windows).
    const mask = await base
      .clone()
      .greyscale()
      .linear(6, 0) // lift dark paint so the whole body counts
      .blur(1.2)
      .threshold(60)
      .extractChannel(0)
      .png()
      .toBuffer();
    await sharp({ create: { width: SIZE, height: SIZE, channels: 3, background: '#fff' } })
      .joinChannel(mask)
      .webp({ quality: 80, alphaQuality: 80 })
      .toFile(join(outDir, `${p.id}-m.webp`));
    keep.push({ id: p.id, name: p.name, rarity: p.quality, hitbox });
  });

  keep.sort((a, b) => a.id - b.id);
  writeFileSync(join(ROOT, 'src', 'data', 'bodies.json'), JSON.stringify(keep, null, 1) + '\n');
  console.log(`Bodies kept: ${keep.length}`);
}

// ── Goal explosions → Goal Explosion mode ────────────────────────────────────
{
  const outDir = join(ROOT, 'public', 'modes', 'explosion');
  mkdirSync(outDir, { recursive: true });
  const ges = uniqueByName(await listCategory('Goal Explosion'), true);
  console.log(`Goal explosions: ${ges.length} candidates`);
  const keep: { id: number; name: string; rarity: string }[] = [];

  await pool(ges, 4, async (p) => {
    if (EXCLUDE.has(p.id)) return;
    const buf = await download(p);
    if (!buf) return;
    const cov = await coverage(buf);
    if (cov < 0.12) return; // mostly black: nothing to look at
    const stats = await sharp(buf).stats();
    const spread = stats.channels.slice(0, 3).reduce((s, c) => s + c.stdev, 0) / 3;
    if (spread < 18) return; // flat colour / placeholder
    if ((await saturation(buf)) < 0.16) return; // white-on-black team / brand logo
    await sharp(buf).resize(320, 320, { fit: 'cover' }).flatten({ background: '#000' }).webp({ quality: 80 }).toFile(join(outDir, `${p.id}.webp`));
    keep.push({ id: p.id, name: p.name, rarity: p.quality });
  });

  keep.sort((a, b) => a.id - b.id);
  writeFileSync(join(ROOT, 'src', 'data', 'explosions.json'), JSON.stringify(keep, null, 1) + '\n');
  console.log(`Goal explosions kept: ${keep.length}`);
}
