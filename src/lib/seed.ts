/** Deterministic randomness + calendar helpers. Everything is UTC so every player shares the same day. */

const MS_PER_DAY = 86_400_000;

/** First Rocketdle day. Puzzle #1 = this UTC date. */
export const LAUNCH_DATE_UTC = Date.UTC(2026, 11, 17);

/** Whole days since the Unix epoch, in UTC. */
export function utcDayNumber(date: Date = new Date()): number {
  return Math.floor(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / MS_PER_DAY,
  );
}

/** Human-facing puzzle number (#1 on launch day). */
export function puzzleNumber(day: number): number {
  return day - Math.floor(LAUNCH_DATE_UTC / MS_PER_DAY) + 1;
}

export function msUntilNextUtcMidnight(now: Date = new Date()): number {
  const next = (utcDayNumber(now) + 1) * MS_PER_DAY;
  return next - now.getTime();
}

/** cyrb53-style 32-bit string hash. */
export function hashString(input: string): number {
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  return h1 >>> 0;
}

/** Small, fast seeded PRNG returning floats in [0, 1). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededShuffle<T>(input: readonly T[], seed: number): T[] {
  const arr = [...input];
  const rand = mulberry32(seed);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
  return arr;
}

/**
 * Picks the answer for `day`. The pool is shuffled once per "cycle" (pool.length days),
 * so no item repeats until every item has been the answer once.
 *
 * Adding/removing items reshuffles the current cycle — ship pool changes at a cycle
 * boundary, or accept that upcoming answers change (past days are already played).
 */
export function pickForDay<T extends { id: number }>(pool: readonly T[], day: number, salt: string): T {
  if (pool.length === 0) throw new Error('pickForDay: empty pool');
  const sorted = [...pool].sort((a, b) => a.id - b.id);
  const len = sorted.length;
  const order = (cycle: number) => seededShuffle(sorted, hashString(`${salt}:${cycle}`));

  const cycle = Math.floor(day / len);
  const index = day % len;
  const current = order(cycle);

  // Never repeat the same answer on two consecutive days across a cycle boundary.
  if (len > 1) {
    const prevLast = order(cycle - 1)[len - 1]!;
    if (current[0]!.id === prevLast.id) [current[0], current[1]] = [current[1]!, current[0]!];
  }
  return current[index]!;
}
