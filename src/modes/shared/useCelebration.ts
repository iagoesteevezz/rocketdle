import { useEffect, useState } from 'react';
import { motionEnabled } from '../../lib/motion';

const BURST_MS = 900;

/**
 * End-of-round sequence shared by every mode. A win waits for the reveal animation, fires the
 * goal burst, then opens the result modal. A loss waits for the reveal, then opens the modal with
 * the answer, without a burst. `resetKey` closes everything when the round changes.
 */
export function useCelebration(freshWin: boolean, revealMs: number, resetKey: unknown, freshLoss = false) {
  const [winOpen, setWinOpen] = useState(false);
  const [burst, setBurst] = useState(false);
  const [celebrated, setCelebrated] = useState(false);
  const freshEnd = freshWin || freshLoss;

  useEffect(() => {
    if (!freshEnd) return;
    const motion = motionEnabled();
    const wait = motion ? revealMs : 0;
    const timers = [
      window.setTimeout(() => motion && freshWin && setBurst(true), wait),
      window.setTimeout(
        () => {
          setWinOpen(true);
          setCelebrated(true);
        },
        wait + (motion && freshWin ? BURST_MS * 0.55 : 250),
      ),
      window.setTimeout(() => setBurst(false), wait + BURST_MS + 400),
    ];
    return () => timers.forEach(window.clearTimeout);
  }, [freshEnd, freshWin, revealMs]);

  useEffect(() => {
    setWinOpen(false);
    setCelebrated(false);
    setBurst(false);
  }, [resetKey]);

  return { winOpen, setWinOpen, burst, celebrated };
}
