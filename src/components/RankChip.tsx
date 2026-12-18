import { useEffect, useState } from 'react';
import { RankBadge } from './RankBadge';
import { useT } from '../lib/i18n';
import { currentRank, rankFor } from '../lib/rank';
import { RESULTS_EVENT } from '../lib/results';
import { backfillTodayResults } from '../modes/backfill';
import { url } from '../lib/urls';

/** Header shortcut to the streak page: emblem and days. Refreshes when a puzzle is finished. */
export function RankChip({ path }: { path: string }) {
  const t = useT();
  const [state, setState] = useState(currentRank);
  useEffect(() => {
    const update = () => setState(currentRank());
    backfillTodayResults();
    update();
    window.addEventListener(RESULTS_EVENT, update);
    return () => window.removeEventListener(RESULTS_EVENT, update);
  }, [path]);
  const rank = state.asleep ? null : rankFor(state.streak);
  const label = t({ en: `My streak: ${state.streak} days`, es: `Mi racha: ${state.streak} días` });
  return (
    <a href={url('/streak')} className="rank-chip" aria-label={label} title={label}>
      <RankBadge tier={rank?.tier ?? null} division={rank?.division} size={26} />
      <b>{state.streak}</b>
    </a>
  );
}
