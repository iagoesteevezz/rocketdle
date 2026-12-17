import { useEffect, useState } from 'react';
import { motionEnabled } from '../lib/motion';

/** Counts from 0 to `value` once on mount (ease-out, ~700ms). Shows the final value under reduced motion. */
export function CountUp({ value, duration = 700 }: { value: number; duration?: number }) {
  const [shown, setShown] = useState(() => (motionEnabled() ? 0 : value));

  useEffect(() => {
    if (!motionEnabled()) {
      setShown(value);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      setShown(Math.round(value * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);

  return <>{shown}</>;
}
