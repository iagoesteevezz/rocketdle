import { useEffect, useState } from 'react';
import { msUntilNextUtcMidnight } from '../lib/seed';

const pad = (n: number) => String(n).padStart(2, '0');

export function formatDuration(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}

export function Countdown() {
  const [ms, setMs] = useState(msUntilNextUtcMidnight);
  useEffect(() => {
    const id = window.setInterval(() => setMs(msUntilNextUtcMidnight()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <time className="countdown" aria-live="off">
      {formatDuration(ms)}
    </time>
  );
}
