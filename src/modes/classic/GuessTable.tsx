import type { CSSProperties, ReactNode } from 'react';
import { ArrowDown, ArrowUp, SkipForward } from 'lucide-react';
import { itemLabel, SEASONS, type RLItem } from '../../data/items';
import { ItemIcon } from '../../components/ItemIcon';
import { REVEAL_STAGGER_MS } from '../../lib/motion';
import { ATTRIBUTES, ATTRIBUTE_META, type AttributeKey, type CellResult } from './compare';
import type { Guess } from './useClassicGame';

const STATUS_LABEL = { correct: 'correct', partial: 'close', wrong: 'wrong', unknown: 'no data to compare' } as const;

function valueOf(item: RLItem, key: AttributeKey): string {
  switch (key) {
    case 'paintable':
    case 'tradable':
      return item[key] ? 'Yes' : 'No';
    case 'year':
      return item.year ? String(item.year) : '?';
    case 'season':
      return item.season !== undefined ? (SEASONS[item.season]?.label ?? '?') : '?';
    case 'origin':
      return item.origin ?? '?';
    default:
      return item[key];
  }
}

/** Extra detail on hover: the exact release date or the series behind the origin. */
function detailOf(item: RLItem, key: AttributeKey): string | undefined {
  if (key === 'year' || key === 'season') return item.date ? `Released ${item.date}` : undefined;
  if (key === 'origin') return item.series ?? (item.origin ? undefined : 'Origin not on record');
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
  const value = valueOf(item, k);
  const dir = cell.direction;
  const label = `${ATTRIBUTE_META[k].label}: ${value}, ${STATUS_LABEL[cell.status]}${dir ? `, secret is ${dir === 'up' ? 'higher' : 'lower'}` : ''}`;
  const title = detailOf(item, k);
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
  if (guesses.length === 0) return null;
  const newestFirst = [...guesses].reverse();

  return (
    <div className="table-scroll">
      <div className="guess-table" role="table" aria-label="Your guesses, newest first">
        <div className="guess-table__head" role="row">
          <div role="columnheader" className="th">
            Item
          </div>
          {ATTRIBUTES.map((k) => (
            <div role="columnheader" key={k} className="th">
              <button className="th__btn" aria-describedby={`tip-${k}`}>
                {ATTRIBUTE_META[k].label}
              </button>
              <span role="tooltip" id={`tip-${k}`} className="tooltip">
                {ATTRIBUTE_META[k].help}
              </span>
            </div>
          ))}
        </div>

        {newestFirst.map(({ id, item, result }) => {
          const reveal = id === revealId;
          if (!item || !result) {
            return (
              <div role="row" key={id} className="guess-table__row guess-table__row--skip">
                <Cell index={0} reveal={reveal} className="cell--item cell--skip" label="Skipped turn">
                  <span className="skip-icon" aria-hidden="true">
                    <SkipForward size={20} />
                  </span>
                  <span className="cell__item-name">Skipped</span>
                </Cell>
                {ATTRIBUTES.map((k, i) => (
                  <Cell key={k} index={i + 1} reveal={reveal} className="cell--unknown" label={`${ATTRIBUTE_META[k].label}: skipped`}>
                    <span className="cell__value">–</span>
                  </Cell>
                ))}
              </div>
            );
          }
          return (
            <div role="row" key={id} className="guess-table__row">
              <Cell index={0} reveal={reveal} className="cell--item" label={itemLabel(item)}>
                <ItemIcon item={item} size={44} />
                <span className="cell__item-name">{itemLabel(item)}</span>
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
