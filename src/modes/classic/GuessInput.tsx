import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { CornerDownLeft, Search } from 'lucide-react';
import type { RLItem } from '../../data/items';
import { itemLabel } from '../../data/items';
import { searchItems } from '../../lib/search';
import { ItemIcon, rarityClass } from '../../components/ItemIcon';

interface Props {
  items: readonly RLItem[];
  exclude: ReadonlySet<number>;
  onSubmit: (item: RLItem) => void;
  disabled?: boolean;
}

/** Accessible combobox (ARIA 1.2 pattern) with keyboard navigation and a global "/" shortcut. */
export function GuessInput({ items, exclude, onSubmit, disabled }: Props) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const results = useMemo(() => searchItems(items, query, exclude), [items, query, exclude]);

  useEffect(() => setActive(0), [query]);

  // "/" focuses the search from anywhere (like GitHub / YouTube).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (e.key === '/' && !['INPUT', 'TEXTAREA'].includes(target.tagName) && !document.querySelector('dialog[open]')) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!disabled) inputRef.current?.focus({ preventScroll: true });
  }, [disabled]);

  const [shake, setShake] = useState(0);

  const choose = (item: RLItem | undefined) => {
    if (!item) {
      setShake((n) => n + 1); // cleared on animationend, so the next miss shakes again
      return;
    }
    onSubmit(item);
    setQuery('');
    setOpen(false);
    inputRef.current?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(a + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      choose(results[active]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  const showList = open && query.trim().length > 0;
  const activeId = results[active] ? `${listId}-${results[active]!.id}` : undefined;

  return (
    <div className="guess-input">
      <div className={`guess-input__field ${shake ? 'is-shaking' : ''}`} onAnimationEnd={() => setShake(0)}>
        <Search size={18} className="guess-input__icon" aria-hidden="true" />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-activedescendant={showList ? activeId : undefined}
          aria-autocomplete="list"
          aria-label="Guess an item"
          placeholder={disabled ? 'Solved! Come back tomorrow' : 'Type an item name…'}
          value={query}
          disabled={disabled}
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => window.setTimeout(() => setOpen(false), 120)}
          onKeyDown={onKeyDown}
        />
        <kbd className="guess-input__kbd" aria-hidden="true">
          /
        </kbd>
        <button
          className="btn btn--primary guess-input__submit"
          onClick={() => choose(results[active])}
          disabled={disabled}
          aria-label="Submit guess"
        >
          <CornerDownLeft size={18} />
        </button>
      </div>

      {showList && (
        <ul id={listId} role="listbox" className="guess-input__list">
          {results.length === 0 && (
            <li className="guess-input__empty" role="option" aria-selected="false" aria-disabled="true">
              No items match “{query}”
            </li>
          )}
          {results.map((item, i) => (
            <li
              key={item.id}
              id={`${listId}-${item.id}`}
              role="option"
              aria-selected={i === active}
              className={`guess-input__option ${i === active ? 'is-active' : ''}`}
              style={{ '--i': i } as React.CSSProperties}
              onMouseEnter={() => setActive(i)}
              onMouseDown={(e) => {
                e.preventDefault(); // keep focus in the input
                choose(item);
              }}
            >
              <ItemIcon item={item} size={36} />
              <span className="guess-input__name">{itemLabel(item)}</span>
              <span className="guess-input__meta">
                {item.type} · <span className={`rarity-text ${rarityClass(item.rarity)}`}>{item.rarity}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
