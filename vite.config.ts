/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { Plugin } from 'vite';
import { META, pageTitle, SITE_URL } from './src/lib/meta';
import { STATIC_ROUTES } from './src/lib/routes';

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** index.html carries the home page's title, description and address: swaps in those of `route`. */
function pageHtml(index: string, route: string): string {
  const home = META['']!;
  const meta = META[route] ?? META[route.split('/')[0]!]!;
  const swap = (html: string, from: string, to: string) => {
    if (!html.includes(from)) throw new Error(`index.html has no "${from}"`);
    return html.replaceAll(from, escape(to));
  };
  const html = swap(swap(index, escape(home.title.en), pageTitle(`/${route}`, 'en')), escape(home.description.en), meta.description.en);
  return html
    .replace(`<link rel="canonical" href="${SITE_URL}"`, `<link rel="canonical" href="${SITE_URL}${route}"`)
    .replace(`property="og:url" content="${SITE_URL}"`, `property="og:url" content="${SITE_URL}${route}"`);
}

/** GitHub Pages only serves real files: one HTML file per fixed address, plus 404.html for the rest. */
function staticRoutes(): Plugin {
  return {
    name: 'static-routes',
    apply: 'build',
    closeBundle() {
      const index = readFileSync(join('dist', 'index.html'), 'utf8');
      for (const route of STATIC_ROUTES) {
        const html = pageHtml(index, route);
        // both /codex and /codex/ resolve
        for (const file of [join('dist', `${route}.html`), join('dist', route, 'index.html')]) {
          mkdirSync(dirname(file), { recursive: true });
          writeFileSync(file, html);
        }
      }
      // 404.html also serves archive days and versus invites, so it claims no address of its own.
      writeFileSync(join('dist', '404.html'), index.replace(/\s*<link rel="canonical"[^>]*>/, '').replace(/\s*<meta property="og:url"[^>]*>/, ''));

      const urls = ['', ...STATIC_ROUTES].map((r) => `  <url><loc>${SITE_URL}${r}</loc></url>`);
      writeFileSync(
        join('dist', 'sitemap.xml'),
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
      );
    },
  };
}

export default defineConfig({
  base: '/rocketdle/',
  plugins: [react(), staticRoutes()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
