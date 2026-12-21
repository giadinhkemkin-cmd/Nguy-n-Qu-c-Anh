import React, { type CSSProperties, type ReactNode } from 'react';
import type { TrophyKind } from '../types';

/* ============================================================================
 * BALLON D'LOVE trophy family — 21 original golden inline-SVG trophies.
 *
 * Every trophy shares the same palette, highlights and ceremonial plinth
 * (gold disc → neck → knot → black-marble base with gold bands and an
 * engraved nameplate). Only the central motif changes per award.
 *
 * viewBox is 200 × 280; `size` is the rendered width in px (height = 1.4×).
 * Gradient / clip ids are unique per instance (React.useId) so any number of
 * trophies can live in one document (story thumbnails, exports, ZIP renders).
 * ========================================================================== */

export const TROPHY_KINDS: TrophyKind[] = [
  'ballon', 'boot', 'coach', 'humanitarian', 'injury', 'goal', 'contract', 'disappointment', 'transfer', 'sub', 'drought',
  'assist', 'offside', 'mystery', 'fan', 'trophyless', 'comeback', 'mascot', 'transferKing', 'violation', 'downbad',
];

/** Dark-gold outline used on every shape. */
const O = '#5a3f0f';
const G1 = '#fff6d4';
const G2 = '#f6dc8a';
const G3 = '#dcb04a';
const G4 = '#a77d24';
const G5 = '#5f4412';
const CREAM = '#f8ecd0';

interface Paint {
  /** id prefix (unique per instance) */
  p: string;
  /** cylinder metal (horizontal shading) */
  m: string;
  /** flat gold (vertical shading) */
  v: string;
  /** sphere gold */
  b: string;
  /** ruby enamel */
  r: string;
  /** parchment */
  pa: string;
  /** soft specular highlight */
  s: string;
}

const HEART = 'M50 88 C20 66 2 48 2 28 C2 13 14 2 28 2 C38 2 46 8 50 16 C54 8 62 2 72 2 C86 2 98 13 98 28 C98 48 80 66 50 88 Z';

/** Heart centred on (x, y), `w` px wide (in the 200×280 trophy space). */
function Heart({ x, y, w, fill, stroke = O, sw = 1.4, hl = true, rot = 0 }: { x: number; y: number; w: number; fill: string; stroke?: string; sw?: number; hl?: boolean; rot?: number }) {
  const s = w / 96;
  return (
    <g transform={`rotate(${rot} ${x} ${y}) translate(${x - 50 * s} ${y - 45 * s}) scale(${s})`}>
      <path d={HEART} fill={fill} stroke={stroke} strokeWidth={sw / s} strokeLinejoin="round" />
      {hl && <path d="M26 13 C15 15 10 25 12 36" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth={6} strokeLinecap="round" />}
    </g>
  );
}

/** 4-point sparkle */
function Spark({ x, y, r = 6, o = 0.9 }: { x: number; y: number; r?: number; o?: number }) {
  const k = r * 0.22;
  return <path d={`M${x} ${y - r} L${x + k} ${y - k} L${x + r} ${y} L${x + k} ${y + k} L${x} ${y + r} L${x - k} ${y + k} L${x - r} ${y} L${x - k} ${y - k} Z`} fill={G1} opacity={o} />;
}

/** Arrow head pointing along angle `a` (deg) with tip at (x, y). */
function Head({ x, y, a, l = 14, w = 11, fill, stroke = O }: { x: number; y: number; a: number; l?: number; w?: number; fill: string; stroke?: string }) {
  return <path d={`M0 0 L${-l} ${-w / 2} L${-l * 0.72} 0 L${-l} ${w / 2} Z`} transform={`translate(${x} ${y}) rotate(${a})`} fill={fill} stroke={stroke} strokeWidth={1} strokeLinejoin="round" />;
}

const pt = (cx: number, cy: number, r: number, deg: number): [number, number] => [cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)];

/* ---------------------------------------------------------------- plinth */
function Plinth({ u }: { u: Paint }) {
  return (
    <g>
      {/* neck + knot + tier */}
      <path d="M76 198 C86 204 90 208 90 216 L110 216 C110 208 114 204 124 198 Z" fill={u.m} stroke={O} strokeWidth={1.2} />
      <rect x={84} y={213} width={32} height={7} rx={3.5} fill={u.m} stroke={O} strokeWidth={1} />
      <path d="M88 220 L112 220 L134 231 L66 231 Z" fill={u.m} stroke={O} strokeWidth={1.1} strokeLinejoin="round" />
      {/* marble base */}
      <rect x={50} y={231} width={100} height={37} rx={3} fill={`url(#${u.p}k)`} stroke={G4} strokeWidth={1.2} />
      <path d="M58 236 L66 262 M120 234 L134 264 M88 250 L96 266" stroke="#fff" strokeOpacity=".06" strokeWidth={2} />
      <rect x={47} y={229} width={106} height={5} rx={2} fill={u.m} stroke={O} strokeWidth={0.8} />
      <rect x={44} y={266} width={112} height={8} rx={2.5} fill={u.m} stroke={O} strokeWidth={0.9} />
      {/* nameplate */}
      <rect x={73} y={242} width={54} height={15} rx={2} fill={u.v} stroke={O} strokeWidth={0.8} />
      <path d="M80 247.5 H120 M85 252 H115" stroke={G5} strokeWidth={1.2} strokeOpacity=".7" />
      {/* top disc the motif stands on */}
      <ellipse cx={100} cy={197} rx={46} ry={8} fill={u.m} stroke={O} strokeWidth={1.2} />
      <ellipse cx={100} cy={195.5} rx={41} ry={5} fill={u.v} opacity={0.9} />
    </g>
  );
}

/* ---------------------------------------------------------------- motifs */
type Motif = (u: Paint) => ReactNode;

const MOTIFS: Record<TrophyKind, Motif> = {
  /* Men's Ballon d'Or — golden ball with a ruby heart panel */
  ballon: (u) => {
    const cx = 100;
    const cy = 106;
    const inner = [0, 1, 2, 3, 4].map((k) => pt(cx, cy, 36, -90 + 72 * k));
    const spokes = [0, 1, 2, 3, 4].map((k) => {
      const a = -90 + 72 * k;
      const [x1, y1] = pt(cx, cy, 36, a);
      const [x2, y2] = pt(cx, cy, 56, a);
      const [l1x, l1y] = pt(x2, y2, 26, a - 52);
      const [l2x, l2y] = pt(x2, y2, 26, a + 52);
      const [e1x, e1y] = pt(l1x, l1y, 30, a - 6);
      const [e2x, e2y] = pt(l2x, l2y, 30, a + 6);
      return `M${x1} ${y1} L${x2} ${y2} M${x2} ${y2} L${l1x} ${l1y} L${e1x} ${e1y} M${x2} ${y2} L${l2x} ${l2y} L${e2x} ${e2y}`;
    });
    return (
      <g>
        <defs>
          <clipPath id={`${u.p}cb`}>
            <circle cx={cx} cy={cy} r={74} />
          </clipPath>
        </defs>
        <path d="M84 176 Q100 186 116 176 L121 196 L79 196 Z" fill={u.m} stroke={O} strokeWidth={1.2} />
        <circle cx={cx} cy={cy} r={75} fill={u.b} stroke={O} strokeWidth={1.6} />
        <g clipPath={`url(#${u.p}cb)`}>
          <path d={`M${inner.map(([x, y]) => `${x} ${y}`).join(' L')} Z`} fill="#b8862a" fillOpacity=".35" stroke="#6b4a10" strokeOpacity=".55" strokeWidth={2.2} strokeLinejoin="round" />
          <path d={spokes.join(' ')} fill="none" stroke="#6b4a10" strokeOpacity=".45" strokeWidth={2} strokeLinejoin="round" />
        </g>
        <Heart x={cx} y={cy + 2} w={44} fill={u.r} />
        <ellipse cx={70} cy={70} rx={26} ry={13} transform="rotate(-38 70 70)" fill={u.s} />
        <circle cx={cx} cy={cy} r={75} fill="none" stroke={G1} strokeOpacity=".35" strokeWidth={1} />
      </g>
    );
  },

  /* Golden Boot — boot with a heart badge */
  boot: (u) => (
    <g>
      <ellipse cx={100} cy={190} rx={60} ry={7} fill={G5} opacity={0.35} />
      <path
        d="M46 78 C50 70 66 66 80 72 L90 78 C96 96 108 110 128 118 C150 126 168 132 174 150 C178 162 172 170 160 172 L58 174 C46 174 38 166 38 152 C38 124 40 98 46 78 Z"
        fill={u.v}
        stroke={O}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      {/* collar + tongue */}
      <path d="M46 78 C56 86 72 86 88 78" fill="none" stroke={O} strokeWidth={1.4} />
      <path d="M80 72 C86 64 96 64 100 70 L106 90 L92 92 Z" fill={u.m} stroke={O} strokeWidth={1.2} strokeLinejoin="round" />
      {/* laces */}
      <path d="M94 90 L108 84 M98 99 L114 93 M104 108 L121 101 M112 116 L129 109" stroke={G1} strokeWidth={3} strokeLinecap="round" />
      <path d="M94 90 L108 84 M98 99 L114 93 M104 108 L121 101 M112 116 L129 109" stroke={O} strokeWidth={0.8} strokeLinecap="round" fill="none" />
      {/* heel counter */}
      <path d="M40 132 C52 128 62 134 64 150 C66 162 60 172 56 174" fill="none" stroke={O} strokeWidth={1.2} strokeOpacity=".7" />
      {/* sole */}
      <path d="M44 168 L168 164 Q176 166 172 174 L60 182 Q46 182 44 168 Z" fill={u.m} stroke={O} strokeWidth={1.3} strokeLinejoin="round" />
      {[62, 82, 118, 140, 158].map((x, i) => (
        <path key={i} d={`M${x - 5} ${178 - i * 0.6} L${x + 5} ${177.5 - i * 0.6} L${x + 3} ${190} L${x - 3} ${190} Z`} fill={u.m} stroke={O} strokeWidth={1} />
      ))}
      <Heart x={84} y={140} w={34} fill={u.r} />
      <path d="M118 120 C138 128 158 134 166 148" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth={3} strokeLinecap="round" />
      <path d="M50 88 C46 110 44 130 46 150" fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth={3} strokeLinecap="round" />
    </g>
  ),

  /* Johan Cruyff — tactics board on an easel + whistle */
  coach: (u) => (
    <g>
      <path d="M72 150 L60 192 M128 150 L140 192" stroke={u.m} strokeWidth={7} strokeLinecap="round" />
      <path d="M72 150 L60 192 M128 150 L140 192" stroke={O} strokeWidth={1} strokeLinecap="round" fill="none" opacity={0.5} />
      <rect x={26} y={36} width={148} height={118} rx={10} fill={u.m} stroke={O} strokeWidth={1.6} />
      <rect x={35} y={45} width={130} height={100} rx={5} fill="#16261c" stroke={O} strokeWidth={1} />
      <g stroke={G2} strokeOpacity=".5" strokeWidth={1.4} fill="none">
        <rect x={41} y={51} width={118} height={88} rx={2} />
        <path d="M100 51 V139" />
        <circle cx={100} cy={95} r={14} />
        <path d="M41 77 H55 V113 H41 M159 77 H145 V113 H159" />
      </g>
      <g stroke={G2} strokeWidth={3.2} strokeLinecap="round" fill="none">
        <circle cx={62} cy={70} r={6} />
        <circle cx={66} cy={120} r={6} />
        <path d="M118 64 l9 9 m0 -9 l-9 9 M122 112 l9 9 m0 -9 l-9 9" />
      </g>
      <path d="M68 74 C88 96 102 66 128 92" fill="none" stroke={G1} strokeWidth={2.4} strokeDasharray="5 5" strokeLinecap="round" />
      <Heart x={140} y={96} w={22} fill={u.r} sw={1} />
      {/* whistle on its lanyard */}
      <path d="M166 150 C170 160 170 168 164 174" fill="none" stroke="#a5132d" strokeWidth={2.4} />
      <g transform="rotate(-18 150 178)">
        <rect x={150} y={168} width={26} height={12} rx={4} fill={u.m} stroke={O} strokeWidth={1.1} />
        <circle cx={148} cy={178} r={14} fill={u.b} stroke={O} strokeWidth={1.3} />
        <circle cx={148} cy={178} r={5} fill={G5} opacity={0.6} />
      </g>
      <path d="M32 44 L60 42" stroke="#fff" strokeOpacity=".5" strokeWidth={2} strokeLinecap="round" />
    </g>
  ),

  /* Sócrates — hands cradling a heart */
  humanitarian: (u) => {
    const hand = 'M100 190 C70 190 40 174 28 142 C24 130 30 120 40 122 C48 124 52 134 58 144 C64 154 78 160 100 160 Z';
    const fingers = 'M40 122 C36 108 44 100 52 106 C58 112 60 124 64 134 M52 106 C52 94 62 90 68 98 C72 106 72 120 76 132 M68 98 C70 88 80 88 84 96 C86 106 86 120 88 130';
    return (
      <g>
        <g stroke={G1} strokeOpacity=".5" strokeWidth={2} strokeLinecap="round">
          {[-150, -125, -100, -80, -55, -30].map((a) => {
            const [x1, y1] = pt(100, 98, 52, a);
            const [x2, y2] = pt(100, 98, 70, a);
            return <path key={a} d={`M${x1} ${y1} L${x2} ${y2}`} />;
          })}
        </g>
        <Heart x={100} y={102} w={70} fill={u.r} sw={1.6} />
        <Spark x={52} y={52} r={7} />
        <Spark x={150} y={46} r={5} />
        {[0, 1].map((side) => (
          <g key={side} transform={side ? 'translate(200 0) scale(-1 1)' : undefined}>
            <path d={fingers} fill="none" stroke={O} strokeWidth={9.5} strokeLinecap="round" />
            <path d={fingers} fill="none" stroke={u.v} strokeWidth={7.5} strokeLinecap="round" />
            <path d={hand} fill={u.v} stroke={O} strokeWidth={1.5} strokeLinejoin="round" />
            <path d="M36 138 C48 164 70 178 96 182" fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth={2.4} strokeLinecap="round" />
          </g>
        ))}
      </g>
    );
  },

  /* Longest Injury — bandaged heart */
  injury: (u) => (
    <g>
      <Heart x={100} y={112} w={150} fill={u.v} sw={1.8} />
      <path d="M78 160 L92 146 L86 134 L98 124" fill="none" stroke={G5} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" opacity={0.7} />
      {[-34, 34].map((a, i) => (
        <g key={a} transform={`rotate(${a} 100 100)`}>
          <rect x={44} y={88} width={112} height={26} rx={12} fill={CREAM} stroke={O} strokeWidth={1.3} />
          <rect x={84} y={90} width={32} height={22} rx={3} fill="#ecd7aa" stroke={O} strokeWidth={0.8} strokeOpacity=".6" />
          {[54, 62, 70, 130, 138, 146].map((x) => (
            <g key={x}>
              <circle cx={x} cy={96} r={1.4} fill={G4} opacity={0.6} />
              <circle cx={x} cy={106} r={1.4} fill={G4} opacity={0.6} />
            </g>
          ))}
          {i === 1 && <path d="M92 98 h16 M92 104 h16" stroke="#c9a96a" strokeWidth={1} />}
        </g>
      ))}
      <path d="M56 70 C52 82 54 96 60 104" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth={3} strokeLinecap="round" />
    </g>
  ),

  /* Puskás — ball curling into the top corner with a heart trail */
  goal: (u) => (
    <g>
      <path d="M44 84 L156 84 L156 188 M44 84 L44 188" stroke={G2} strokeOpacity=".35" strokeWidth={1.4} fill="none" />
      <g stroke={G2} strokeOpacity=".28" strokeWidth={1}>
        {[0, 1, 2, 3, 4, 5, 6].map((k) => (
          <path key={`v${k}`} d={`M${44 + k * 16} 84 L${34 + k * 22} 188`} />
        ))}
        {[0, 1, 2, 3, 4, 5].map((k) => (
          <path key={`h${k}`} d={`M${44 - k * 2} ${84 + k * 20} L${156 + k * 2} ${84 + k * 20}`} />
        ))}
      </g>
      <path d="M28 190 L28 64 L172 64 L172 190" fill="none" stroke={O} strokeWidth={10} strokeLinejoin="round" />
      <path d="M28 190 L28 64 L172 64 L172 190" fill="none" stroke={u.m} strokeWidth={8} strokeLinejoin="round" />
      <path d="M31 186 L31 67 L168 67" fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth={1.6} />
      <path d="M36 176 C66 172 92 146 104 118 C112 100 124 90 140 88" fill="none" stroke={G1} strokeOpacity=".55" strokeWidth={2} strokeDasharray="2 7" strokeLinecap="round" />
      <Heart x={44} y={172} w={11} fill={u.r} sw={0.8} hl={false} />
      <Heart x={74} y={160} w={14} fill={u.r} sw={0.8} hl={false} />
      <Heart x={98} y={132} w={17} fill={u.r} sw={0.9} hl={false} />
      <Heart x={114} y={104} w={20} fill={u.r} sw={1} hl={false} />
      <circle cx={146} cy={92} r={17} fill={u.b} stroke={O} strokeWidth={1.4} />
      <path d="M146 84 l7 5 -3 8 h-8 l-3 -8z" fill={G5} opacity={0.55} />
      <path d="M137 85 C139 81 143 79 147 79" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth={2} strokeLinecap="round" />
      <Spark x={162} y={112} r={6} />
      <Spark x={126} y={74} r={4} />
    </g>
  ),

  /* Longest Contract — signed scroll + ring */
  contract: (u) => (
    <g>
      <path d="M48 48 H150 V170 H48 Z" fill={u.pa} stroke={O} strokeWidth={1.2} />
      <rect x={36} y={38} width={126} height={16} rx={8} fill={u.m} stroke={O} strokeWidth={1.2} />
      <rect x={36} y={164} width={126} height={16} rx={8} fill={u.m} stroke={O} strokeWidth={1.2} />
      <Heart x={99} y={68} w={14} fill={u.r} sw={0.8} hl={false} />
      <g stroke="#8a6a3a" strokeWidth={2} strokeLinecap="round" opacity={0.75}>
        <path d="M62 84 H136 M62 94 H130 M62 104 H136 M62 114 H112" />
      </g>
      <path d="M62 140 C68 128 74 146 80 134 C84 126 86 144 94 136 C100 130 104 138 112 134" fill="none" stroke="#7a1022" strokeWidth={2.2} strokeLinecap="round" />
      <path d="M60 148 H114" stroke="#8a6a3a" strokeWidth={1} opacity={0.6} />
      {/* ring */}
      <circle cx={140} cy={152} r={20} fill="none" stroke={O} strokeWidth={9} />
      <circle cx={140} cy={152} r={20} fill="none" stroke={u.m} strokeWidth={7} />
      <path d="M124 142 C128 136 134 133 140 132" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth={1.6} />
      <path d="M140 118 L150 128 L140 138 L130 128 Z" fill="#fffaf0" stroke={O} strokeWidth={1.2} />
      <path d="M140 118 L144 128 L140 138 M130 128 H150" fill="none" stroke="#b8c4d6" strokeWidth={0.8} />
      <Spark x={154} y={114} r={6} />
    </g>
  ),

  /* Biggest Disappointment — cracked heart */
  disappointment: (u) => {
    const zig = '100 30, 92 58, 108 82, 94 108, 106 134, 98 162, 100 200';
    return (
      <g>
        <defs>
          <clipPath id={`${u.p}hl`}>
            <polygon points={`0 0, 100 0, ${zig}, 0 200`} />
          </clipPath>
          <clipPath id={`${u.p}hr`}>
            <polygon points={`200 0, 100 0, ${zig}, 200 200`} />
          </clipPath>
        </defs>
        <g transform="rotate(-7 100 186) translate(-6 0)">
          <g clipPath={`url(#${u.p}hl)`}>
            <Heart x={100} y={106} w={150} fill={u.v} sw={1.8} />
          </g>
          <polyline points={zig} fill="none" stroke={O} strokeWidth={1.4} clipPath={`url(#${u.p}hl)`} />
        </g>
        <g transform="rotate(7 100 186) translate(6 0)">
          <g clipPath={`url(#${u.p}hr)`}>
            <Heart x={100} y={106} w={150} fill={u.v} sw={1.8} hl={false} />
          </g>
        </g>
        <polyline points="100 30, 92 58, 108 82, 94 108, 106 134, 98 162" fill="none" stroke="#a5132d" strokeOpacity=".55" strokeWidth={3} />
        <path d="M86 178 l6 -6 4 8z M112 182 l5 -7 5 6z M100 190 l3 -5 3 5z" fill={u.v} stroke={O} strokeWidth={0.8} />
      </g>
    );
  },

  /* Blockbuster Transfer — heart with a plane on an orbit */
  transfer: (u) => (
    <g>
      <ellipse cx={100} cy={110} rx={86} ry={36} transform="rotate(-18 100 110)" fill="none" stroke={G2} strokeOpacity=".6" strokeWidth={2} strokeDasharray="7 6" />
      <Heart x={100} y={112} w={104} fill={u.v} sw={1.6} />
      <Heart x={100} y={112} w={46} fill={u.r} sw={1} hl={false} />
      <path d="M38 152 C56 160 96 154 132 140" fill="none" stroke={G1} strokeOpacity=".75" strokeWidth={3} strokeLinecap="round" />
      <Head x={138} y={137} a={-24} fill={G2} />
      {/* plane */}
      <g transform="translate(152 66) rotate(-30)">
        <path d="M-26 0 C-26 -4 -20 -5 -14 -5 L16 -5 C24 -5 28 -2 28 0 C28 2 24 5 16 5 L-14 5 C-20 5 -26 4 -26 0 Z" fill={u.v} stroke={O} strokeWidth={1.2} />
        <path d="M2 -4 L-10 -24 L-3 -24 L14 -4 Z M2 4 L-10 24 L-3 24 L14 4 Z M-22 -3 L-28 -12 L-24 -12 L-16 -3 Z M-22 3 L-28 12 L-24 12 L-16 3 Z" fill={u.m} stroke={O} strokeWidth={1} strokeLinejoin="round" />
        <path d="M-10 -1.5 H18" stroke="#fff" strokeOpacity=".7" strokeWidth={1.4} />
      </g>
      <path d="M106 54 C120 42 132 44 138 52" fill="none" stroke={G1} strokeOpacity=".5" strokeWidth={2} strokeDasharray="3 5" strokeLinecap="round" />
    </g>
  ),

  /* Super Sub — substitution board */
  sub: (u) => (
    <g>
      <rect x={90} y={142} width={20} height={48} rx={5} fill={u.m} stroke={O} strokeWidth={1.2} />
      <path d="M94 150 V184 M100 150 V184 M106 150 V184" stroke={G5} strokeOpacity=".5" strokeWidth={1} />
      <rect x={24} y={44} width={152} height={104} rx={12} fill={u.m} stroke={O} strokeWidth={1.6} />
      <rect x={33} y={53} width={134} height={86} rx={6} fill="#0c0a0c" stroke={O} strokeWidth={1} />
      <g fill="#fff" opacity={0.05}>
        {Array.from({ length: 7 }, (_, r) => Array.from({ length: 13 }, (_, c) => <circle key={`${r}-${c}`} cx={40 + c * 10} cy={60 + r * 12} r={1.6} />))}
      </g>
      {/* in (gold, up) */}
      <path d="M58 122 V82" stroke={G2} strokeWidth={8} strokeLinecap="round" />
      <path d="M44 88 L58 70 L72 88 Z" fill={G2} />
      {/* out (ruby, down) */}
      <path d="M142 70 V110" stroke="#e0304d" strokeWidth={8} strokeLinecap="round" />
      <path d="M128 104 L142 122 L156 104 Z" fill="#e0304d" />
      <Heart x={100} y={96} w={34} fill={u.r} stroke="#ff9aa8" sw={1} />
      <path d="M30 50 H70" stroke="#fff" strokeOpacity=".5" strokeWidth={2} strokeLinecap="round" />
    </g>
  ),

  /* Longest Goal Drought — a snapped, leaning goalpost on a sun-cracked mound,
   * a wilted heart drooping from the cracks (deliberately NOT a square goal frame,
   * so it never reads like the Puskás net) */
  drought: (u) => (
    <g>
      {/* blazing sun */}
      <circle cx={148} cy={46} r={15} fill={u.b} stroke={O} strokeWidth={1} />
      {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a, k) => {
        const [x1, y1] = pt(148, 46, 19, a);
        const [x2, y2] = pt(148, 46, k % 2 ? 24 : 29, a);
        return <path key={a} d={`M${x1} ${y1} L${x2} ${y2}`} stroke={G2} strokeWidth={2.2} strokeLinecap="round" />;
      })}
      <path d="M140 40 C142 36 146 34 150 34" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth={1.6} strokeLinecap="round" />
      {/* heat shimmer */}
      <path d="M96 30 c4 -4 8 4 12 0 s8 4 12 0 M90 44 c4 -4 8 4 12 0 s8 4 12 0" fill="none" stroke={G2} strokeOpacity=".4" strokeWidth={1.4} strokeLinecap="round" />
      {/* limp net hanging from the snapped crossbar */}
      <g fill="none" stroke={G2} strokeOpacity=".35" strokeWidth={1}>
        <path d="M66 72 C70 104 64 130 70 158" />
        <path d="M80 76 C86 106 80 132 86 156" />
        <path d="M94 80 C100 106 96 128 100 152" />
        <path d="M60 96 C74 104 88 104 98 100 M58 120 C72 128 86 128 98 124 M56 144 C70 150 84 150 96 146" />
      </g>
      {/* leaning post + snapped crossbar */}
      <path d="M48 168 L64 62 L104 76" fill="none" stroke={O} strokeWidth={10} strokeLinejoin="round" strokeLinecap="round" />
      <path d="M48 168 L64 62 L104 76" fill="none" stroke={u.m} strokeWidth={8} strokeLinejoin="round" strokeLinecap="round" />
      <path d="M104 76 l4 -6 l2 8 l5 -3 l-3 9 z" fill={u.v} stroke={O} strokeWidth={1} strokeLinejoin="round" />
      <path d="M52 160 L66 66" stroke="#fff" strokeOpacity=".45" strokeWidth={1.6} strokeLinecap="round" />
      {/* cracked mound */}
      <path d="M16 194 C26 156 66 146 100 146 C134 146 174 156 184 194 C130 200 70 200 16 194 Z" fill={u.v} stroke={O} strokeWidth={1.4} strokeLinejoin="round" />
      <g fill="none" stroke={G5} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M40 166 L52 176 L46 190 M52 176 L72 172 L80 182 L74 196 M80 182 L100 178" />
        <path d="M100 152 L104 166 L96 178 L100 178 L118 186 L114 196 M104 166 L124 162 L138 172 L150 168 M138 172 L136 188 M150 168 L166 178 L172 190" />
      </g>
      <path d="M34 166 C54 152 86 150 104 151" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth={2} strokeLinecap="round" />
      {/* the broken half of the crossbar lying in the dust */}
      <g transform="rotate(-9 150 176)">
        <rect x={128} y={171} width={42} height={8} rx={3} fill={u.m} stroke={O} strokeWidth={1.2} />
        <path d="M128 171 l-4 3 l3 1 l-3 3 l4 1 z" fill={u.v} stroke={O} strokeWidth={0.8} />
      </g>
      {/* wilted heart on a drooping stem */}
      <path d="M118 162 C116 132 124 106 140 100 C150 96 156 104 154 114" fill="none" stroke={O} strokeWidth={4.6} strokeLinecap="round" />
      <path d="M118 162 C116 132 124 106 140 100 C150 96 156 104 154 114" fill="none" stroke={G3} strokeWidth={2.8} strokeLinecap="round" />
      <path d="M120 140 C112 136 108 128 110 122 C118 124 122 132 120 140 Z" fill={u.v} stroke={O} strokeWidth={1} />
      <Heart x={154} y={128} w={30} fill={u.r} sw={1.1} rot={170} />
      <path d="M160 146 C158 150 159 153 161 153 C163 153 164 150 160 146 Z" fill={u.r} stroke={O} strokeWidth={0.6} />
    </g>
  ),

  /* Assist King — passes converging into a heart target */
  assist: (u) => (
    <g>
      <circle cx={122} cy={86} r={52} fill="none" stroke={G2} strokeOpacity=".35" strokeWidth={2} />
      <circle cx={122} cy={86} r={38} fill="none" stroke={G2} strokeOpacity=".55" strokeWidth={2} />
      <Heart x={122} y={88} w={46} fill={u.r} sw={1.2} />
      <path d="M46 176 C70 172 96 150 104 116" fill="none" stroke={G1} strokeWidth={3} strokeDasharray="7 6" strokeLinecap="round" />
      <Head x={106} y={110} a={-74} fill={G2} />
      <path d="M38 124 C58 104 74 92 96 90" fill="none" stroke={G1} strokeWidth={3} strokeDasharray="7 6" strokeLinecap="round" />
      <Head x={100} y={90} a={-4} fill={G2} />
      <path d="M150 176 C156 156 150 142 136 124" fill="none" stroke={G1} strokeWidth={3} strokeDasharray="7 6" strokeLinecap="round" />
      <Head x={132} y={118} a={-128} fill={G2} />
      {[
        [40, 178],
        [32, 128],
        [152, 180],
      ].map(([x, y]) => (
        <g key={x + y}>
          <circle cx={x} cy={y} r={11} fill={u.b} stroke={O} strokeWidth={1.2} />
          <path d={`M${x} ${y - 5} l4.5 3.2 -1.7 5.3 h-5.6 l-1.7 -5.3z`} fill={G5} opacity={0.5} />
        </g>
      ))}
      <Spark x={168} y={44} r={6} />
    </g>
  ),

  /* Most Offsides — raised linesman flag */
  offside: (u) => {
    const wave = 'M66 38 C88 28 110 48 132 38 C144 33 152 34 160 38 L160 100 C152 96 144 95 132 100 C110 110 88 90 66 100 Z';
    return (
      <g>
        <defs>
          <clipPath id={`${u.p}fl`}>
            <path d={wave} />
          </clipPath>
        </defs>
        <rect x={58} y={26} width={9} height={168} rx={4} fill={u.m} stroke={O} strokeWidth={1.2} />
        <circle cx={62.5} cy={26} r={7} fill={u.b} stroke={O} strokeWidth={1} />
        <rect x={56} y={148} width={13} height={44} rx={4} fill="#2a1a10" stroke={O} strokeWidth={1} />
        <g clipPath={`url(#${u.p}fl)`}>
          <rect x={60} y={20} width={110} height={90} fill="#b5182f" />
          {Array.from({ length: 4 }, (_, r) =>
            Array.from({ length: 5 }, (_, c) => ((r + c) % 2 === 0 ? <rect key={`${r}${c}`} x={66 + c * 19} y={28 + r * 19} width={19} height={19} fill={G2} /> : null)),
          )}
          <path d="M66 50 C88 40 110 60 132 50 C144 45 152 46 160 50" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth={4} />
        </g>
        <path d={wave} fill="none" stroke={O} strokeWidth={1.4} />
        <path d="M150 128 C162 120 170 110 172 96 M140 136 C156 130 170 120 178 104" fill="none" stroke={G1} strokeOpacity=".5" strokeWidth={2} strokeLinecap="round" />
        <Heart x={122} y={150} w={30} fill={u.r} sw={1} rot={12} />
      </g>
    );
  },

  /* Most Mysterious — masked question mark */
  mystery: (u) => (
    <g>
      <path d="M64 80 C62 48 86 30 104 30 C130 30 146 48 146 70 C146 96 118 104 108 118 C102 126 102 134 102 146" fill="none" stroke={O} strokeWidth={27} strokeLinecap="round" />
      <path d="M64 80 C62 48 86 30 104 30 C130 30 146 48 146 70 C146 96 118 104 108 118 C102 126 102 134 102 146" fill="none" stroke={u.m} strokeWidth={24} strokeLinecap="round" />
      <path d="M70 70 C74 50 88 40 102 38" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth={4} strokeLinecap="round" />
      <circle cx={102} cy={176} r={14} fill={u.b} stroke={O} strokeWidth={1.4} />
      {/* masquerade mask */}
      <path
        d="M30 70 C50 58 74 60 92 70 C96 72 104 72 108 70 C126 60 150 58 170 70 C170 90 158 104 138 104 C122 104 112 94 100 88 C88 94 78 104 62 104 C42 104 30 90 30 70 Z"
        fill="#1d0b12"
        stroke={G2}
        strokeWidth={2.4}
        strokeLinejoin="round"
      />
      <path d="M46 78 C54 72 70 72 78 80 C72 90 54 90 46 78 Z M122 80 C130 72 146 72 154 78 C146 90 128 90 122 80 Z" fill="#0a0507" stroke={G3} strokeWidth={1.4} />
      <path d="M36 72 C52 62 74 64 90 72" fill="none" stroke={G1} strokeOpacity=".5" strokeWidth={1.4} />
      {/* feather */}
      <path d="M168 70 C182 54 186 34 178 16 C170 32 164 50 168 70 Z" fill={u.r} stroke={O} strokeWidth={1} />
      <path d="M168 70 C172 52 176 36 178 16" fill="none" stroke={G2} strokeWidth={1} />
      <circle cx={100} cy={84} r={4} fill={u.r} stroke={G2} strokeWidth={1} />
    </g>
  ),

  /* Most Loyal Fan — megaphone + scarf */
  fan: (u) => (
    <g>
      {[52, 68].map((r) => {
        const [x1, y1] = pt(140, 70, r, -72);
        const [x2, y2] = pt(140, 70, r, -12);
        return <path key={r} d={`M${x1} ${y1} A${r} ${r} 0 0 1 ${x2} ${y2}`} fill="none" stroke={G1} strokeOpacity={r === 52 ? 0.7 : 0.4} strokeWidth={3} strokeLinecap="round" />;
      })}
      <Heart x={178} y={28} w={18} fill={u.r} sw={0.8} hl={false} rot={14} />
      <Heart x={186} y={88} w={13} fill={u.r} sw={0.8} hl={false} rot={20} />
      {/* megaphone */}
      <path d="M53.4 132.5 L66.6 147.5 L163.8 97 L116.2 43 Z" fill={u.v} stroke={O} strokeWidth={1.5} strokeLinejoin="round" />
      <ellipse cx={140} cy={70} rx={36} ry={11} transform="rotate(48.7 140 70)" fill={u.m} stroke={O} strokeWidth={1.5} />
      <ellipse cx={141} cy={69} rx={30} ry={7} transform="rotate(48.7 141 69)" fill="#2a1a0c" />
      <path d="M62 128 L122 54" stroke="#fff" strokeOpacity=".5" strokeWidth={3} strokeLinecap="round" />
      <rect x={44} y={128} width={22} height={16} rx={4} transform="rotate(-41 55 136)" fill={u.m} stroke={O} strokeWidth={1.2} />
      <path d="M86 128 L78 154 L92 156 L98 124 Z" fill={u.m} stroke={O} strokeWidth={1.2} strokeLinejoin="round" />
      {/* scarf */}
      <path d="M20 160 C60 150 140 150 180 160 L178 178 C140 168 60 168 22 178 Z" fill="#a5132d" stroke={O} strokeWidth={1.3} strokeLinejoin="round" />
      <path d="M50 156 L50 172 M80 153 L80 168 M120 153 L120 168 M150 156 L150 172" stroke={G2} strokeWidth={7} />
      <path d="M20 160 L22 178 M180 160 L178 178" stroke={O} strokeWidth={1} />
      {[24, 30, 36, 166, 172, 178].map((x) => (
        <path key={x} d={`M${x} ${x < 100 ? 177 : 176} l-1 12`} stroke={G2} strokeWidth={2} strokeLinecap="round" />
      ))}
    </g>
  ),

  /* Trophyless — empty cabinet with a cobweb */
  trophyless: (u) => (
    <g>
      <path d="M34 192 L34 62 C34 34 62 18 100 18 C138 18 166 34 166 62 L166 192" fill="#120c10" fillOpacity=".55" stroke={O} strokeWidth={9} />
      <path d="M34 192 L34 62 C34 34 62 18 100 18 C138 18 166 34 166 62 L166 192" fill="none" stroke={u.m} strokeWidth={7} />
      <path d="M50 70 C54 50 70 38 88 34" fill="none" stroke="#fff" strokeOpacity=".18" strokeWidth={8} strokeLinecap="round" />
      {/* empty mini-plinth with ghost outline */}
      <path d="M78 98 C78 130 90 142 100 146 C110 142 122 130 122 98 Z M90 146 H110 L114 162 H86 Z" fill="none" stroke={G2} strokeOpacity=".3" strokeWidth={1.6} strokeDasharray="4 5" />
      <rect x={76} y={162} width={48} height={12} rx={2} fill={u.m} stroke={O} strokeWidth={1} />
      <rect x={70} y={174} width={60} height={18} rx={2} fill={u.v} stroke={O} strokeWidth={1} />
      <path d="M84 181 H116" stroke={G5} strokeOpacity=".6" strokeWidth={1.4} />
      {/* cobweb in the top-left corner */}
      <g stroke={G1} strokeOpacity=".7" strokeWidth={1} fill="none">
        {[0, 18, 36, 54, 72, 90].map((a) => {
          const [x, y] = pt(40, 56, 54, a - 10);
          return <path key={a} d={`M40 56 L${x} ${y}`} />;
        })}
        {[16, 30, 44].map((r) => {
          const pts = [0, 18, 36, 54, 72, 90].map((a) => pt(40, 56, r, a - 10));
          const d = pts
            .map(([x, y], i) => {
              if (!i) return `M${x} ${y}`;
              const [px, py] = pts[i - 1];
              const mx = 40 + ((x + px) / 2 - 40) * 0.82;
              const my = 56 + ((y + py) / 2 - 56) * 0.82;
              return `Q${mx} ${my} ${x} ${y}`;
            })
            .join(' ');
          return <path key={r} d={d} />;
        })}
      </g>
      <path d="M138 34 V70" stroke={G1} strokeOpacity=".6" strokeWidth={0.8} />
      <circle cx={138} cy={74} r={4.5} fill="#1a0e08" stroke={G2} strokeWidth={1} />
      <path d="M133 72 l-4 -3 M133 76 l-4 3 M143 72 l4 -3 M143 76 l4 3" stroke={G2} strokeWidth={0.9} />
    </g>
  ),

  /* Comeback — circular arrow around a winged heart */
  comeback: (u) => {
    const r = 72;
    const [sx, sy] = pt(100, 106, r, 112);
    const [ex, ey] = pt(100, 106, r, 58);
    const arc = `M${sx} ${sy} A${r} ${r} 0 1 1 ${ex} ${ey}`;
    return (
      <g>
        <path d={arc} fill="none" stroke={O} strokeWidth={15} strokeLinecap="round" />
        <path d={arc} fill="none" stroke={u.m} strokeWidth={12} strokeLinecap="round" />
        <path d={`M${pt(100, 106, r, 200)[0]} ${pt(100, 106, r, 200)[1]} A${r} ${r} 0 0 1 ${pt(100, 106, r, 250)[0]} ${pt(100, 106, r, 250)[1]}`} fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth={3} strokeLinecap="round" />
        <Head x={ex + 10} y={ey + 12} a={150} l={30} w={30} fill={u.v} />
        {/* wings */}
        {[0, 1].map((s) => (
          <g key={s} transform={s ? 'translate(200 0) scale(-1 1)' : undefined}>
            <path d="M78 98 C62 80 44 76 32 84 C42 88 46 92 48 96 C40 96 36 100 34 106 C44 104 50 106 54 110 C48 112 46 116 46 122 C58 116 70 114 80 116 Z" fill={u.v} stroke={O} strokeWidth={1.2} strokeLinejoin="round" />
          </g>
        ))}
        <Heart x={100} y={108} w={52} fill={u.r} sw={1.2} />
        <path d="M86 150 C90 140 96 136 100 130 C104 136 110 140 114 150 C108 146 104 148 100 156 C96 148 92 146 86 150 Z" fill="#e0304d" opacity={0.8} />
        <path d="M94 150 C96 144 100 140 100 140 C100 140 104 144 106 150 C103 148 100 150 100 154 C100 150 97 148 94 150 Z" fill={G2} />
      </g>
    );
  },

  /* Mascot of the Year — a cheerful star */
  mascot: (u) => {
    const star = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => pt(100, 112, k % 2 ? 36 : 80, -90 + 36 * k));
    return (
      <g>
        <path d={`M${star.map(([x, y]) => `${x} ${y}`).join(' L')} Z`} fill={u.v} stroke={O} strokeWidth={2.4} strokeLinejoin="round" />
        <path d={`M${star.map(([x, y]) => `${100 + (x - 100) * 0.84} ${112 + (y - 112) * 0.84}`).join(' L')} Z`} fill="none" stroke="#fff" strokeOpacity=".3" strokeWidth={1.4} strokeLinejoin="round" />
        <ellipse cx={86} cy={108} rx={6} ry={9} fill="#2a1508" />
        <ellipse cx={114} cy={108} rx={6} ry={9} fill="#2a1508" />
        <circle cx={88} cy={105} r={2.4} fill="#fff" />
        <circle cx={116} cy={105} r={2.4} fill="#fff" />
        <path d="M88 124 C94 134 106 134 112 124" fill="#6d0b1d" stroke="#2a1508" strokeWidth={2.4} strokeLinecap="round" />
        <ellipse cx={74} cy={124} rx={8} ry={5} fill="#e0304d" opacity={0.45} />
        <ellipse cx={126} cy={124} rx={8} ry={5} fill="#e0304d" opacity={0.45} />
        <path d="M78 40 C84 30 94 28 100 34" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth={3} strokeLinecap="round" />
        <Heart x={172} y={70} w={22} fill={u.r} sw={0.9} rot={16} />
        <Spark x={30} y={60} r={7} />
        <Spark x={160} y={170} r={5} />
      </g>
    );
  },

  /* Transfer King — crown over crossed transfer arrows */
  transferKing: (u) => (
    <g>
      <path d="M34 178 L162 48 M166 178 L38 48" stroke={O} strokeWidth={8} strokeLinecap="round" />
      <path d="M34 178 L162 48 M166 178 L38 48" stroke={u.m} strokeWidth={6} strokeLinecap="round" />
      <Head x={172} y={38} a={-45} l={26} w={22} fill={u.v} />
      <Head x={28} y={38} a={-135} l={26} w={22} fill={u.v} />
      <path d="M30 182 l-8 4 M30 182 l2 -10 M170 182 l8 4 M170 182 l-2 -10" stroke={G3} strokeWidth={3} strokeLinecap="round" />
      {/* crown */}
      <path d="M48 160 L40 82 L74 116 L100 66 L126 116 L160 82 L152 160 Z" fill={u.v} stroke={O} strokeWidth={1.8} strokeLinejoin="round" />
      <rect x={44} y={150} width={112} height={26} rx={5} fill={u.m} stroke={O} strokeWidth={1.4} />
      {[40, 100, 160].map((x, i) => (
        <circle key={x} cx={x} cy={i === 1 ? 62 : 78} r={7} fill={u.b} stroke={O} strokeWidth={1.1} />
      ))}
      <circle cx={74} cy={113} r={4} fill={u.b} stroke={O} strokeWidth={0.8} />
      <circle cx={126} cy={113} r={4} fill={u.b} stroke={O} strokeWidth={0.8} />
      {[64, 136].map((x) => (
        <path key={x} d={`M${x} 157 l6 6 -6 6 -6 -6z`} fill={u.r} stroke={O} strokeWidth={0.8} />
      ))}
      <Heart x={100} y={130} w={30} fill={u.r} sw={1} />
      <path d="M52 100 L56 146" stroke="#fff" strokeOpacity=".45" strokeWidth={3} strokeLinecap="round" />
    </g>
  ),

  /* Contract Violation — torn contract + red card */
  violation: (u) => (
    <g>
      <g transform="rotate(-8 70 110)">
        <path d="M34 40 H96 L90 62 L100 82 L88 104 L98 128 L86 150 L94 176 H34 Z" fill={u.pa} stroke={O} strokeWidth={1.2} strokeLinejoin="round" />
        <path d="M44 58 H84 M44 68 H80 M44 78 H86 M44 88 H78 M44 98 H82" stroke="#8a6a3a" strokeWidth={2} strokeLinecap="round" opacity={0.7} />
        <path d="M44 156 C50 146 56 160 62 150" fill="none" stroke="#7a1022" strokeWidth={2} strokeLinecap="round" />
      </g>
      <g transform="rotate(9 130 110) translate(8 0)">
        <path d="M108 42 H164 V176 H112 L104 152 L114 128 L102 104 L112 82 L102 62 Z" fill={u.pa} stroke={O} strokeWidth={1.2} strokeLinejoin="round" />
        <path d="M120 58 H154 M118 68 H150 M122 78 H156" stroke="#8a6a3a" strokeWidth={2} strokeLinecap="round" opacity={0.7} />
      </g>
      {/* red card */}
      <g transform="rotate(14 112 120)">
        <rect x={80} y={70} width={66} height={92} rx={7} fill={u.r} stroke={G2} strokeWidth={2.4} />
        <rect x={86} y={76} width={54} height={80} rx={4} fill="none" stroke={G1} strokeOpacity=".35" strokeWidth={1} />
        <path d="M86 80 L106 80" stroke="#fff" strokeOpacity=".55" strokeWidth={3} strokeLinecap="round" />
        <Heart x={113} y={118} w={26} fill="none" stroke={G2} sw={2.2} hl={false} />
        <path d="M113 104 L108 116 L116 120 L110 134" fill="none" stroke={G2} strokeWidth={2} strokeLinejoin="round" />
      </g>
      <Spark x={168} y={44} r={6} />
    </g>
  ),

  /* Most Down Bad — melting, drooping heart */
  downbad: (u) => (
    <g>
      <ellipse cx={100} cy={188} rx={56} ry={7} fill={u.v} stroke={O} strokeWidth={1.2} />
      <g transform="rotate(8 100 100)">
        <Heart x={100} y={92} w={140} fill={u.v} sw={1.8} hl={false} />
      </g>
      {/* drips */}
      <path
        d="M58 120 C58 142 54 150 54 160 C54 168 64 168 64 160 C64 150 66 140 70 132 Z M84 140 C84 160 80 172 80 180 C80 188 92 188 92 180 C92 168 94 156 96 146 Z M116 142 C118 150 120 160 120 168 C120 174 130 174 130 168 C130 158 128 148 128 138 Z M138 128 C140 136 144 142 144 150 C144 156 152 156 152 150 C152 142 148 132 146 122 Z"
        fill={u.v}
        stroke={O}
        strokeWidth={1.3}
        strokeLinejoin="round"
      />
      <path d="M86 150 C86 162 84 170 84 176" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth={2} strokeLinecap="round" />
      <path d="M50 64 C46 76 48 88 54 96" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth={3.2} strokeLinecap="round" />
      {/* sad face */}
      <path d="M78 92 C82 98 88 98 92 94 M112 96 C116 100 122 100 126 94" fill="none" stroke={G5} strokeWidth={2.6} strokeLinecap="round" />
      <path d="M90 118 C96 112 108 112 114 120" fill="none" stroke={G5} strokeWidth={2.6} strokeLinecap="round" />
      <path d="M130 104 C128 110 130 114 133 114 C136 114 137 110 133 104 Z" fill="#cfe4ff" opacity={0.9} />
    </g>
  ),
};

/* ---------------------------------------------------------------- Trophy */
export function Trophy({ kind, size = 200, className, style, halo = true }: { kind: TrophyKind; size?: number; className?: string; style?: CSSProperties; halo?: boolean }) {
  const p = 't' + React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const u: Paint = { p, m: `url(#${p}m)`, v: `url(#${p}v)`, b: `url(#${p}b)`, r: `url(#${p}r)`, pa: `url(#${p}pa)`, s: `url(#${p}s)` };
  const motif = MOTIFS[kind] ?? MOTIFS.ballon;
  return (
    <svg viewBox="0 0 200 280" width={size} height={size * 1.4} className={className} style={style} aria-hidden data-trophy={kind}>
      <defs>
        <linearGradient id={`${p}m`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#5f4412" />
          <stop offset=".18" stopColor="#b98a2c" />
          <stop offset=".42" stopColor="#fff1b8" />
          <stop offset=".56" stopColor="#f1d27a" />
          <stop offset=".8" stopColor="#a77d24" />
          <stop offset="1" stopColor="#4a3410" />
        </linearGradient>
        <linearGradient id={`${p}v`} x1="0" y1="0" x2=".35" y2="1">
          <stop offset="0" stopColor="#fff6d4" />
          <stop offset=".28" stopColor="#f3d681" />
          <stop offset=".62" stopColor="#cf9f3a" />
          <stop offset="1" stopColor="#7a5414" />
        </linearGradient>
        <radialGradient id={`${p}b`} cx=".36" cy=".3" r=".78">
          <stop offset="0" stopColor="#fffbe8" />
          <stop offset=".2" stopColor="#f8e29a" />
          <stop offset=".52" stopColor="#dcb04a" />
          <stop offset=".82" stopColor="#8a6418" />
          <stop offset="1" stopColor="#3f2a08" />
        </radialGradient>
        <radialGradient id={`${p}r`} cx=".36" cy=".3" r=".8">
          <stop offset="0" stopColor="#ff9aa8" />
          <stop offset=".35" stopColor="#e0304d" />
          <stop offset=".75" stopColor="#8e0f25" />
          <stop offset="1" stopColor="#4a0612" />
        </radialGradient>
        <linearGradient id={`${p}pa`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fdf4dc" />
          <stop offset="1" stopColor="#e2c992" />
        </linearGradient>
        <radialGradient id={`${p}s`} cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#fff" stopOpacity=".75" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${p}k`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2b2014" />
          <stop offset=".5" stopColor="#130e09" />
          <stop offset="1" stopColor="#070504" />
        </linearGradient>
        <radialGradient id={`${p}h`} cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#ffe9a8" stopOpacity=".42" />
          <stop offset=".45" stopColor="#e0b75a" stopOpacity=".14" />
          <stop offset="1" stopColor="#e0b75a" stopOpacity="0" />
        </radialGradient>
      </defs>
      {halo && <circle cx={100} cy={106} r={100} fill={`url(#${p}h)`} />}
      <Plinth u={u} />
      {motif(u)}
    </svg>
  );
}

export const TROPHY_RATIO = 1.4;
export { G1 as TROPHY_GOLD_LIGHT, G2 as TROPHY_GOLD, G3 as TROPHY_GOLD_MID };
