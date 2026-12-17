import { hashString } from './seed';

/**
 * Save & transfer: moves a player's progress between devices without any server.
 *
 * Code format:  RKD1.<payload>.<checksum>
 *   payload  = base64url(UTF-8 JSON of { app: 'rocketdle', v: 1, at, data: { [fullKey]: rawValue } })
 *   checksum = 8 hex chars of a 32-bit hash of the payload (catches typos and truncated pastes)
 *
 * Only keys that start with `rocketdle:v1:` are ever read or written. Anything else in a code
 * makes the whole import fail, so a crafted code can't touch other sites' or other apps' storage.
 */

export const STORAGE_PREFIX = 'rocketdle:v1:';
const CODE_TAG = 'RKD1';
const FORMAT_VERSION = 1;
/** Way more than real progress ever needs; stops someone pasting a novel into localStorage. */
const MAX_CODE_LENGTH = 2_000_000;

/** The bits of the Storage API we use (lets the tests pass an in-memory store). */
export type KeyValueStore = Pick<Storage, 'length' | 'key' | 'getItem' | 'setItem' | 'removeItem'>;

export type ImportError = 'empty' | 'format' | 'checksum' | 'version' | 'foreign-key' | 'too-large' | 'storage';
export type ImportResult = { ok: true; count: number } | { ok: false; error: ImportError };

interface Envelope {
  app: 'rocketdle';
  v: number;
  at: number;
  data: Record<string, string>;
}

const defaultStore = (): KeyValueStore | null => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
};

// ── base64url over UTF-8 ─────────────────────────────────────────────────────

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64: string): string {
  const std = b64.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(std + '='.repeat((4 - (std.length % 4)) % 4));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

const checksum = (payload: string) => hashString(`${CODE_TAG}:${payload}`).toString(16).padStart(8, '0');

// ── Export ───────────────────────────────────────────────────────────────────

/** Every Rocketdle key on this device, full key → raw stored string. */
export function collectProgress(store: KeyValueStore | null = defaultStore()): Record<string, string> {
  const data: Record<string, string> = {};
  if (!store) return data;
  try {
    for (let i = 0; i < store.length; i++) {
      const k = store.key(i);
      if (!k || !k.startsWith(STORAGE_PREFIX)) continue;
      const v = store.getItem(k);
      if (v !== null) data[k] = v;
    }
  } catch {
    /* storage blocked: nothing to export */
  }
  return data;
}

/** The transfer code for everything Rocketdle has saved on this device. */
export function exportProgress(store: KeyValueStore | null = defaultStore(), now = Date.now()): string {
  const envelope: Envelope = { app: 'rocketdle', v: FORMAT_VERSION, at: now, data: collectProgress(store) };
  const payload = toBase64Url(JSON.stringify(envelope));
  return `${CODE_TAG}.${payload}.${checksum(payload)}`;
}

// ── Import ───────────────────────────────────────────────────────────────────

type Parsed = { ok: true; envelope: Envelope } | { ok: false; error: ImportError };

/** Accepts a bare code, or the text of a downloaded save file (JSON with a `code` field). */
function extractCode(input: string): string {
  const text = input.trim();
  if (text.startsWith('{')) {
    try {
      const file = JSON.parse(text) as { code?: unknown };
      if (typeof file.code === 'string') return file.code.trim();
    } catch {
      /* not a save file: fall through and fail as a bad code */
    }
  }
  return text.replace(/\s+/g, ''); // codes pasted from chat often pick up line breaks
}

/** Validates a code without writing anything. */
export function parseProgress(input: string): Parsed {
  if (!input.trim()) return { ok: false, error: 'empty' };
  if (input.length > MAX_CODE_LENGTH) return { ok: false, error: 'too-large' };
  const code = extractCode(input);
  const parts = code.split('.');
  if (parts.length !== 3 || parts[0] !== CODE_TAG || !/^[A-Za-z0-9_-]+$/.test(parts[1]!)) {
    return { ok: false, error: 'format' };
  }
  const [, payload, sum] = parts as [string, string, string];
  if (checksum(payload) !== sum.toLowerCase()) return { ok: false, error: 'checksum' };

  let envelope: Envelope;
  try {
    envelope = JSON.parse(fromBase64Url(payload)) as Envelope;
  } catch {
    return { ok: false, error: 'format' };
  }
  if (!envelope || typeof envelope !== 'object' || envelope.app !== 'rocketdle') return { ok: false, error: 'format' };
  if (envelope.v !== FORMAT_VERSION) return { ok: false, error: 'version' };
  if (!envelope.data || typeof envelope.data !== 'object' || Array.isArray(envelope.data)) {
    return { ok: false, error: 'format' };
  }
  for (const [k, v] of Object.entries(envelope.data)) {
    if (!k.startsWith(STORAGE_PREFIX) || k.length === STORAGE_PREFIX.length) return { ok: false, error: 'foreign-key' };
    if (typeof v !== 'string') return { ok: false, error: 'format' };
    try {
      JSON.parse(v); // every value Rocketdle writes is JSON
    } catch {
      return { ok: false, error: 'format' };
    }
  }
  return { ok: true, envelope };
}

/** How many saved entries a code holds and when it was made, for the confirm step. */
export function previewProgress(input: string): { ok: true; count: number; at: number } | { ok: false; error: ImportError } {
  const p = parseProgress(input);
  return p.ok ? { ok: true, count: Object.keys(p.envelope.data).length, at: p.envelope.at } : p;
}

/**
 * Replaces this device's Rocketdle progress with the one in the code. Validates everything first;
 * on any problem nothing is written. Keys outside `rocketdle:v1:` are never touched.
 */
export function importProgress(input: string, store: KeyValueStore | null = defaultStore()): ImportResult {
  const parsed = parseProgress(input);
  if (!parsed.ok) return parsed;
  if (!store) return { ok: false, error: 'storage' };
  const entries = Object.entries(parsed.envelope.data);
  const backup = collectProgress(store);
  try {
    for (const k of Object.keys(backup)) store.removeItem(k);
    for (const [k, v] of entries) store.setItem(k, v);
  } catch {
    // Quota or blocked storage half-way through: put the old progress back.
    try {
      for (const k of Object.keys(collectProgress(store))) store.removeItem(k);
      for (const [k, v] of Object.entries(backup)) store.setItem(k, v);
    } catch {
      /* nothing more we can do */
    }
    return { ok: false, error: 'storage' };
  }
  return { ok: true, count: entries.length };
}

// ── Files ────────────────────────────────────────────────────────────────────

/** Text of a downloadable save file. It wraps the same code, so the file and the code are interchangeable. */
export function progressFileText(code: string, now = Date.now()): string {
  return JSON.stringify(
    { format: 'rocketdle-save', v: FORMAT_VERSION, exported: new Date(now).toISOString(), code },
    null,
    2,
  );
}

export function progressFileName(now = new Date()): string {
  return `rocketdle-save-${now.toISOString().slice(0, 10)}.json`;
}

/** Browser only: downloads the current progress as a .json file. */
export function downloadProgressFile(code: string = exportProgress()): void {
  const blob = new Blob([progressFileText(code)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = progressFileName();
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Browser only: reads an uploaded save file (or a .txt with a code) as text, to pass to importProgress. */
export function readProgressFile(file: File): Promise<string> {
  if (file.size > MAX_CODE_LENGTH) return Promise.reject(new Error('too-large'));
  return file.text();
}
