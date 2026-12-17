/**
 * Adds release year and origin to the Classic catalogue.
 *
 *   npm run items:history            → uses cached sources in scripts/out/ when present
 *   npm run items:history -- --fresh → re-downloads both sources
 *
 * Sources (data only, no images):
 *  - RL Garage item data (rocket-league.com), as published by github.com/kaiserdj/rl-garage-assets:
 *    per-item release date, crate/blueprint series, and whether it drops as a blueprint.
 *  - Rocket League Wiki on Fandom (rocketleague.fandom.com, CC BY-SA): crate, blueprint series,
 *    Rocket Pass, season, event and Item Shop pages, with their dates and item tables, plus
 *    individual item pages.
 *
 * Output: src/data/history.json = { [id]: { y?: year, d?: "YYYY-MM-DD", o?: origin, s?: detail } }.
 * Items without data are left out; the game shows "?" for them and never picks them as the answer.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const OUT = join(ROOT, 'scripts', 'out');
const FRESH = process.argv.includes('--fresh');
const UA = { 'User-Agent': 'rocketdle-data/1.0 (non-commercial fan game)' };
const WIKI = 'https://rocketleague.fandom.com/api.php';
const GARAGE = 'https://raw.githubusercontent.com/kaiserdj/rl-garage-assets/main/output/data.json';

export const ORIGINS = ['Starter', 'Crate / Blueprint', 'Rocket Pass', 'Item Shop', 'Event', 'Reward', 'DLC'] as const;
type Origin = (typeof ORIGINS)[number];

interface CatalogItem {
  id: number;
  name: string;
  type: string;
}
interface History {
  y?: number;
  d?: string;
  /** Index into src/data/seasons.json (needs a full date). */
  n?: number;
  o?: Origin;
  s?: string;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

async function cached<T>(file: string, load: () => Promise<T>): Promise<T> {
  const path = join(OUT, file);
  if (!FRESH && existsSync(path)) return JSON.parse(readFileSync(path, 'utf8')) as T;
  const data = await load();
  writeFileSync(path, JSON.stringify(data));
  return data;
}

async function wiki<T>(query: string): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`${WIKI}?format=json&${query}`, { headers: UA });
    if (res.ok) return (await res.json()) as T;
    if (attempt >= 3) throw new Error(`wiki ${res.status}`);
    await sleep(2000 * (attempt + 1));
  }
}

type PagesResponse = {
  query: {
    normalized?: { from: string; to: string }[];
    redirects?: { from: string; to: string }[];
    pages: Record<string, { title: string; revisions?: { slots: { main: { '*': string } } }[] }>;
  };
};

/** Wikitext for many titles, 50 per request; keys are the titles as asked. */
async function wikiTexts(titles: string[]): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (let i = 0; i < titles.length; i += 50) {
    const batch = titles.slice(i, i + 50);
    const j = await wiki<PagesResponse>(
      `action=query&prop=revisions&rvprop=content&rvslots=main&redirects=1&titles=${encodeURIComponent(batch.join('|'))}`,
    );
    const back: Record<string, string> = {};
    for (const n of j.query.normalized ?? []) back[n.to] = n.from;
    for (const r of j.query.redirects ?? []) back[r.to] = back[r.from] ?? r.from;
    for (const p of Object.values(j.query.pages)) {
      const text = p.revisions?.[0]?.slots.main['*'];
      if (text) out[back[p.title] ?? p.title] = text;
    }
    process.stdout.write(`  wiki ${Math.min(i + 50, titles.length)}/${titles.length}\r`);
    await sleep(1200);
  }
  return out;
}

const iso = (y: string, m: number, d: string) => `${y}-${String(m).padStart(2, '0')}-${d.padStart(2, '0')}`;

/** First date in a wiki page: infobox released/startdate, else "released on Month D, YYYY" prose. */
function pageDate(w: string): string | null {
  let m = /\|\s*(?:released?|startdate)\s*=\s*(?:\{\{#formatdate:)?\s*(\d{4})-(\d{2})-(\d{2})/i.exec(w);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = new RegExp(`(?:released|introduced|started|began|launched|available)[^.\\n]{0,80}?(${MONTHS.join('|')}) (\\d{1,2})(?:st|nd|rd|th)?,? (20\\d\\d)`, 'i').exec(w);
  if (m) return iso(m[3]!, MONTHS.indexOf(m[1]!.toLowerCase()) + 1, m[2]!);
  return null;
}

/** "1st July 2019" (RL Garage) → "2019-07-01". */
function garageDate(s: string | undefined): string | null {
  const m = /(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+)\s+(\d{4})/.exec(s ?? '');
  if (!m) return null;
  const month = MONTHS.indexOf(m[2]!.toLowerCase()) + 1;
  return month ? iso(m[3]!, month, m[1]!) : null;
}

const clean = (s: string) =>
  s
    .replace(/\[\[File:[^\]]*\]\]/gi, '')
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, '$1')
    .replace(/'''?/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\{\{[^}]*\}\}/g, '')
    .trim();

function rowDate(raw: string[]): string | null {
  const t = raw.join(' ');
  let m = /(20[12]\d)-(\d{2})-(\d{2})/.exec(t);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = /\b(\d{1,2})\/(\d{1,2})\/(20[12]\d)\b/.exec(t);
  if (m) return iso(m[3]!, Number(m[1]), m[2]!);
  return null;
}

/** Wiki source page (+ heading) → origin. */
function wikiOrigin(category: string, page: string, heading: string): Origin | null {
  if (category === 'Item Shop') return 'Item Shop';
  if (/Crates|Blueprint/.test(category)) return 'Crate / Blueprint';
  if (/Rocket Pass/.test(category) || /rocket pass/i.test(heading)) return 'Rocket Pass';
  if (/event/i.test(category)) return 'Event';
  if (/^Season \d/.test(page)) return /reward|competitive|tournament/i.test(heading) ? 'Reward' : 'Rocket Pass';
  return null;
}

/** Crate / blueprint series names RL Garage uses (re-release "Golden …" gifts are ignored). */
function garageOrigin(series: string | undefined, blueprints: unknown): { o: Origin; s?: string } | null {
  const list = (series ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s && s !== '-' && s !== 'Non-Crate' && !/^Golden |^Bonus Gift|^Select Favorites|^Player's Choice|^Revival|\(Unlocked\)/.test(s));
  if (list.some((s) => /^Season \d/.test(s))) return { o: 'Rocket Pass', s: list.find((s) => /^Season \d/.test(s)) };
  if (list.length) return { o: 'Crate / Blueprint', s: list[0] };
  if (blueprints === true) return { o: 'Crate / Blueprint' };
  return null;
}

// ── Load everything ──────────────────────────────────────────────────────────
mkdirSync(OUT, { recursive: true });
const catalog = JSON.parse(readFileSync(join(ROOT, 'src', 'data', 'catalog.json'), 'utf8')) as CatalogItem[];

console.log('RL Garage data…');
type GarageItem = { name: string; Type?: string; Parent?: string; Released?: string; Series?: string; Blueprints?: unknown };
const garage = await cached<GarageItem[]>('garage.json', async () => (await (await fetch(GARAGE, { headers: UA })).json()) as GarageItem[]);
const garageBy = new Map<string, GarageItem>();
for (const g of garage) {
  if (!g.Type) continue;
  const key = `${g.Type}|${norm(g.name)}`;
  if (!garageBy.has(key) || (g.Type === 'Decal' && g.Parent === 'Global')) garageBy.set(key, g);
}

console.log('Wiki source pages…');
const CATEGORIES = ['Crates', 'Blueprint series', 'Blueprints', 'Rocket Pass', 'Legacy Rocket Pass', 'Events', 'In-game event', 'Special events'];
const sourcePages = await cached<Record<string, string>>('wiki-source-pages.json', async () => {
  const pages: Record<string, string> = {};
  for (const c of CATEGORIES) {
    let cont = '';
    do {
      const j = await wiki<{ query: { categorymembers: { title: string }[] }; continue?: { cmcontinue: string } }>(
        `action=query&list=categorymembers&cmtitle=${encodeURIComponent('Category:' + c)}&cmlimit=500&cmnamespace=0${cont}`,
      );
      for (const m of j.query.categorymembers) pages[m.title] ??= c;
      cont = j.continue ? `&cmcontinue=${encodeURIComponent(j.continue.cmcontinue)}` : '';
      await sleep(600);
    } while (cont);
  }
  for (const t of ['Item Shop/Exclusives', 'Item Shop/Bundles', 'Item Shop/Free']) pages[t] = 'Item Shop';
  return pages;
});
const sourceTexts = await cached('wiki-source-texts.json', () => wikiTexts(Object.keys(sourcePages)));

console.log('Wiki item pages…');
const itemTexts = await cached('wiki-item-texts.json', () => wikiTexts([...new Set(catalog.map((i) => i.name))]));

// ── Wiki table rows → item hits ──────────────────────────────────────────────
interface Hit {
  d: string | null;
  o: Origin | null;
  s?: string;
}
const TYPE_WORDS: Record<string, RegExp> = {
  Body: /\b(body|car|vehicle|battle-car)\b/i,
  Decal: /\bdecal\b/i,
  Wheels: /\bwheels?\b/i,
  'Rocket Boost': /\bboost\b/i,
  'Goal Explosion': /goal explosion/i,
  Trail: /\btrail\b/i,
  Topper: /\btopper\b/i,
  Antenna: /\bantenna\b/i,
};
const byName = new Map<string, CatalogItem[]>();
for (const i of catalog) {
  const k = norm(i.name);
  byName.set(k, [...(byName.get(k) ?? []), i]);
}

const wikiHits = new Map<number, Hit>();
for (const [page, text] of Object.entries(sourceTexts)) {
  const category = sourcePages[page] ?? '';
  const date = pageDate(text);
  const isEvent = /event/i.test(category);
  let heading = '';
  let cells: string[] = [];
  const flush = () => {
    if (!cells.length) return;
    const rd = rowDate(cells);
    const texts = cells.map(clean).filter(Boolean);
    cells = [];
    const rowText = `${texts.join(' ')} ${heading}`;
    const year = /\b(20[12]\d)\b/.exec(rowText)?.[1];
    const d = rd ?? (isEvent ? (year ? `${year}` : null) : (date ?? (year ? `${year}` : null)));
    const o = wikiOrigin(category, page, heading);
    for (const t of texts) {
      const cands = byName.get(norm(t));
      if (!cands) continue;
      // A row that names an item type must name this item's type: a decal row's "Vehicle"
      // column says "Octane", which must not count as the Octane body.
      const typed = Object.values(TYPE_WORDS).some((re) => re.test(rowText));
      for (const item of cands) {
        if ((typed || cands.length > 1) && !TYPE_WORDS[item.type]!.test(rowText)) continue;
        const prev = wikiHits.get(item.id);
        if (!prev || (d && (!prev.d || d < prev.d))) wikiHits.set(item.id, { d, o: o ?? prev?.o ?? null, s: page });
      }
    }
  };
  for (const line of text.split('\n')) {
    const h = /^(={2,5})\s*(.+?)\s*\1\s*$/.exec(line);
    if (h) {
      flush();
      heading = clean(h[2]!);
      continue;
    }
    if (line.startsWith('|-') || line.startsWith('|}')) {
      flush();
      continue;
    }
    if (line.startsWith('|') && !line.startsWith('|+')) cells.push(...line.slice(1).split('||'));
    if (line.startsWith('*')) {
      flush();
      cells.push(line.replace(/^\*+/, ''));
      flush();
    }
  }
  flush();
}

// ── Seasons: start dates from the wiki's season pages ───────────────────────
console.log('Wiki season pages…');
const seasonTitles = [
  ...Array.from({ length: 14 }, (_, i) => `Season ${i + 1} (Legacy)`),
  ...Array.from({ length: 40 }, (_, i) => `Season ${i + 1}`),
];
const seasonTexts = await cached('wiki-seasons.json', () => wikiTexts(seasonTitles));
const seasons: { label: string; start: string }[] = [{ label: 'Launch', start: '2015-07-07' }];
for (const title of seasonTitles) {
  const text = seasonTexts[title];
  const m = text && /startdate\s*=\s*(?:\{\{#formatdate:)?\s*(\d{4}-\d{2}-\d{2})/i.exec(text);
  if (!m) continue;
  const n = /\d+/.exec(title)![0];
  seasons.push({ label: title.includes('Legacy') ? `Legacy ${n}` : `Season ${n}`, start: m[1]! });
}
seasons.sort((a, b) => a.start.localeCompare(b.start));
writeFileSync(join(ROOT, 'src', 'data', 'seasons.json'), JSON.stringify(seasons, null, 1) + '\n');
console.log(`seasons: ${seasons.length} (${seasons[1]?.label} … ${seasons.at(-1)?.label})`);

/** Index into `seasons` of the season live on a given date. */
function seasonOf(date: string): number {
  let idx = 0;
  for (let i = 0; i < seasons.length; i++) if (seasons[i]!.start <= date) idx = i;
  return idx;
}

// ── Merge: earliest known date, best known origin ────────────────────────────
const history: Record<number, History> = {};
for (const item of catalog) {
  const g = garageBy.get(`${item.type}|${norm(item.name)}`);
  const w = wikiHits.get(item.id);
  const itemPage = itemTexts[item.name];

  const dates = [garageDate(g?.Released), w?.d ?? null, itemPage ? pageDate(itemPage) : null].filter((d): d is string => !!d);
  const d = dates.sort()[0];

  const go = g ? garageOrigin(g.Series, g.Blueprints) : null;
  let o: Origin | undefined = w?.o ?? go?.o ?? undefined;
  let s = w?.s ?? go?.s;
  if (itemPage && (!o || o === 'Item Shop')) {
    // DLC cars are sold in the Item Shop today, so check DLC first.
    const intro = itemPage.slice(0, 2500);
    if (/\bDLC\b|battle-car pack|car pack/i.test(intro)) o = 'DLC';
    else if (!o && /item shop/i.test(intro)) o = 'Item Shop';
    else if (!o && /unlocked by default|default item|starter/i.test(intro)) o = 'Starter';
  }
  if (s && /^Item Shop\//.test(s)) s = 'Item Shop';
  // Out at the game's launch (7 July 2015) and not from any crate: a starter item.
  if (d === '2015-07-07' && (!o || (o === 'Crate / Blueprint' && !go?.s))) {
    o = 'Starter';
    s = undefined;
  }

  const h: History = {};
  if (d) {
    h.y = Number(d.slice(0, 4));
    if (d.length === 10) {
      h.d = d;
      h.n = seasonOf(d);
    }
  }
  if (o) h.o = o;
  if (s && s !== o) h.s = s;
  if (h.y || h.o) history[item.id] = h;
}

writeFileSync(join(ROOT, 'src', 'data', 'history.json'), JSON.stringify(history) + '\n');
const vals = Object.values(history);
const origins: Record<string, number> = {};
for (const v of vals) if (v.o) origins[v.o] = (origins[v.o] ?? 0) + 1;
console.log(`\nhistory: ${vals.filter((v) => v.y).length} with year, ${vals.filter((v) => v.o).length} with origin, of ${catalog.length}`);
console.log(origins);
