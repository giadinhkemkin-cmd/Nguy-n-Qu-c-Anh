import React from 'react';

/* ============================================================================
 * Small building blocks shared by the NOMINEES section (prefix: nm-).
 * ========================================================================== */

export const clean = (v?: string | null) => (v ?? '').trim();

/** Strip quote marks the admin may have typed around a nickname
 *  (we add our own typographic quotes). */
export const cleanNick = (v?: string | null) => clean(v).replace(/^["'“”‘’«»„]+|["'“”‘’«»„]+$/g, '').trim();

/** Shirt number without a leading "#" / "No." (we add our own framing). */
export const cleanNumber = (v?: string | null) => clean(v).replace(/^(#\s*|no\.\s*)/i, '').trim();

/** Pick a value from length-based tiers: [[maxLen, value], ...], last = fallback */
export function tier<T>(len: number, tiers: [number, T][], fallback: T): T {
  for (const [max, v] of tiers) if (len <= max) return v;
  return fallback;
}

/** Circular "NOMINEE · BALLON D'OR 2026" seal (inline SVG, unique ids). */
export function NomineeSeal({ size = 170, className, style }: { size?: number; className?: string; style?: React.CSSProperties }) {
  const uid = React.useId().replace(/:/g, '');
  const ring = `nmr${uid}`;
  const gold = `nmg${uid}`;
  const disc = `nmd${uid}`;
  const ball = `nmb${uid}`;
  return (
    <svg className={className} style={style} viewBox="0 0 200 200" width={size} height={size} aria-hidden>
      <defs>
        <linearGradient id={gold} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8a6418" />
          <stop offset=".22" stopColor="#e6c260" />
          <stop offset=".4" stopColor="#fff4c6" />
          <stop offset=".58" stopColor="#dcb04a" />
          <stop offset=".8" stopColor="#8f6a1c" />
          <stop offset="1" stopColor="#f1d27a" />
        </linearGradient>
        <radialGradient id={disc} cx="40%" cy="32%" r="80%">
          <stop offset="0" stopColor="#3a1420" />
          <stop offset=".65" stopColor="#170a10" />
          <stop offset="1" stopColor="#0b0609" />
        </radialGradient>
        <path id={ring} d="M100,100 m-74,0 a74,74 0 1,1 148,0 a74,74 0 1,1 -148,0" />
        <clipPath id={ball}>
          <circle cx="100" cy="104" r="24" />
        </clipPath>
      </defs>
      <circle cx="100" cy="100" r="97" fill={`url(#${disc})`} />
      <circle cx="100" cy="100" r="95" fill="none" stroke={`url(#${gold})`} strokeWidth="3" />
      <circle cx="100" cy="100" r="88" fill="none" stroke={`url(#${gold})`} strokeWidth="1" opacity=".6" />
      <circle cx="100" cy="100" r="58" fill="none" stroke={`url(#${gold})`} strokeWidth="1" opacity=".6" />
      <text fill={`url(#${gold})`} style={{ fontFamily: 'Cinzel, serif', fontWeight: 700, fontSize: 15.5, letterSpacing: '0.14em' }}>
        <textPath href={`#${ring}`} startOffset="0" textLength="458" lengthAdjust="spacing">
          NOMINEE ✦ BALLON D'OR ✦ 2026 ✦ OFFICIAL ✦
        </textPath>
      </text>
      {/* golden match ball: gold leather, dark panels, seams (clipped to the ball) */}
      <circle cx="100" cy="104" r="24" fill={`url(#${gold})`} />
      <g clipPath={`url(#${ball})`} fill="#170a10">
        <polygon points="100.00,95.50 108.08,101.37 105.00,110.88 95.00,110.88 91.92,101.37" />
        <polygon points="100.00,88.00 93.34,83.16 95.89,75.34 104.11,75.34 106.66,83.16" />
        <polygon points="115.22,99.06 117.76,91.23 125.99,91.23 128.53,99.06 121.87,103.89" />
        <polygon points="109.40,116.94 117.63,116.94 120.18,124.77 113.52,129.61 106.86,124.77" />
        <polygon points="90.60,116.94 93.14,124.77 86.48,129.61 79.82,124.77 82.37,116.94" />
        <polygon points="84.78,99.06 78.13,103.89 71.47,99.06 74.01,91.23 82.24,91.23" />
        <path
          d="M100 95.5V88.5M108.08 101.37l6.66-2.16M105 110.88l4.11 5.66M95 110.88l-4.11 5.66M91.92 101.37l-6.66-2.16"
          fill="none"
          stroke="#170a10"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </g>
      <circle cx="100" cy="104" r="24" fill="none" stroke="#fff4c6" strokeWidth="1" opacity=".55" />
      <text x="100" y="152" textAnchor="middle" fill={`url(#${gold})`} style={{ fontFamily: 'Oswald, sans-serif', fontWeight: 600, fontSize: 15, letterSpacing: '0.3em' }}>
        2026
      </text>
    </svg>
  );
}

/** Full-bleed faint pitch markings used behind the squad poster (portrait: a
 *  vertical pitch; landscape: a horizontal one). */
export function PitchLines({ landscape = false }: { landscape?: boolean }) {
  const uid = React.useId().replace(/:/g, '');
  const grad = (
    <defs>
      <linearGradient id={`nmp${uid}`} x1="0" y1="0" x2={landscape ? '1' : '0'} y2={landscape ? '0' : '1'}>
        <stop offset="0" stopColor="#f6dc8a" stopOpacity="0" />
        <stop offset=".3" stopColor="#f6dc8a" stopOpacity=".5" />
        <stop offset=".7" stopColor="#f6dc8a" stopOpacity=".5" />
        <stop offset="1" stopColor="#f6dc8a" stopOpacity="0" />
      </linearGradient>
    </defs>
  );
  if (landscape)
    return (
      <svg className="nm-pitch" viewBox="0 0 1920 1080" width="1920" height="1080" aria-hidden>
        {grad}
        <g fill="none" stroke={`url(#nmp${uid})`} strokeWidth="2">
          <rect x="70" y="170" width="1780" height="840" rx="6" />
          <line x1="960" y1="170" x2="960" y2="1010" />
          <circle cx="960" cy="590" r="190" />
          <circle cx="960" cy="590" r="6" fill="#f6dc8a" fillOpacity=".5" />
          <rect x="70" y="380" width="200" height="420" />
          <rect x="1650" y="380" width="200" height="420" />
          <path d="M270 500 a 110 110 0 0 1 0 180 M1650 500 a 110 110 0 0 0 0 180" />
        </g>
      </svg>
    );
  return (
    <svg className="nm-pitch" viewBox="0 0 1080 1920" width="1080" height="1920" aria-hidden>
      {grad}
      <g fill="none" stroke={`url(#nmp${uid})`} strokeWidth="2">
        <rect x="70" y="300" width="940" height="1620" rx="6" />
        <line x1="70" y1="1190" x2="1010" y2="1190" />
        <circle cx="540" cy="1190" r="230" />
        <circle cx="540" cy="1190" r="6" fill="#f6dc8a" fillOpacity=".5" />
        <rect x="300" y="300" width="480" height="190" />
        <rect x="420" y="300" width="240" height="70" />
        <path d="M430 490 a 120 120 0 0 0 220 0" />
      </g>
    </svg>
  );
}

/**
 * Concentric golden halo rings behind the profile portrait (decorative).
 * Clipped to the inside of the gold double frame and faded out at the top so
 * the rings never cross the frame or the header text (see .nm-halo-clip).
 * Portrait: centred on the arched photo (top right); landscape: on the photo
 * column (left).
 */
export function HaloRings({ landscape = false }: { landscape?: boolean }) {
  const uid = React.useId().replace(/:/g, '');
  const [w, h, cx, cy, r] = landscape ? [1920, 1080, 380, 560, 330] : [1080, 1920, 690, 560, 372];
  return (
    <div className="nm-halo-clip" aria-hidden>
      <svg className="nm-halo" viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden>
        <defs>
          <linearGradient id={`nmh${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f6dc8a" stopOpacity=".55" />
            <stop offset=".6" stopColor="#f6dc8a" stopOpacity=".12" />
            <stop offset="1" stopColor="#f6dc8a" stopOpacity="0" />
          </linearGradient>
          <radialGradient id={`nmw${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#d3223f" stopOpacity=".38" />
            <stop offset=".55" stopColor="#6d0b1d" stopOpacity=".18" />
            <stop offset="1" stopColor="#6d0b1d" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx={cx} cy={cy} r={r + 98} fill={`url(#nmw${uid})`} />
        <g fill="none" stroke={`url(#nmh${uid})`}>
          <circle cx={cx} cy={cy} r={r} strokeWidth="1.5" />
          <circle cx={cx} cy={cy} r={r + 58} strokeWidth="1" strokeDasharray="2 10" />
          <circle cx={cx} cy={cy} r={r + 128} strokeWidth="1" opacity=".6" />
        </g>
      </svg>
    </div>
  );
}
