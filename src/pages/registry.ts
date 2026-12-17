import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

/**
 * Every non-game page of the site. Route: #/<slug> plus optional extra segments,
 * which the page receives as `params` (e.g. #/archive/classic/20800 → ['classic', '20800']).
 * Pages are lazy-loaded so the game bundle stays small.
 */
export interface PageProps {
  params: string[];
}

export type FooterColumn = 'play' | 'explore' | 'help' | 'legal';

export interface PageDef {
  slug: string;
  /** English label, used in the footer and the document title (i18n keys: `page.<slug>`). */
  title: string;
  column: FooterColumn;
  component: LazyExoticComponent<ComponentType<PageProps>>;
}

export const PAGES: PageDef[] = [
  { slug: 'archive', title: 'Past days', column: 'play', component: lazy(() => import('./ArchivePage')) },
  { slug: 'match', title: 'Private matches', column: 'play', component: lazy(() => import('./MatchPage')) },

  { slug: 'codex', title: 'Codex', column: 'explore', component: lazy(() => import('./CodexPage')) },
  { slug: 'yesterday', title: "Yesterday's answers", column: 'explore', component: lazy(() => import('./YesterdayPage')) },
  { slug: 'versus', title: 'Versus friends', column: 'explore', component: lazy(() => import('./VersusPage')) },
  { slug: 'streamers', title: 'For streamers', column: 'explore', component: lazy(() => import('./StreamersPage')) },
  { slug: 'my-stats', title: 'My statistics', column: 'explore', component: lazy(() => import('./MyStatsPage')) },
  { slug: 'streak', title: 'My streak', column: 'explore', component: lazy(() => import('./StreakPage')) },

  { slug: 'how-to-play', title: 'How to play', column: 'help', component: lazy(() => import('./HowToPlayPage')) },
  { slug: 'faq', title: 'FAQ', column: 'help', component: lazy(() => import('./FaqPage')) },
  { slug: 'feedback', title: 'Feedback & bugs', column: 'help', component: lazy(() => import('./FeedbackPage')) },
  { slug: 'save', title: 'Save & transfer', column: 'help', component: lazy(() => import('./SavePage')) },
  { slug: 'about', title: 'About', column: 'help', component: lazy(() => import('./AboutPage')) },
  { slug: 'contact', title: 'Contact', column: 'help', component: lazy(() => import('./ContactPage')) },

  { slug: 'legal', title: 'Legal notice', column: 'legal', component: lazy(() => import('./LegalPage')) },
  { slug: 'privacy', title: 'Privacy', column: 'legal', component: lazy(() => import('./PrivacyPage')) },
];

export const pageBySlug = (slug: string) => PAGES.find((p) => p.slug === slug);
