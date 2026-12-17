import { EyeOff } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useT } from '../../lib/i18n';
import { useSettings } from '../../lib/settings';
import './explore.css';

/** In streamer mode, hides its children behind a blurred "click to reveal" veil. */
export function Spoiler({ children, resetKey }: { children: ReactNode; resetKey?: string | number }) {
  const t = useT();
  const { settings } = useSettings();
  const [shownFor, setShownFor] = useState<string | number | undefined | null>(null);
  const shown = shownFor === (resetKey ?? 'x');

  if (!settings.streamer || shown) return <>{children}</>;
  return (
    <button className="spoiler" onClick={() => setShownFor(resetKey ?? 'x')}>
      <span className="spoiler__content" aria-hidden="true">
        {children}
      </span>
      <span className="spoiler__veil">
        <EyeOff size={22} aria-hidden="true" />
        {t({ en: 'Click to reveal', es: 'Pulsa para verlo' })}
        <small>{t({ en: 'Streamer mode hides answers', es: 'El modo streamer oculta las respuestas' })}</small>
      </span>
    </button>
  );
}
