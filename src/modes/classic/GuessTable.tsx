import type { CSSProperties, ReactNode } from 'react';
import { ArrowDown, ArrowUp, SkipForward } from 'lucide-react';
import { itemLabel, SEASONS, type RLItem } from '../../data/items';
import { ItemIcon } from '../../components/ItemIcon';
import { translate, useLang, type Text } from '../../lib/i18n';
import { REVEAL_STAGGER_MS } from '../../lib/motion';
import type { Lang } from '../../lib/storage';
import { formatIsoDate, ORIGIN_NAME, seasonName, TYPE_NAME } from '../../pages/explore/labels';
import { ATTRIBUTES, ATTRIBUTE_META, type AttributeKey, type CellResult } from './compare';
import type { Guess } from './useClassicGame';

const STATUS_LABEL: Record<CellResult['status'], Text> = {
  correct: { en: 'correct', es: 'correcto' },
  partial: { en: 'close', es: 'cerca' },
  wrong: { en: 'wrong', es: 'fallo' },
  unknown: { en: 'no data to compare', es: 'sin datos para comparar' },
};

/** Cell text. English keeps the raw catalogue values (Body, Crate / Blueprint…); Spanish gets the localised names. */
function valueOf(item: RLItem, key: AttributeKey, lang: Lang): string {
  switch (key) {
    case 'paintable':
    case 'tradable':
      return item[key] ? translate({ en: 'Yes', es: 'Sí' }, lang) : 'No';
    case 'year':
      return item.year ? String(item.year) : '?';
    case 'season': {
      const label = item.season !== undefined ? SEASONS[item.season]?.label : undefined;
      return label ? seasonName(label, lang) : '?';
    }
    case 'origin':
      return item.origin ? (lang === 'en' ? item.origin : translate(ORIGIN_NAME[item.origin], lang)) : '?';
    case 'type':
      return lang === 'en' ? item.type : translate(TYPE_NAME[item.type], lang);
    default:
      return item[key];
  }
}

/** itemLabel() with the type in the UI language: "Breakout (Decal)" for names shared by several items. */
export function localItemLabel(item: RLItem, lang: Lang): string {
  const label = itemLabel(item);
  return lang === 'en' || label === item.name ? label : `${item.name} (${translate(TYPE_NAME[item.type], lang)})`;
}

/** Extra detail on hover: the exact release date or the series behind the origin. */
function detailOf(item: RLItem, key: AttributeKey, lang: Lang): string | undefined {
  if (key === 'year' || key === 'season') {
    if (!item.date) return undefined;
    return lang === 'en' ? `Released ${item.date}` : `Salió el ${formatIsoDate(item.date, lang)}`;
  }
  if (key === 'origin') return item.series ?? (item.origin ? undefined : translate({ en: 'Origin not on record', es: 'Origen sin registrar' }, lang));
  return undefined;
}

function Cell({
  index,
  reveal,
  className = '',
  children,
  label,
}: {
  index: number;
  reveal: boolean;
  className?: string;
  children: ReactNode;
  label?: string;
}) {
  return (
    <div
      role="cell"
      aria-label={label}
      className={`cell ${reveal ? 'cell--reveal' : ''} ${className}`}
      style={{ '--delay': `${index * REVEAL_STAGGER_MS}ms` } as CSSProperties}
    >
      {children}
    </div>
  );
}

function AttributeCell({ item, k, cell, index, reveal }: { item: RLItem; k: AttributeKey; cell: CellResult; index: number; reveal: boolean }) {
  const lang = useLang();
  const t = (x: Text) => translate(x, lang);
  const value = valueOf(item, k, lang);
  const dir = cell.direction;
  const higher = dir === 'up';
  const dirText = dir ? t({ en: `, secret is ${higher ? 'higher' : 'lower'}`, es: `, el secreto está ${higher ? 'por encima' : 'por debajo'}` }) : '';
  const label = `${t(ATTRIBUTE_META[k].label)}: ${value}, ${t(STATUS_LABEL[cell.status])}${dirText}`;
  const title = detailOf(item, k, lang);
  return (
    <Cell index={index} reveal={reveal} className={`cell--${cell.status}`} label={title ? `${label}. ${title}` : label}>
      <span className={`cell__value ${k === 'year' ? 'cell__value--mono' : ''} ${k === 'origin' || k === 'season' ? 'cell__value--small' : ''}`} title={title}>
        {value}
      </span>
      {dir && (
        <span className="cell__arrow" aria-hidden="true" style={{ '--nudge': dir === 'up' ? '-4px' : '4px' } as CSSProperties}>
          {dir === 'up' ? <ArrowUp size={15} strokeWidth={2.5} /> : <ArrowDown size={15} strokeWidth={2.5} />}
        </span>
      )}
    </Cell>
  );
}

export function GuessTable({ guesses, revealId }: { guesses: Guess[]; revealId: number | null }) {
  const lang = useLang();
  const t = (x: Text) => translate(x, lang);
  if (guesses.length === 0) return null;
  const newestFirst = [...guesses].reverse();

  return (
    <div className="table-scroll">
      <div className="guess-table" role="table" aria-label={t({ en: 'Your guesses, newest first', es: 'Tus intentos, del más reciente al más antiguo' })}>
        <div className="guess-table__head" role="row">
          <div role="columnheader" className="th">
            {t({ en: 'Item', es: 'Objeto' })}
          </div>
          {ATTRIBUTES.map((k) => (
            <div role="columnheader" key={k} className="th">
              <button className="th__btn" aria-describedby={`tip-${k}`}>
                {t(ATTRIBUTE_META[k].label)}
              </button>
              <span role="tooltip" id={`tip-${k}`} className="tooltip">
                {t(ATTRIBUTE_META[k].help)}
              </span>
            </div>
          ))}
        </div>

        {newestFirst.map(({ id, item, result }) => {
          const reveal = id === revealId;
          if (!item || !result) {
            return (
              <div role="row" key={id} className="guess-table__row guess-table__row--skip">
                <Cell index={0} reveal={reveal} className="cell--item cell--skip" label={t({ en: 'Skipped turn', es: 'Turno saltado' })}>
                  <span className="skip-icon" aria-hidden="true">
                    <SkipForward size={20} />
                  </span>
                  <span className="cell__item-name">{t({ en: 'Skipped', es: 'Saltado' })}</span>
                </Cell>
                {ATTRIBUTES.map((k, i) => (
                  <Cell key={k} index={i + 1} reveal={reveal} className="cell--unknown" label={`${t(ATTRIBUTE_META[k].label)}: ${t({ en: 'skipped', es: 'saltado' })}`}>
                    <span className="cell__value">–</span>
                  </Cell>
                ))}
              </div>
            );
          }
          return (
            <div role="row" key={id} className="guess-table__row">
              <Cell index={0} reveal={reveal} className="cell--item" label={localItemLabel(item, lang)}>
                <ItemIcon item={item} size={44} />
                <span className="cell__item-name">{localItemLabel(item, lang)}</span>
              </Cell>
              {ATTRIBUTES.map((k, i) => (
                <AttributeCell key={k} item={item} k={k} cell={result[k]} index={i + 1} reveal={reveal} />
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
