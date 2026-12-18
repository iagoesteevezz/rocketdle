import { describe, expect, it } from 'vitest';
import { MODES } from '../modes/registry';
import { PAGES } from '../pages/registry';
import { STATIC_ROUTES } from './routes';
import { toPath, url } from './urls';

describe('routes', () => {
  it('has a static file for every page and live mode', () => {
    for (const p of PAGES) expect(STATIC_ROUTES).toContain(p.slug);
    for (const m of MODES.filter((x) => x.status === 'live')) {
      expect(STATIC_ROUTES).toContain(m.id);
      expect(STATIC_ROUTES).toContain(`${m.id}/practice`);
    }
  });

  it('turns app paths into addresses and back', () => {
    expect(toPath(url('/codex/cars'))).toBe('/codex/cars');
    expect(toPath(url('/codex/'))).toBe('/codex');
    expect(toPath(url('/'))).toBe('/');
  });
});
