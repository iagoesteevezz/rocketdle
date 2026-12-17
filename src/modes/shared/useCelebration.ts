import { useEffect, useState } from 'react';
import { motionEnabled } from '../../lib/motion';

const BURST_MS = 900;

/**
 * Win sequence shared by every mode: wait for the reveal animation, fire the goal burst,
 * then open the result modal. `resetKey` closes everything when the round changes.
 */
export function useCelebration(freshWin: boolean, revealMs: number, resetKey: unknown) {
  const [winOpen, setWinOpen] = useState(false);
  const [burst, setBurst] = useState(false);
  const [celebrated, setCelebrated] = useState(false);

  useEffect(() => {
    if (!freshWin) return;
    const motion = motionEnabled();
    const wait = motion ? revealMs : 0;
    const timers = [
      window.setTimeout(() => motion && setBurst(true), wait),
      window.setTimeout(
        () => {
          setWinOpen(true);
          setCelebrated(true);
        },
        wait + (motion ? BURST_MS * 0.55 : 0),
      ),
      window.setTimeout(() => setBurst(false), wait + BURST_MS + 400),
    ];
    return () => timers.forEach(window.clearTimeout);
  }, [freshWin, revealMs]);

  useEffect(() => {
    setWinOpen(false);
    setCelebrated(false);
    setBurst(false);
  }, [resetKey]);

  return { winOpen, setWinOpen, burst, celebrated };
}
