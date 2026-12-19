import { describe, expect, it } from 'vitest';
import { MODES } from '../modes/registry';
import { PAGES } from '../pages/registry';
import { META, pageTitle } from './meta';
import { STATIC_ROUTES } from './routes';
import { toPath, url } from './urls';

describe('routes', () => {
  it('has a static file for every page and live mode', () => {
    for (const p of PAGES) expect(STATIC_ROUTES).toContain(p.slug);
    for (const m of MODES) {
      expect(STATIC_ROUTES).toContain(m.id);
      expect(STATIC_ROUTES).toContain(`${m.id}/practice`);
    }
  });

  it('gives every address its own title and description', () => {
    for (const r of STATIC_ROUTES.filter((x) => !x.endsWith('/practice'))) expect(META[r], r).toBeDefined();
    expect(new Set(Object.values(META).map((m) => m.description.en)).size).toBe(Object.keys(META).length);
    expect(pageTitle('/classic/practice', 'es')).toBe('Clásico (práctica) | Rocketdle');
    expect(pageTitle('/archive/classic/20805', 'en')).toBe('Past days | Rocketdle');
    expect(pageTitle('/nope', 'en')).toBe('Page not found | Rocketdle');
  });

  it('turns app paths into addresses and back', () => {
    expect(toPath(url('/codex/cars'))).toBe('/codex/cars');
    expect(toPath(url('/codex/'))).toBe('/codex');
    expect(toPath(url('/'))).toBe('/');
  });
});
