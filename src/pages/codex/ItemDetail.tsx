import { ChevronLeft, ChevronRight, Flag } from 'lucide-react';
import { useEffect, type CSSProperties, type ReactNode } from 'react';
import { ItemIcon, rarityClass, TYPE_ICON } from '../../components/ItemIcon';
import { Modal } from '../../components/Modal';
import { ITEMS_BY_ID, RARITIES, SEASONS } from '../../data/items';
import { BODIES, EXPLOSIONS, RARER_POOL } from '../../data/pools';
import { useLang, useT } from '../../lib/i18n';
import { ANSWER_POOL } from '../../modes/classic/useClassicGame';
import { MODE_NAME, ORIGIN_NAME, TYPE_NAME, formatIsoDate, seasonName } from '../explore/labels';
import { url } from '../../lib/urls';

const BODY_BY_ID = new Map(BODIES.map((b) => [b.id, b]));
const EXPLOSION_BY_ID = new Map(EXPLOSIONS.map((e) => [e.id, e]));
const RARER_IDS = new Set(RARER_POOL.map((p) => p.id));
const CLASSIC_ANSWER_IDS = new Set(ANSWER_POOL.map((i) => i.id));

/** True when an id is something the codex can show (catalogue item, car body or goal explosion). */
export const codexHas = (id: number) => ITEMS_BY_ID.has(id) || BODY_BY_ID.has(id) || EXPLOSION_BY_ID.has(id);

export function codexName(id: number): string {
  return ITEMS_BY_ID.get(id)?.name ?? BODY_BY_ID.get(id)?.name ?? EXPLOSION_BY_ID.get(id)?.name ?? '';
}

/**
 * Everything we know about one product, from every data file that mentions it.
 * Prev/next walk through the list the user opened it from.
 */
export function ItemDetail({
  id,
  onClose,
  onStep,
  hasPrev,
  hasNext,
}: {
  id: number | null;
  onClose: () => void;
  onStep: (dir: -1 | 1) => void;
  hasPrev: boolean;
  hasNext: boolean;
}) {
  const t = useT();
  const lang = useLang();

  useEffect(() => {
    if (id === null) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement | null)?.closest('input, select, textarea')) return;
      if (e.key === 'ArrowLeft' && hasPrev) onStep(-1);
      if (e.key === 'ArrowRight' && hasNext) onStep(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [id, hasPrev, hasNext, onStep]);

  const item = id === null ? undefined : ITEMS_BY_ID.get(id);
  const body = id === null ? undefined : BODY_BY_ID.get(id);
  const explosion = id === null ? undefined : EXPLOSION_BY_ID.get(id);
  const name = item?.name ?? body?.name ?? explosion?.name ?? '';
  const rarity = item?.rarity ?? body?.rarity ?? explosion?.rarity ?? 'Common';
  const type = item?.type ?? (body ? 'Body' : 'Goal Explosion');
  const TypeIcon = TYPE_ICON[type];
  const bigImage = body?.image ?? explosion?.image;
  const yesNo = (v: boolean) => (v ? t({ en: 'Yes', es: 'Sí' }) : t({ en: 'No', es: 'No' }));
  const unknown = <span className="codex-detail__unknown">{t({ en: 'Not on record', es: 'Sin datos' })}</span>;

  const rows: [string, ReactNode][] = [
    [t({ en: 'Type', es: 'Tipo' }), t(TYPE_NAME[type])],
    [t({ en: 'Rarity', es: 'Rareza' }), <span className={`rarity-text ${rarityClass(rarity)}`}>{rarity}</span>],
  ];
  if (body) rows.push([t({ en: 'Hitbox', es: 'Hitbox' }), body.hitbox ?? unknown]);
  rows.push([
    t({ en: 'Released', es: 'Salida' }),
    item?.date ? formatIsoDate(item.date, lang) : item?.year ? String(item.year) : unknown,
  ]);
  rows.push([
    t({ en: 'Season', es: 'Temporada' }),
    item?.season !== undefined && SEASONS[item.season] ? seasonName(SEASONS[item.season]!.label, lang) : unknown,
  ]);
  rows.push([t({ en: 'Origin', es: 'Origen' }), item?.origin ? t(ORIGIN_NAME[item.origin]) : unknown]);
  rows.push([t({ en: 'Series', es: 'Serie' }), item?.series ?? unknown]);
  rows.push([t({ en: 'Paintable', es: 'Pintable' }), item ? yesNo(item.paintable) : unknown]);
  rows.push([t({ en: 'Tradable', es: 'Intercambiable' }), item ? yesNo(item.tradable) : unknown]);
  rows.push([t({ en: 'Product ID', es: 'ID de producto' }), <code>{id}</code>]);

  const modes: string[] = [];
  if (id !== null) {
    if (CLASSIC_ANSWER_IDS.has(id)) modes.push('classic');
    if (body) modes.push('silhouette');
    if (explosion) modes.push('explosion');
    if (RARER_IDS.has(id)) modes.push('rarer');
  }

  return (
    <Modal open={id !== null} onClose={onClose} title={t({ en: 'Codex entry', es: 'Ficha del Códice' })} className="modal--codex">
      {id !== null && (
        <div className={`codex-detail ${rarityClass(rarity)}`} key={id}>
          <div className="codex-detail__stage">
            {bigImage ? (
              <img src={bigImage} alt={name} width={320} height={320} />
            ) : item ? (
              <ItemIcon item={item} size={200} />
            ) : null}
            <span className="codex-detail__tier" aria-hidden="true">
              {RARITIES.slice(0, 7).map((r, i) => (
                <i key={r} className={i <= RARITIES.indexOf(rarity) ? 'is-on' : ''} style={{ '--n': i } as CSSProperties} />
              ))}
            </span>
          </div>
          <div className="codex-detail__info">
            <p className="codex-detail__kind">
              <TypeIcon size={15} aria-hidden="true" /> {t(TYPE_NAME[type])}
            </p>
            <h3 className="codex-detail__name">{name}</h3>
            <dl className="codex-detail__rows">
              {rows.map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            <p className="codex-detail__modes">
              <span>{t({ en: 'Shows up in', es: 'Aparece en' })}</span>
              {modes.length === 0 && <em>{t({ en: 'No mode yet', es: 'Ningún modo todavía' })}</em>}
              {modes.map((m) => (
                <a key={m} className="chip" href={url(`/${m}/practice`)}>
                  {t(MODE_NAME[m]!)}
                </a>
              ))}
            </p>
          </div>
          <footer className="codex-detail__foot">
            <a className="codex-detail__report" href={url('/feedback')}>
              <Flag size={15} aria-hidden="true" /> {t({ en: 'Wrong data? Report it', es: '¿Algún dato mal? Avísanos' })}
            </a>
            <span className="codex-detail__nav">
              <button className="icon-btn" onClick={() => onStep(-1)} disabled={!hasPrev} aria-label={t({ en: 'Previous', es: 'Anterior' })}>
                <ChevronLeft size={20} />
              </button>
              <button className="icon-btn" onClick={() => onStep(1)} disabled={!hasNext} aria-label={t({ en: 'Next', es: 'Siguiente' })}>
                <ChevronRight size={20} />
              </button>
            </span>
          </footer>
        </div>
      )}
    </Modal>
  );
}
