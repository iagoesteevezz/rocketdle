/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { Plugin } from 'vite';
import { STATIC_ROUTES } from './src/lib/routes';

/** GitHub Pages only serves real files: one HTML copy per fixed address, plus 404.html for the rest. */
function staticRoutes(): Plugin {
  return {
    name: 'static-routes',
    apply: 'build',
    closeBundle() {
      const index = join('dist', 'index.html');
      for (const route of STATIC_ROUTES) {
        // both /codex and /codex/ resolve
        for (const file of [join('dist', `${route}.html`), join('dist', route, 'index.html')]) {
          mkdirSync(dirname(file), { recursive: true });
          copyFileSync(index, file);
        }
      }
      copyFileSync(index, join('dist', '404.html'));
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
