import { useId } from 'react';

/**
 * Rocketdle mark: a hex-panelled match ball with a blue/orange team glow and a boost trail.
 * Original artwork (not Psyonix's logo). The same drawing lives in public/favicon.svg.
 */
export function LogoMark({ size = 30 }: { size?: number }) {
  // React's ids contain characters (":" or "«»") that break url(#…) references in SVG.
  const id = `lm${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <svg className="logo-mark" width={size * 1.5} height={size} viewBox="0 0 48 32" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-ball`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f4f7fd" />
          <stop offset="1" stopColor="#9fb3d8" />
        </linearGradient>
        <linearGradient id={`${id}-ring`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2d8cff" />
          <stop offset="0.5" stopColor="#64adff" />
          <stop offset="0.5" stopColor="#ff9d57" />
          <stop offset="1" stopColor="#ff7a1a" />
        </linearGradient>
        {/* userSpaceOnUse: a horizontal line has a zero-height box, so bounding-box gradients wouldn't paint */}
        <linearGradient id={`${id}-blue`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="20" y2="0">
          <stop offset="0" stopColor="#2d8cff" stopOpacity="0.15" />
          <stop offset="1" stopColor="#64adff" />
        </linearGradient>
        <linearGradient id={`${id}-orange`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="20" y2="0">
          <stop offset="0" stopColor="#ff7a1a" stopOpacity="0.15" />
          <stop offset="1" stopColor="#ff9d57" />
        </linearGradient>
        <linearGradient id={`${id}-white`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="20" y2="0">
          <stop offset="0" stopColor="#eaf0fb" stopOpacity="0.1" />
          <stop offset="1" stopColor="#eaf0fb" stopOpacity="0.9" />
        </linearGradient>
      </defs>

      {/* boost trail */}
      <g className="logo-mark__trail" strokeLinecap="round">
        <line x1="3" y1="10" x2="20" y2="10" stroke={`url(#${id}-blue)`} strokeWidth="3.2" />
        <line x1="0.5" y1="16" x2="19" y2="16" stroke={`url(#${id}-white)`} strokeWidth="3.2" />
        <line x1="3" y1="22" x2="20" y2="22" stroke={`url(#${id}-orange)`} strokeWidth="3.2" />
      </g>

      {/* ball */}
      <g className="logo-mark__ball">
        <circle cx="32" cy="16" r="13.6" fill="none" stroke={`url(#${id}-ring)`} strokeWidth="1.8" />
        <circle cx="32" cy="16" r="12" fill={`url(#${id}-ball)`} />
        <g stroke="#1d2843" strokeWidth="1.3" strokeLinejoin="round" fill="none">
          <path d="M36.6 16 L44 16 M34.3 19.98 L38 26.39 M29.7 19.98 L26 26.39 M27.4 16 L20 16 M29.7 12.02 L26 5.61 M34.3 12.02 L38 5.61" />
        </g>
        <polygon points="36.6,16 34.3,19.98 29.7,19.98 27.4,16 29.7,12.02 34.3,12.02" fill="#1d2843" />
        <path d="M41.2 8.6 a12 12 0 0 1 2.4 6.2 l-4.2 -0.2 z M24.4 24.6 a12 12 0 0 1 -3.6 -5 l3.9 -0.6 z" fill="#5b6684" opacity="0.55" />
      </g>
    </svg>
  );
}
