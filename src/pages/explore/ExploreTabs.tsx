import { ChartColumn, History, Trophy } from 'lucide-react';
import { useT } from '../../lib/i18n';
import { url } from '../../lib/urls';
import './rank.css';

const TABS = [
  { slug: 'streak', icon: Trophy, label: { en: 'My streak', es: 'Mi racha' } },
  { slug: 'my-stats', icon: ChartColumn, label: { en: 'My stats', es: 'Mis estadísticas' } },
  { slug: 'archive', icon: History, label: { en: 'Past days', es: 'Días anteriores' } },
];

/** Switcher shared by the three "my progress" pages. */
export function ExploreTabs({ current }: { current: 'streak' | 'my-stats' | 'archive' }) {
  const t = useT();
  return (
    <nav className="x-tabs" aria-label={t({ en: 'My progress', es: 'Mi progreso' })}>
      {TABS.map((tab) => (
        <a key={tab.slug} href={url(`/${tab.slug}`)} aria-current={tab.slug === current ? 'page' : undefined}>
          <tab.icon size={17} aria-hidden="true" /> {t(tab.label)}
        </a>
      ))}
    </nav>
  );
}
