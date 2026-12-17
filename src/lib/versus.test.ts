import { describe, expect, it } from 'vitest';
import { cleanName, compareOutcome, decodeVersus, encodeVersus, type VersusCard } from './versus';

/** base64url without padding, like real links. */
const b64 = (s: string) => btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const card: VersusCard = {
  day: 20810,
  name: 'Jstn',
  results: {
    classic: { won: true, value: 3 },
    silhouette: { won: false, value: 8 },
    rarer: { won: true, value: 7 },
  },
};

describe('versus links', () => {
  it('round-trips a card', () => {
    const payload = encodeVersus(card);
    expect(payload).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(decodeVersus(payload)).toEqual(card);
  });

  it('keeps unicode names and strips separators/control characters', () => {
    const out = decodeVersus(encodeVersus({ ...card, name: '  Ñandú | 🚀\n pro  ' }));
    expect(out?.name).toBe('Ñandú 🚀 pro');
    expect(cleanName('x'.repeat(50))).toHaveLength(20);
  });

  it('carries no answer, only outcomes', () => {
    const text = Buffer.from(encodeVersus(card), 'base64url').toString('utf8');
    expect(text).toBe(`1|${(20810).toString(36)}|cw3,sl8,rs7|Jstn`);
  });

  it('rejects garbage and wrong versions', () => {
    expect(decodeVersus(undefined)).toBeNull();
    expect(decodeVersus('')).toBeNull();
    expect(decodeVersus('not base64 !!')).toBeNull();
    expect(decodeVersus(b64('2|g22|cw3|x'))).toBeNull();
    expect(decodeVersus(b64('1|zzzzzzzz|cw3|x'))).toBeNull(); // absurd day
    expect(decodeVersus(b64('1|a|cw3|x'))).toBeNull(); // before launch
    expect(decodeVersus('_-_-_-')).toBeNull();
  });

  it('drops tampered entries but keeps the valid ones', () => {
    const tampered = b64('1|g22|cw3,cw2,sw0,el5,ew99,rs11,rw4,xw2,junk,ew4|Kaydop');
    expect(decodeVersus(tampered)).toEqual({
      day: 20810,
      name: 'Kaydop',
      results: { classic: { won: true, value: 3 }, explosion: { won: true, value: 4 } },
    });
  });

  it('never encodes impossible outcomes', () => {
    const payload = encodeVersus({ day: 20810, name: '', results: { classic: { won: false, value: 3 }, foo: { won: true, value: 1 } } });
    expect(decodeVersus(payload)?.results).toEqual({});
  });
});

describe('compareOutcome', () => {
  it('guess modes: solving beats missing, fewer turns win', () => {
    expect(compareOutcome('classic', { won: true, value: 5 }, { won: false, value: 8 })).toBe('you');
    expect(compareOutcome('classic', { won: true, value: 5 }, { won: true, value: 2 })).toBe('them');
    expect(compareOutcome('classic', { won: true, value: 4 }, { won: true, value: 4 })).toBe('draw');
    expect(compareOutcome('classic', { won: false, value: 8 }, { won: false, value: 8 })).toBe('draw');
    expect(compareOutcome('classic', undefined, { won: true, value: 2 })).toBeNull();
  });

  it('Higher or Lower: higher score wins', () => {
    expect(compareOutcome('rarer', { won: true, value: 9 }, { won: true, value: 6 })).toBe('you');
    expect(compareOutcome('rarer', { won: true, value: 2 }, { won: true, value: 6 })).toBe('them');
  });
});
