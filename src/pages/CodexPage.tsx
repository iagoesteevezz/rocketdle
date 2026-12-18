import { Bomb, Car, Library, Search, SlidersHorizontal, X } from 'lucide-react';
import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { ItemIcon, rarityClass } from '../components/ItemIcon';
import { ITEM_TYPES, ITEMS, ORIGINS, RARITIES, SEASONS } from '../data/items';
import { BODIES, EXPLOSIONS, type PoolItem } from '../data/pools';
import { useLang, useT } from '../lib/i18n';
import { activeFilterCount, EMPTY_FILTER, filterItems, normalize, type CodexFilter, type SortKey } from './codex/filter';
import { codexHas, ItemDetail } from './codex/ItemDetail';
import { formatNumber, ORIGIN_NAME, seasonName, TYPE_NAME } from './explore/labels';
import { PageShell } from './PageShell';
import type { PageProps } from './registry';
import { url } from '../lib/urls';
import './codex/codex.css';

type Tab = 'items' | 'cars' | 'explosions';
const TABS: Tab[] = ['items', 'cars', 'explosions'];
const PAGE = 24;
const HITBOXES = ['Octane', 'Dominus', 'Plank', 'Breakout', 'Hybrid', 'Merc'];

/** Keeps the address bar shareable without remounting the page (replaceState fires no popstate). */
function setHash(path: string) {
  const next = url(`/codex${path}`);
  if (location.pathname !== next) history.replaceState(history.state, '', next);
}

const byRarityThenName = (a: PoolItem, b: PoolItem) =>
  RARITIES.indexOf(b.rarity) - RARITIES.indexOf(a.rarity) || a.name.localeCompare(b.name);

export default function CodexPage({ params }: PageProps) {
  const t = useT();
  const lang = useLang();
  const first = params[0] ?? '';
  const deepId = /^\d+$/.test(first) && codexHas(Number(first)) ? Number(first) : null;

  const [tab, setTab] = useState<Tab>(() => (TABS.includes(first as Tab) ? (first as Tab) : 'items'));
  const [openId, setOpenId] = useState<number | null>(deepId);
  const [filter, setFilter] = useState<CodexFilter>(EMPTY_FILTER);
  const [showFilters, setShowFilters] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);

  const effective = useMemo(() => ({ ...filter, query: deferredQuery }), [filter, deferredQuery]);
  const items = useMemo(() => filterItems(ITEMS, effective), [effective]);
  const q = normalize(deferredQuery);
  const cars = useMemo(() => BODIES.filter((b) => !q || normalize(b.name).includes(q)), [q]);
  const explosions = useMemo(
    () => EXPLOSIONS.filter((e) => !q || normalize(e.name).includes(q)).sort(byRarityThenName),
    [q],
  );

  useEffect(() => setLimit(PAGE), [effective, tab]);

  // The list the detail panel steps through.
  const list = useMemo(() => {
    if (tab === 'items') return items.map((i) => i.id);
    if (tab === 'explosions') return explosions.map((e) => e.id);
    return HITBOXES.concat('').flatMap((h) =>
      cars.filter((c) => (c.hitbox ?? '') === h).sort(byRarityThenName).map((c) => c.id),
    );
  }, [tab, items, cars, explosions]);

  const open = useCallback(
    (id: number | null) => {
      setOpenId(id);
      setHash(id === null ? (tab === 'items' ? '' : `/${tab}`) : `/${id}`);
    },
    [tab],
  );
  const pos = openId === null ? -1 : list.indexOf(openId);
  const step = useCallback(
    (dir: -1 | 1) => {
      const next = list[pos + dir];
      if (next !== undefined) open(next);
    },
    [list, pos, open],
  );

  const switchTab = (next: Tab) => {
    setTab(next);
    setHash(next === 'items' ? '' : `/${next}`);
  };

  const set = <K extends keyof CodexFilter>(k: K, v: CodexFilter[K]) => setFilter((f) => ({ ...f, [k]: v }));
  const nFilters = activeFilterCount(filter);
  const counts = { items: ITEMS.length, cars: BODIES.length, explosions: EXPLOSIONS.length };
  const tabLabel: Record<Tab, string> = {
    items: t({ en: 'Items', es: 'Objetos' }),
    cars: t({ en: 'Cars', es: 'Coches' }),
    explosions: t({ en: 'Explosions', es: 'Explosiones' }),
  };
  const TabIcon = { items: Library, cars: Car, explosions: Bomb };

  return (
    <PageShell
      wide
      eyebrow={t({ en: 'Explore', es: 'Explorar' })}
      title={t({ en: 'Codex', es: 'Códice' })}
      lead={t({
        en: `Every item Rocketdle knows about: ${formatNumber(ITEMS.length, lang)} catalogue items, ${BODIES.length} car bodies and ${EXPLOSIONS.length} goal explosions, straight from the game data.`,
        es: `Todo lo que Rocketdle conoce: ${formatNumber(ITEMS.length, lang)} objetos del catálogo, ${BODIES.length} coches y ${EXPLOSIONS.length} explosiones de gol, sacados de los datos del juego.`,
      })}
    >
      <div className="codex">
        <div className="codex__tabs" role="tablist" aria-label={t({ en: 'Codex sections', es: 'Secciones del Codex' })}>
          {TABS.map((id) => {
            const Icon = TabIcon[id];
            return (
              <button
                key={id}
                role="tab"
                aria-selected={tab === id}
                className={`codex__tab ${tab === id ? 'is-active' : ''}`}
                onClick={() => switchTab(id)}
              >
                <Icon size={17} aria-hidden="true" />
                <span>{tabLabel[id]}</span>
                <b>{formatNumber(counts[id], lang)}</b>
              </button>
            );
          })}
        </div>

        <div className="codex__bar">
          <label className="codex__search">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t({ en: 'Search by name or series…', es: 'Busca por nombre o serie…' })}
              aria-label={t({ en: 'Search the codex', es: 'Buscar en el Codex' })}
            />
            {query && (
              <button className="codex__clear" onClick={() => setQuery('')} aria-label={t({ en: 'Clear search', es: 'Borrar búsqueda' })}>
                <X size={16} />
              </button>
            )}
          </label>
          {tab === 'items' && (
            <>
              <label className="codex__select codex__select--sort">
                <span>{t({ en: 'Sort', es: 'Orden' })}</span>
                <select value={filter.sort} onChange={(e) => set('sort', e.target.value as SortKey)}>
                  <option value="newest">{t({ en: 'Newest first', es: 'Más nuevos' })}</option>
                  <option value="oldest">{t({ en: 'Oldest first', es: 'Más antiguos' })}</option>
                  <option value="rarity">{t({ en: 'Rarity', es: 'Rareza' })}</option>
                  <option value="name">{t({ en: 'Name (A–Z)', es: 'Nombre (A–Z)' })}</option>
                </select>
              </label>
              <button
                className={`btn btn--ghost codex__filters-btn ${showFilters ? 'is-open' : ''}`}
                onClick={() => setShowFilters((v) => !v)}
                aria-expanded={showFilters}
                aria-controls="codex-filters"
              >
                <SlidersHorizontal size={17} aria-hidden="true" />
                {t({ en: 'Filters', es: 'Filtros' })}
                {nFilters > 0 && <b className="codex__badge">{nFilters}</b>}
              </button>
            </>
          )}
        </div>

        {tab === 'items' && showFilters && (
          <div className="codex__filters" id="codex-filters">
            <label className="codex__select">
              <span>{t({ en: 'Type', es: 'Tipo' })}</span>
              <select value={filter.type} onChange={(e) => set('type', e.target.value as CodexFilter['type'])}>
                <option value="">{t({ en: 'Any', es: 'Cualquiera' })}</option>
                {ITEM_TYPES.map((ty) => (
                  <option key={ty} value={ty}>
                    {t(TYPE_NAME[ty])}
                  </option>
                ))}
              </select>
            </label>
            <label className="codex__select">
              <span>{t({ en: 'Season', es: 'Temporada' })}</span>
              <select value={filter.season} onChange={(e) => set('season', Number(e.target.value))}>
                <option value={-1}>{t({ en: 'Any', es: 'Cualquiera' })}</option>
                {SEASONS.map((s, i) => (
                  <option key={s.label} value={i}>
                    {seasonName(s.label, lang)}
                  </option>
                ))}
              </select>
            </label>
            <label className="codex__select">
              <span>{t({ en: 'Origin', es: 'Origen' })}</span>
              <select value={filter.origin} onChange={(e) => set('origin', e.target.value as CodexFilter['origin'])}>
                <option value="">{t({ en: 'Any', es: 'Cualquiera' })}</option>
                {ORIGINS.map((o) => (
                  <option key={o} value={o}>
                    {t(ORIGIN_NAME[o])}
                  </option>
                ))}
              </select>
            </label>
            <div className="codex__checks">
              <label>
                <input type="checkbox" checked={filter.paintable} onChange={(e) => set('paintable', e.target.checked)} />
                {t({ en: 'Paintable', es: 'Pintable' })}
              </label>
              <label>
                <input type="checkbox" checked={filter.tradable} onChange={(e) => set('tradable', e.target.checked)} />
                {t({ en: 'Tradable', es: 'Intercambiable' })}
              </label>
            </div>
            <div className="codex__rarities" role="group" aria-label={t({ en: 'Rarity', es: 'Rareza' })}>
              {RARITIES.map((r) => (
                <button
                  key={r}
                  className={`codex__rarity ${rarityClass(r)} ${filter.rarity === r ? 'is-on' : ''}`}
                  aria-pressed={filter.rarity === r}
                  onClick={() => set('rarity', filter.rarity === r ? '' : r)}
                >
                  {r}
                </button>
              ))}
            </div>
            {nFilters > 0 && (
              <button className="btn btn--sm codex__reset" onClick={() => setFilter((f) => ({ ...EMPTY_FILTER, sort: f.sort }))}>
                <X size={15} aria-hidden="true" /> {t({ en: 'Clear filters', es: 'Quitar filtros' })}
              </button>
            )}
          </div>
        )}

        {tab === 'items' && (
          <>
            <p className="codex__count" aria-live="polite">
              {t({
                en: `${formatNumber(items.length, lang)} of ${formatNumber(ITEMS.length, lang)} items`,
                es: `${formatNumber(items.length, lang)} de ${formatNumber(ITEMS.length, lang)} objetos`,
              })}
            </p>
            {items.length === 0 ? (
              <Empty
                text={t({ en: 'Nothing matches. Try fewer filters.', es: 'No hay coincidencias. Prueba con menos filtros.' })}
              />
            ) : (
              <ul className="codex__grid">
                {items.slice(0, limit).map((item) => (
                  <li key={item.id}>
                    <button className={`codex-card ${rarityClass(item.rarity)}`} onClick={() => open(item.id)}>
                      <ItemIcon item={item} size={96} />
                      <span className="codex-card__name">{item.name}</span>
                      <span className="codex-card__meta">
                        {t(TYPE_NAME[item.type])}
                        {item.year ? ` · ${item.year}` : ''}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {limit < items.length && <More onClick={() => setLimit((l) => l + PAGE)} />}
          </>
        )}

        {tab === 'cars' &&
          (cars.length === 0 ? (
            <Empty text={t({ en: 'No car with that name.', es: 'Ningún coche con ese nombre.' })} />
          ) : (
            (() => {
              let room = limit;
              return (
                <>
                  {HITBOXES.concat('').map((h) => {
                    const group = cars.filter((c) => (c.hitbox ?? '') === h).sort(byRarityThenName);
                    const visible = group.slice(0, Math.max(0, room));
                    room -= visible.length;
                    if (visible.length === 0) return null;
                    return (
                      <section key={h || 'unknown'} className="codex__group">
                        <h2 className="codex__group-title">
                          <span>{h ? t({ en: `${h} hitbox`, es: `Hitbox ${h}` }) : t({ en: 'Hitbox not on record', es: 'Hitbox sin datos' })}</span>
                          <b>{group.length}</b>
                        </h2>
                        <PoolGrid items={visible} onOpen={open} wide />
                      </section>
                    );
                  })}
                  {limit < cars.length && <More onClick={() => setLimit((l) => l + PAGE)} />}
                </>
              );
            })()
          ))}

        {tab === 'explosions' &&
          (explosions.length === 0 ? (
            <Empty text={t({ en: 'No goal explosion with that name.', es: 'Ninguna explosión con ese nombre.' })} />
          ) : (
            <>
              <PoolGrid items={explosions.slice(0, limit)} onOpen={open} />
              {limit < explosions.length && <More onClick={() => setLimit((l) => l + PAGE)} />}
            </>
          ))}
      </div>

      <ItemDetail
        id={openId}
        onClose={() => open(null)}
        onStep={step}
        hasPrev={pos > 0}
        hasNext={pos >= 0 && pos < list.length - 1}
      />
    </PageShell>
  );
}

function PoolGrid({ items, onOpen, wide = false }: { items: readonly PoolItem[]; onOpen: (id: number) => void; wide?: boolean }) {
  return (
    <ul className={`codex__grid codex__grid--pool ${wide ? 'codex__grid--wide' : ''}`}>
      {items.map((p) => (
        <li key={p.id}>
          <button className={`codex-card codex-card--pool ${rarityClass(p.rarity)}`} onClick={() => onOpen(p.id)}>
            <span className="codex-card__img">
              <img src={p.image} alt="" loading="lazy" decoding="async" width={160} height={160} />
            </span>
            <span className="codex-card__name">{p.name}</span>
            <span className="codex-card__meta rarity-text">{p.rarity}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function More({ onClick }: { onClick: () => void }) {
  const t = useT();
  return (
    <div className="codex__more">
      <button className="btn btn--ghost" onClick={onClick}>
        {t({ en: 'Show more', es: 'Ver más' })}
      </button>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="explore-empty">
      <Search size={28} aria-hidden="true" />
      <p>{text}</p>
    </div>
  );
}
