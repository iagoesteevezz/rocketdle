import { describe, expect, it } from 'vitest';
import { hashString } from './seed';
import {
  exportProgress,
  importProgress,
  previewProgress,
  progressFileText,
  STORAGE_PREFIX,
  type KeyValueStore,
} from './transfer';

/** Minimal in-memory Storage. */
function memoryStore(init: Record<string, string> = {}): KeyValueStore & { dump: () => Record<string, string> } {
  const map = new Map(Object.entries(init));
  return {
    get length() {
      return map.size;
    },
    key: (i) => [...map.keys()][i] ?? null,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, String(v)),
    removeItem: (k) => void map.delete(k),
    dump: () => Object.fromEntries(map),
  };
}

const P = STORAGE_PREFIX;

/** Builds a code with a valid checksum around arbitrary data, to test what validation rejects. */
function forge(data: Record<string, unknown>, extra: Record<string, unknown> = {}): string {
  const json = JSON.stringify({ app: 'rocketdle', v: 1, at: 0, data, ...extra });
  const payload = Buffer.from(json, 'utf8').toString('base64url');
  return `RKD1.${payload}.${checksumOf(payload)}`;
}

// Same checksum as transfer.ts, spelled out on purpose: if the code format changes,
// codes people already saved stop importing, and this test should notice.
const checksumOf = (payload: string) => hashString(`RKD1:${payload}`).toString(16).padStart(8, '0');

describe('transfer', () => {
  const source = () =>
    memoryStore({
      [`${P}settings`]: JSON.stringify({ lang: 'es', theme: 'neon', colorblind: true }),
      [`${P}stats:classic`]: JSON.stringify({ played: 3, wins: 2, currentStreak: 2, maxStreak: 2 }),
      [`${P}classic:daily`]: JSON.stringify({ day: 20804, guesses: [12, -1, 99] }),
      [`${P}results:silhouette`]: JSON.stringify({ 20804: { won: true, value: 4, via: 'daily', at: 1 } }),
      [`${P}note`]: JSON.stringify({ text: 'ñandú · 🚀 Octane' }),
      'other-site:token': 'secret',
      unrelated: '1',
    });

  it('round-trips every rocketdle key and nothing else', () => {
    const from = source();
    const code = exportProgress(from, 1234);
    expect(code).toMatch(/^RKD1\.[A-Za-z0-9_-]+\.[0-9a-f]{8}$/);
    expect(code).not.toContain('secret');

    const to = memoryStore({ [`${P}stats:classic`]: '{"played":99}', keep: 'me' });
    const res = importProgress(code, to);
    expect(res).toEqual({ ok: true, count: 5 });

    const after = to.dump();
    const expected = Object.fromEntries(Object.entries(from.dump()).filter(([k]) => k.startsWith(P)));
    expect(Object.fromEntries(Object.entries(after).filter(([k]) => k.startsWith(P)))).toEqual(expected);
    expect(after.keep).toBe('me'); // foreign keys on the target device are left alone
    expect(after['other-site:token']).toBeUndefined();
  });

  it('replaces progress that is not in the code', () => {
    const code = exportProgress(memoryStore({ [`${P}stats:rarer`]: '{"played":1}' }));
    const to = memoryStore({ [`${P}stats:classic`]: '{"played":9}' });
    expect(importProgress(code, to)).toEqual({ ok: true, count: 1 });
    expect(to.dump()).toEqual({ [`${P}stats:rarer`]: '{"played":1}' });
  });

  it('accepts the downloaded file text and codes with stray whitespace', () => {
    const code = exportProgress(source());
    expect(importProgress(progressFileText(code), memoryStore()).ok).toBe(true);
    const wrapped = `  ${code.slice(0, 20)}\n${code.slice(20)}  `;
    expect(importProgress(wrapped, memoryStore()).ok).toBe(true);
  });

  it('previews count and date without writing', () => {
    const store = memoryStore();
    const code = exportProgress(source(), 5555);
    expect(previewProgress(code)).toEqual({ ok: true, count: 5, at: 5555 });
    expect(store.dump()).toEqual({});
  });

  it('rejects a tampered code and writes nothing', () => {
    const code = exportProgress(source());
    const [tag, payload, sum] = code.split('.') as [string, string, string];
    const flipped = payload.slice(0, 10) + (payload[10] === 'A' ? 'B' : 'A') + payload.slice(11);
    const to = memoryStore({ [`${P}stats:classic`]: '{"played":7}' });
    expect(importProgress(`${tag}.${flipped}.${sum}`, to)).toEqual({ ok: false, error: 'checksum' });
    expect(importProgress(code.slice(0, -3), to).ok).toBe(false);
    expect(to.dump()).toEqual({ [`${P}stats:classic`]: '{"played":7}' });
  });

  it('rejects codes that try to write keys outside the rocketdle prefix', () => {
    const to = memoryStore();
    expect(importProgress(forge({ [`${P}settings`]: '{}', 'evil:key': '"x"' }), to)).toEqual({
      ok: false,
      error: 'foreign-key',
    });
    expect(importProgress(forge({ 'rocketdle:v2:stats': '{}' }), to)).toEqual({ ok: false, error: 'foreign-key' });
    expect(importProgress(forge({ [P]: '{}' }), to)).toEqual({ ok: false, error: 'foreign-key' });
    expect(to.dump()).toEqual({});
  });

  it('rejects garbage, other versions and non-JSON values', () => {
    const to = memoryStore();
    expect(importProgress('', to)).toEqual({ ok: false, error: 'empty' });
    expect(importProgress('hello world', to)).toEqual({ ok: false, error: 'format' });
    expect(importProgress(forge({}, { v: 2 }), to)).toEqual({ ok: false, error: 'version' });
    expect(importProgress(forge({}, { app: 'other' }), to)).toEqual({ ok: false, error: 'format' });
    expect(importProgress(forge({ [`${P}x`]: 'not json' }), to)).toEqual({ ok: false, error: 'format' });
    expect(importProgress(forge({ [`${P}x`]: 5 }), to)).toEqual({ ok: false, error: 'format' });
    expect(to.dump()).toEqual({});
  });

  it('an empty device exports a valid, importable code', () => {
    const code = exportProgress(memoryStore());
    expect(importProgress(code, memoryStore())).toEqual({ ok: true, count: 0 });
  });
});
