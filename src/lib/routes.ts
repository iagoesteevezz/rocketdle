/**
 * Every fixed address of the site. The build writes a real HTML file for each one (vite.config.ts), so
 * GitHub Pages serves them directly; addresses with variable parts fall back to 404.html.
 */
const MODES = ['classic', 'silhouette', 'explosion', 'rarer'];
const PAGES = ['archive', 'codex', 'codex/cars', 'codex/explosions', 'yesterday', 'versus', 'my-stats', 'streak', 'news', 'how-to-play', 'faq', 'feedback', 'about', 'contact', 'legal', 'privacy'];

export const STATIC_ROUTES = [...MODES, ...MODES.map((m) => `${m}/practice`), ...PAGES];
