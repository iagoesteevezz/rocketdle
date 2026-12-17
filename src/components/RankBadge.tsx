import { TIERS } from '../lib/rank';

/**
 * The real Rocket League rank icon (© Psyonix), public/ranks/0..22.webp in the game's own order:
 * 0 Unranked, 1–21 the seven tiers × I–III, 22 Supersonic Legend.
 */
export function RankBadge({ tier, division = 1, size = 56 }: { tier: number | null; division?: number | null; size?: number }) {
  const icon = tier === null ? 0 : tier === TIERS.length - 1 ? 22 : tier * 3 + (division ?? 1);
  return <img className="rank-badge" src={`${import.meta.env.BASE_URL}ranks/${icon}.webp`} alt="" width={size} height={size} />;
}
