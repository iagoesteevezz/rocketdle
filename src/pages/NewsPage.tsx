import { PageShell } from './PageShell';
import type { PageProps } from './registry';
import { useT, type Text } from '../lib/i18n';

/** Newest first. Only list changes that are really live. */
const NEWS: { date: Text; items: Text[] }[] = [
  {
    date: { en: '17 December 2026', es: '17 de diciembre de 2026' },
    items: [
      { en: 'Streak ranks, from Bronze to Supersonic Legend.', es: 'Rangos por racha, de Bronce a Leyenda Supersónica.' },
      { en: 'Rocketdle launches with Classic, Silhouette, Goal Explosion and Higher or Lower.', es: 'Rocketdle arranca con Clásico, Silueta, Goal Explosion y Más o menos.' },
      { en: 'Eight guesses per game, with skip and hints.', es: 'Ocho intentos por partida, con opción de saltar y pistas.' },
      { en: 'Codex, past days, streaks, statistics and challenges between friends.', es: 'Códice, días anteriores, rachas, estadísticas y retos entre amigos.' },
      { en: 'English and Spanish, three colour themes and a new home page.', es: 'Inglés y español, tres temas de color y nueva portada.' },
    ],
  },
];

export default function NewsPage(_props: PageProps) {
  const t = useT();
  return (
    <PageShell eyebrow="Rocketdle" title={t({ en: "What's new", es: 'Novedades' })}>
      {NEWS.map((n) => (
        <section key={n.date.en}>
          <h2>{t(n.date)}</h2>
          <ul>
            {n.items.map((i) => (
              <li key={i.en}>{t(i)}</li>
            ))}
          </ul>
        </section>
      ))}
    </PageShell>
  );
}
