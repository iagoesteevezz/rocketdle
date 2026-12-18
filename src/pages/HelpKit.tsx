import type { CSSProperties, ReactNode } from 'react';
import { ExternalLink, type LucideIcon } from 'lucide-react';
import { url } from '../lib/urls';
import './help.css';

/**
 * Building blocks shared by the Help and Legal pages (how to play, FAQ, save, about, privacy…):
 * HUD section cards with a team-colour stripe, slanted icon badges, jump chips and link helpers.
 */

export type Accent = 'blue' | 'orange' | 'neutral';

export function HelpCard({
  icon: Icon,
  title,
  kicker,
  accent = 'blue',
  id,
  index = 0,
  action,
  children,
  className = '',
}: {
  icon?: LucideIcon;
  title?: ReactNode;
  kicker?: ReactNode;
  accent?: Accent;
  id?: string;
  /** Position in the page, staggers the entrance. */
  index?: number;
  /** Right side of the header (e.g. a Play button). */
  action?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      className={`hp-card hp-card--${accent} ${className}`}
      style={{ '--i': index } as CSSProperties}
      aria-labelledby={id && title ? `${id}-title` : undefined}
    >
      {(title || Icon) && (
        <header className="hp-card__head">
          {Icon && (
            <span className="hp-badge" aria-hidden="true">
              <Icon size={20} />
            </span>
          )}
          <div className="hp-card__titles">
            {kicker && <p className="hp-card__kicker">{kicker}</p>}
            {title && (
              <h2 className="hp-card__title" id={id ? `${id}-title` : undefined} tabIndex={id ? -1 : undefined}>
                {title}
              </h2>
            )}
          </div>
          {action && <div className="hp-card__action">{action}</div>}
        </header>
      )}
      <div className="hp-card__body">{children}</div>
    </section>
  );
}

/** Jump chips at the top of long pages. Buttons, not #anchors: the hash belongs to the router. */
export function JumpNav({
  label,
  items,
}: {
  label: string;
  items: { id: string; label: string; icon?: LucideIcon; accent?: Accent }[];
}) {
  const jump = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const reduce = document.documentElement.classList.contains('reduce-motion') ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    el.classList.remove('is-flash');
    void el.offsetWidth; // restart the highlight animation
    el.classList.add('is-flash');
    (el.querySelector('h2') as HTMLElement | null)?.focus({ preventScroll: true });
  };
  return (
    <nav className="hp-jump" aria-label={label}>
      {items.map(({ id, label: text, icon: Icon, accent = 'blue' }) => (
        <button key={id} type="button" className={`hp-jump__chip hp-jump__chip--${accent}`} onClick={() => jump(id)}>
          {Icon && <Icon size={15} aria-hidden="true" />}
          <span>{text}</span>
        </button>
      ))}
    </nav>
  );
}

/** Link that opens outside the site, with the little arrow so it's obvious. */
export function ExtLink({ href, children, className = '' }: { href: string; children: ReactNode; className?: string }) {
  return (
    <a className={`hp-ext ${className}`} href={href} target="_blank" rel="noreferrer noopener">
      {children}
      <ExternalLink size={13} aria-hidden="true" />
    </a>
  );
}

/** Internal route link (#/<path>), styled as an inline chip. */
export function PageLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <a className="hp-route" href={url(to)}>
      {children}
    </a>
  );
}

/** Short HUD fact tiles: big number/label pairs. */
export function FactRow({ facts }: { facts: { value: ReactNode; label: string; accent?: Accent }[] }) {
  return (
    <dl className="hp-facts">
      {facts.map((f, i) => (
        <div key={i} className={`hp-facts__item hp-facts__item--${f.accent ?? 'blue'}`} style={{ '--i': i } as CSSProperties}>
          <dd>{f.value}</dd>
          <dt>{f.label}</dt>
        </div>
      ))}
    </dl>
  );
}

/** Bulleted list with small HUD ticks instead of dots. */
export function TickList({ items }: { items: ReactNode[] }) {
  return (
    <ul className="hp-ticks">
      {items.map((it, i) => (
        <li key={i}>{it}</li>
      ))}
    </ul>
  );
}
