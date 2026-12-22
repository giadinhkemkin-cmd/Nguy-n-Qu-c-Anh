import React from 'react';
import type { Award, Content, Player } from '../../types';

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

/** Resolve a player's nominations (award ids) into award objects, keeping
 *  the admin's order and silently dropping ids that no longer exist. */
export function nominationAwards(content: Content, player: Player): Award[] {
  const seen = new Set<string>();
  const out: Award[] = [];
  for (const id of player.nominations ?? []) {
    if (seen.has(id)) continue;
    seen.add(id);
    const a = content.awards.find((x) => x.id === id);
    if (a) out.push(a);
  }
  return out;
}

export const pad2 = (n: number) => String(n).padStart(2, '0');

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

/** Tiny marker for an award group: a golden ball for main awards, a diamond for special ones. */
export function AwardMark({ main }: { main: boolean }) {
  return main ? (
    <svg className="nm-mark" viewBox="0 0 24 24" aria-hidden>
      <circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M12 6.6l3.6 2.6-1.4 4.3H9.8L8.4 9.2z" fill="currentColor" />
      <path d="M12 2.5v4.1M15.6 9.2l3.9-1.3M14.2 13.5l2.5 3.4M9.8 13.5l-2.5 3.4M8.4 9.2L4.5 7.9" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  ) : (
    <svg className="nm-mark" viewBox="0 0 24 24" aria-hidden>
      <path d="M12 3l7 9-7 9-7-9z" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M12 8l3.4 4-3.4 4-3.4-4z" fill="currentColor" />
    </svg>
  );
}

/** Full-bleed faint pitch markings used behind the squad poster. */
export function PitchLines() {
  const uid = React.useId().replace(/:/g, '');
  return (
    <svg className="nm-pitch" viewBox="0 0 1080 1920" width="1080" height="1920" aria-hidden>
      <defs>
        <linearGradient id={`nmp${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f6dc8a" stopOpacity="0" />
          <stop offset=".35" stopColor="#f6dc8a" stopOpacity=".55" />
          <stop offset=".8" stopColor="#f6dc8a" stopOpacity=".4" />
          <stop offset="1" stopColor="#f6dc8a" stopOpacity="0" />
        </linearGradient>
      </defs>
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
 */
export function HaloRings() {
  const uid = React.useId().replace(/:/g, '');
  return (
    <div className="nm-halo-clip" aria-hidden>
      <svg className="nm-halo" viewBox="0 0 1080 1920" width="1080" height="1920" aria-hidden>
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
        <circle cx="690" cy="560" r="470" fill={`url(#nmw${uid})`} />
        <g fill="none" stroke={`url(#nmh${uid})`}>
          <circle cx="690" cy="560" r="372" strokeWidth="1.5" />
          <circle cx="690" cy="560" r="430" strokeWidth="1" strokeDasharray="2 10" />
          <circle cx="690" cy="560" r="500" strokeWidth="1" opacity=".6" />
        </g>
      </svg>
    </div>
  );
}

/** Line icons for empty list states. */
export function CabinetIcon({ kind, className = 'nm-cab-ic' }: { kind: 'trophy' | 'ballon'; className?: string }) {
  return kind === 'trophy' ? (
    <svg className={className} viewBox="0 0 48 48" aria-hidden>
      <path d="M15 7h18v9c0 6-4 11-9 11s-9-5-9-11z" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M15 10H8c0 6 3 9 7.5 9.5M33 10h7c0 6-3 9-7.5 9.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M24 27v7M17 41h14M19 34h10v7H19z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  ) : (
    <svg className={className} viewBox="0 0 48 48" aria-hidden>
      <circle cx="24" cy="20" r="13" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M24 13l5 3.6-1.9 5.9h-6.2L19 16.6z" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M18 33l-2 9h16l-2-9" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}
