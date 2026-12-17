import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { CornerDownLeft, Search } from 'lucide-react';
import { useT } from '../../lib/i18n';
import { searchItems, type Searchable } from '../../lib/search';

interface Props<T extends Searchable> {
  items: readonly T[];
  exclude: ReadonlySet<number>;
  onSubmit: (item: T) => void;
  disabled?: boolean;
  /** What is being guessed, for the placeholder and labels: English noun, Spanish noun with its article ("un coche"). */
  noun?: { en: string; es: string };
  renderIcon?: (item: T) => ReactNode;
  renderLabel?: (item: T) => ReactNode;
  renderMeta?: (item: T) => ReactNode;
}

/** Accessible combobox (ARIA 1.2 pattern) with keyboard navigation and a global "/" shortcut. */
export function GuessInput<T extends Searchable>({
  items,
  exclude,
  onSubmit,
  disabled,
  noun = { en: 'item', es: 'un objeto' },
  renderIcon,
  renderLabel = (item) => item.name,
  renderMeta,
}: Props<T>) {
  const t = useT();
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

  const choose = (item: T | undefined) => {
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
          aria-label={t({ en: `Guess the ${noun.en}`, es: `Adivina ${noun.es.replace(/^una? /, (a) => (a === 'un ' ? 'el ' : 'la '))}` })}
          placeholder={
            disabled
              ? t({ en: 'Solved! Come back tomorrow', es: '¡Resuelto! Vuelve mañana' })
              : t({ en: `Type ${/^[aeiou]/i.test(noun.en) ? 'an' : 'a'} ${noun.en} name…`, es: `Escribe ${noun.es}…` })
          }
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
          aria-label={t({ en: 'Submit guess', es: 'Enviar intento' })}
        >
          <CornerDownLeft size={18} />
        </button>
      </div>

      {showList && (
        <ul id={listId} role="listbox" className="guess-input__list">
          {results.length === 0 && (
            <li className="guess-input__empty" role="option" aria-selected="false" aria-disabled="true">
              {t({ en: `Nothing matches “${query}”`, es: `Nada coincide con «${query}»` })}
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
              {renderIcon?.(item)}
              <span className="guess-input__name">{renderLabel(item)}</span>
              {renderMeta && <span className="guess-input__meta">{renderMeta(item)}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
