import { useMemo, type CSSProperties } from 'react';

const COLORS = ['var(--blue)', 'var(--orange)', 'var(--chalk)', 'var(--blue)', 'var(--orange)'];

/**
 * A goal-explosion burst: shards fly out from the centre once, then the node is removed
 * by the parent. Pure CSS (transform + opacity), skipped entirely under reduced motion.
 */
export function GoalBurst({ count = 36 }: { count?: number }) {
  const shards = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        const dist = 140 + Math.random() * 260;
        return {
          '--x': `${Math.cos(angle) * dist}px`,
          '--y': `${Math.sin(angle) * dist}px`,
          '--r': `${Math.round((angle * 180) / Math.PI)}deg`,
          '--d': `${Math.round(Math.random() * 120)}ms`,
          '--c': COLORS[i % COLORS.length],
          '--w': `${6 + Math.round(Math.random() * 14)}px`,
        } as CSSProperties;
      }),
    [count],
  );

  return (
    <div className="goal-burst" aria-hidden="true">
      <span className="goal-burst__ring" />
      <span className="goal-burst__ring goal-burst__ring--late" />
      {shards.map((style, i) => (
        <span key={i} className="goal-burst__shard" style={style} />
      ))}
    </div>
  );
}
