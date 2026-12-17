import type { ReactNode } from 'react';
import './pages.css';

/** Common frame for content pages: eyebrow, big HUD title, optional lead, then the body. */
export function PageShell({
  eyebrow,
  title,
  lead,
  children,
  wide = false,
}: {
  eyebrow?: string;
  title: string;
  lead?: ReactNode;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <article className={`page${wide ? ' page--wide' : ''}`}>
      <header className="page__head">
        {eyebrow && <p className="page__eyebrow">{eyebrow}</p>}
        <h1 className="page__title">{title}</h1>
        {lead && <p className="page__lead">{lead}</p>}
      </header>
      <div className="page__body">{children}</div>
    </article>
  );
}
