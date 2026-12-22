import React, { type CSSProperties } from 'react';

/* ============================================================================
 * <HeroTrophy> — the original "Ballon d'Or" trophy, drawn as inline SVG.
 * A golden football (its central pentagon engraved with a star), held by a crown collar on
 * a fluted, flared gold stem, standing on a black lacquer plinth with an
 * engraved gold plate. Halo, light rays, specular highlights, rim light,
 * sparkles and a floor reflection are all optional layers.
 *
 * viewBox: 0 0 640 740 (reflection + rays draw outside it: overflow visible).
 * Plinth floor line is at y = 728 → place the trophy so that line sits on the
 * floor of your composition. Every gradient/filter id is unique per instance.
 * ========================================================================== */

export interface HeroTrophyProps {
  /** Rendered width in px (height = width × 740/640) */
  width?: number;
  className?: string;
  style?: CSSProperties;
  /** Text engraved on the plinth plate */
  engraving?: string;
  /** Small second line on the plate */
  subEngraving?: string;
  rays?: boolean;
  halo?: boolean;
  reflection?: boolean;
  sparkles?: boolean;
}

export const TROPHY_VB = { w: 640, h: 740, floor: 728, ballCx: 320, ballCy: 250, ballR: 175 };

const CX = 320;
const CY = 250;
const R = 175;

/** Orthographic projection of a point on the sphere given its arc distance
 *  from the facing pole (s) and its angle (deg). */
function proj(s: number, deg: number): [number, number] {
  const a = Math.min(s / R, Math.PI / 2 + 0.25);
  const r = R * Math.sin(Math.min(a, Math.PI / 2)) + (a > Math.PI / 2 ? (a - Math.PI / 2) * 30 : 0);
  const t = (deg * Math.PI) / 180;
  return [CX + r * Math.cos(t), CY + r * Math.sin(t)];
}

/** Path through points (s, deg) subdivided so straight seams curve with the ball. */
function seam(pts: [number, number][], steps = 8): string {
  let d = '';
  for (let i = 0; i < pts.length - 1; i++) {
    const [s0, a0] = pts[i];
    const [s1, a1] = pts[i + 1];
    for (let k = i === 0 ? 0 : 1; k <= steps; k++) {
      const t = k / steps;
      const [x, y] = proj(s0 + (s1 - s0) * t, a0 + (a1 - a0) * t);
      d += `${d ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)} `;
    }
  }
  return d.trim();
}

// Central pentagon panel corners, one vertex pointing up.
const CORNERS = [-90, -18, 54, 126, 198];
const S_PANEL = 62; // arc distance of the central panel corners
const S_B = 118; // end of radial seams = outer pentagon top vertex
const S_C = 158;
const S_RIM = 290;

function ballSeams(): { radial: string[]; pent: string[]; hexOuter: string[]; pentFill: string[] } {
  const radial: string[] = [];
  const pent: string[] = [];
  const hexOuter: string[] = [];
  const pentFill: string[] = [];
  CORNERS.forEach((a) => {
    radial.push(seam([[S_PANEL, a], [S_B, a]]));
    // outer pentagon around direction a
    const p: [number, number][] = [[S_C, a - 21], [S_B, a], [S_C, a + 21]];
    pent.push(seam(p));
    pent.push(seam([[S_C, a - 21], [S_RIM, a - 17]]));
    pent.push(seam([[S_C, a + 21], [S_RIM, a + 17]]));
    pentFill.push(seam([[S_RIM, a - 17], [S_C, a - 21], [S_B, a], [S_C, a + 21], [S_RIM, a + 17]]) + ' Z');
    // hexagon outer edge between this pentagon and the next one (by angle)
    const sorted = [...CORNERS].sort((x, y) => x - y);
    const j = sorted.indexOf(a);
    const next = sorted[(j + 1) % sorted.length] + (j === sorted.length - 1 ? 360 : 0);
    hexOuter.push(seam([[S_C, a + 21], [S_C + 34, (a + next) / 2], [S_C, next - 21]]));
    hexOuter.push(seam([[S_C + 34, (a + next) / 2], [S_RIM, (a + next) / 2]]));
  });
  return { radial, pent, hexOuter, pentFill };
}

const SEAMS = ballSeams();

/** Central pentagon panel, following the curve of the ball. */
const PANEL = `M${CORNERS.map((a) => proj(S_PANEL, a).map((v) => v.toFixed(1)).join(' ')).join(' L')} Z`;

/** Five-point star engraved on the central panel (flat, slightly foreshortened). */
const STAR = (() => {
  const pts = Array.from({ length: 10 }, (_, k) => {
    const r = k % 2 ? 15 : 37;
    const t = ((-90 + 36 * k) * Math.PI) / 180;
    return `${(CX + r * Math.cos(t)).toFixed(1)} ${(CY + 3 + r * Math.sin(t)).toFixed(1)}`;
  });
  return `M${pts.join(' L')} Z`;
})();

const RAYS = Array.from({ length: 28 }, (_, i) => {
  const a = (i / 28) * Math.PI * 2 + 0.06;
  const long = i % 2 === 0;
  const len = long ? 470 : 360;
  const w = long ? 0.035 : 0.022;
  const p = (ang: number, r: number) => `${(CX + Math.cos(ang) * r).toFixed(1)},${(CY + Math.sin(ang) * r).toFixed(1)}`;
  return `${p(a - w, 150)} ${p(a, len)} ${p(a + w, 150)}`;
});

const SPARKS: [number, number, number][] = [
  [118, 120, 1.2],
  [548, 92, 0.8],
  [560, 360, 1.4],
  [92, 330, 0.7],
  [470, 40, 0.55],
  [176, 470, 0.6],
  [500, 520, 0.75],
  [236, 66, 0.5],
];

function Spark({ x, y, s, fill }: { x: number; y: number; s: number; fill: string }) {
  const k = 22 * s;
  const n = 3.2 * s;
  return (
    <path
      d={`M${x} ${y - k} Q${x + n} ${y - n} ${x + k} ${y} Q${x + n} ${y + n} ${x} ${y + k} Q${x - n} ${y + n} ${x - k} ${y} Q${x - n} ${y - n} ${x} ${y - k}Z`}
      fill={fill}
    />
  );
}

export function HeroTrophy({
  width = 480,
  className,
  style,
  engraving = "BALLON D'OR",
  subEngraving = 'AWARDS CEREMONY · MMXXVI',
  rays = true,
  halo = true,
  reflection = true,
  sparkles = true,
}: HeroTrophyProps) {
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const id = (n: string) => `ht${uid}${n}`;
  const url = (n: string) => `url(#${id(n)})`;
  const height = (width * TROPHY_VB.h) / TROPHY_VB.w;
  // fit the engraving onto the 236px plate (Cinzel 900 caps ≈ 0.8em + tracking)
  const engr = engraving.trim() || "BALLON D'OR";
  const engrSize = Math.max(7, Math.min(19, Math.floor(222 / (engr.length * 0.92))));
  const engrTrack = engrSize >= 15 ? 2.2 : 1;

  // Fluted stem: strips across a flared cone (y 470 → 600)
  const FLUTES = 13;
  const stemTop = { y: 474, hw: 40 };
  const stemBot = { y: 604, hw: 122 };
  const flutes = Array.from({ length: FLUTES }, (_, i) => {
    const u0 = Math.sin(-Math.PI / 2 + (Math.PI * i) / FLUTES);
    const u1 = Math.sin(-Math.PI / 2 + (Math.PI * (i + 1)) / FLUTES);
    const xt0 = CX + stemTop.hw * u0;
    const xt1 = CX + stemTop.hw * u1;
    const xb0 = CX + stemBot.hw * u0;
    const xb1 = CX + stemBot.hw * u1;
    // concave flare: control points pulled in
    const ym = stemTop.y + (stemBot.y - stemTop.y) * 0.62;
    const xm0 = CX + (stemTop.hw + 18) * u0;
    const xm1 = CX + (stemTop.hw + 18) * u1;
    return `M${xt0} ${stemTop.y} Q${xm0} ${ym} ${xb0} ${stemBot.y} L${xb1} ${stemBot.y} Q${xm1} ${ym} ${xt1} ${stemTop.y}Z`;
  });

  const body = (
    <>
      {/* ---------- base: plinth ---------- */}
      <path d="M156 640 L484 640 L494 728 L146 728Z" fill={url('plinth')} />
      <path d="M156 640 L484 640 L494 728 L146 728Z" fill={url('plinthSide')} />
      <path d="M150 632 Q320 622 490 632 L484 642 Q320 634 156 642Z" fill={url('goldH')} />
      <line x1="152" y1="722" x2="488" y2="722" stroke={url('goldH')} strokeWidth="3" />
      <path d="M164 650 L476 650 L484 716 L156 716Z" fill="none" stroke="rgba(224,183,90,.35)" strokeWidth="1.2" />
      {/* engraved plate */}
      <rect x="198" y="660" width="244" height="50" rx="5" fill={url('plate')} />
      <rect x="202" y="664" width="236" height="42" rx="3" fill="none" stroke="rgba(90,60,12,.55)" strokeWidth="1" />
      <text x="320" y="686.5" textAnchor="middle" fontFamily="Cinzel, serif" fontWeight={900} fontSize={engrSize} letterSpacing={engrTrack} fill="rgba(255,248,214,.55)">
        {engr}
      </text>
      <text x="320" y="685" textAnchor="middle" fontFamily="Cinzel, serif" fontWeight={900} fontSize={engrSize} letterSpacing={engrTrack} fill="#3b2606">
        {engr}
      </text>
      <text x="320" y="701" textAnchor="middle" fontFamily="Oswald, sans-serif" fontWeight={500} fontSize="9" letterSpacing="2.6" fill="#4a320a">
        {subEngraving}
      </text>

      {/* ---------- mouldings ---------- */}
      <rect x="186" y="612" width="268" height="22" rx="9" fill={url('goldCyl')} />
      <rect x="186" y="612" width="268" height="6" rx="3" fill="rgba(255,250,225,.55)" />
      <rect x="200" y="600" width="240" height="16" rx="7" fill={url('goldCylDark')} />

      {/* ---------- fluted stem ---------- */}
      {flutes.map((d, i) => (
        <path key={i} d={d} fill={i % 2 ? url('fluteA') : url('fluteB')} />
      ))}
      <path
        d={`M${CX - stemTop.hw} ${stemTop.y} Q${CX - stemTop.hw - 18} ${stemTop.y + 80} ${CX - stemBot.hw} ${stemBot.y} L${CX + stemBot.hw} ${stemBot.y} Q${CX + stemTop.hw + 18} ${stemTop.y + 80} ${CX + stemTop.hw} ${stemTop.y}Z`}
        fill={url('cylShade')}
      />
      {/* knot + neck */}
      <rect x="272" y="458" width="96" height="20" rx="10" fill={url('goldCyl')} />
      <rect x="276" y="460" width="88" height="5" rx="2.5" fill="rgba(255,250,225,.6)" />
      <path d="M292 440 L348 440 L340 460 L300 460Z" fill={url('goldCylDark')} />

      {/* ---------- crown collar (behind the ball) ---------- */}
      <path d="M226 404 Q320 452 414 404 L398 436 Q320 466 242 436Z" fill={url('goldCylDark')} />
    </>
  );

  const ball = (
    <>
      <circle cx={CX} cy={CY} r={R} fill={url('ball')} />
      <g clipPath={url('ballClip')}>
        {SEAMS.pentFill.map((d, i) => (
          <path key={i} d={d} fill={url('pentFill')} />
        ))}
        {/* central panel: deep gold enamel set in a bright bezel */}
        <path d={PANEL} fill={url('panel')} />
        <path d={PANEL} fill={url('panelGloss')} />
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <g stroke="rgba(255,246,212,.55)" strokeWidth="1.6" transform="translate(-1.1,-1.5)">
            {[...SEAMS.radial, ...SEAMS.pent, ...SEAMS.hexOuter].map((d, i) => (
              <path key={i} d={d} />
            ))}
          </g>
          <g stroke="#5a3a08" strokeWidth="3.2" opacity=".78">
            {[...SEAMS.radial, ...SEAMS.pent, ...SEAMS.hexOuter].map((d, i) => (
              <path key={i} d={d} />
            ))}
          </g>
        </g>
        <path d={PANEL} fill="none" stroke="#5a3a08" strokeWidth="8" strokeOpacity=".7" strokeLinejoin="round" />
        <path d={PANEL} fill="none" stroke={url('goldV')} strokeWidth="5" strokeLinejoin="round" />
        <path d={PANEL} fill="none" stroke="rgba(255,250,225,.7)" strokeWidth="1.2" strokeLinejoin="round" transform="translate(-1,-1.4)" />
        {/* engraved star */}
        <path d={STAR} fill="rgba(60,36,4,.55)" transform="translate(1.4 2)" />
        <path d={STAR} fill={url('goldV')} stroke="#5a3a08" strokeWidth="1.6" strokeLinejoin="round" />
        <path d={STAR} fill="none" stroke="rgba(255,250,225,.75)" strokeWidth="1" strokeLinejoin="round" transform="translate(-.8,-1)" />
        {/* sphere shading, carpet bounce, rim light, specular */}
        <circle cx={CX} cy={CY} r={R} fill={url('sphereShade')} />
        <circle cx={CX} cy={CY} r={R} fill={url('bounce')} />
        <circle cx={CX} cy={CY} r={R - 3} fill="none" stroke={url('rim')} strokeWidth="7" />
        <ellipse cx="256" cy="160" rx="74" ry="44" transform="rotate(-32 256 160)" fill={url('spec')} />
        <ellipse cx="238" cy="146" rx="22" ry="11" transform="rotate(-32 238 146)" fill="rgba(255,255,250,.92)" />
        <ellipse cx="402" cy="340" rx="30" ry="9" transform="rotate(-48 402 340)" fill="rgba(255,240,200,.35)" />
      </g>
      <circle cx={CX} cy={CY} r={R} fill="none" stroke="rgba(120,82,18,.9)" strokeWidth="2" />
    </>
  );

  const collarFront = (
    <>
      {/* front lip of the collar, beaded with gold pearls */}
      <path d="M232 402 Q320 446 408 402 L404 414 Q320 460 236 414Z" fill={url('goldH')} />
      {Array.from({ length: 11 }, (_, i) => {
        const dx = -80 + i * 16;
        const x = CX + dx;
        const y = 402 + 44 * (1 - (dx / 88) ** 2) * 0.5 + 2;
        return (
          <g key={i}>
            <circle cx={x} cy={y} r="4.6" fill={url('goldV')} />
            <circle cx={x - 1.3} cy={y - 1.5} r="1.6" fill="#fffbe8" />
          </g>
        );
      })}
    </>
  );

  return (
    <svg
      className={className}
      style={{ overflow: 'visible', ...style }}
      width={width}
      height={height}
      viewBox={`0 0 ${TROPHY_VB.w} ${TROPHY_VB.h}`}
      aria-hidden
    >
      <defs>
        <radialGradient id={id('ball')} cx="36%" cy="30%" r="78%">
          <stop offset="0" stopColor="#fffbe8" />
          <stop offset=".12" stopColor="#fbe9a8" />
          <stop offset=".3" stopColor="#efc860" />
          <stop offset=".5" stopColor="#d4a23a" />
          <stop offset=".68" stopColor="#a87a22" />
          <stop offset=".84" stopColor="#6e4c12" />
          <stop offset="1" stopColor="#3a2606" />
        </radialGradient>
        <radialGradient id={id('pentFill')} gradientUnits="userSpaceOnUse" cx={CX - 50} cy={CY - 70} r="320">
          <stop offset="0" stopColor="#fff2c0" stopOpacity=".18" />
          <stop offset=".5" stopColor="#b8862a" stopOpacity=".25" />
          <stop offset="1" stopColor="#3a2606" stopOpacity=".55" />
        </radialGradient>
        <radialGradient id={id('panel')} gradientUnits="userSpaceOnUse" cx={CX - 24} cy={CY - 34} r="112">
          <stop offset="0" stopColor="#f6d77e" />
          <stop offset=".3" stopColor="#c9952e" />
          <stop offset=".65" stopColor="#8a5f14" />
          <stop offset="1" stopColor="#4a3006" />
        </radialGradient>
        <linearGradient id={id('panelGloss')} gradientUnits="userSpaceOnUse" x1={CX - 40} y1={CY - 60} x2={CX + 10} y2={CY + 20}>
          <stop offset="0" stopColor="#fff" stopOpacity=".55" />
          <stop offset=".4" stopColor="#fff" stopOpacity=".1" />
          <stop offset=".41" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={id('sphereShade')} cx="44%" cy="40%" r="62%">
          <stop offset=".62" stopColor="#2a1600" stopOpacity="0" />
          <stop offset=".9" stopColor="#2a1600" stopOpacity=".38" />
          <stop offset="1" stopColor="#1a0c00" stopOpacity=".62" />
        </radialGradient>
        <radialGradient id={id('bounce')} cx="50%" cy="104%" r="55%">
          <stop offset="0" stopColor="#ff3a52" stopOpacity=".45" />
          <stop offset=".6" stopColor="#c0182f" stopOpacity=".12" />
          <stop offset="1" stopColor="#c0182f" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id('rim')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset=".55" stopColor="#fff" stopOpacity="0" />
          <stop offset=".8" stopColor="#fff4cf" stopOpacity=".75" />
          <stop offset="1" stopColor="#ffd9a0" stopOpacity=".95" />
        </linearGradient>
        <radialGradient id={id('spec')}>
          <stop offset="0" stopColor="#fff" stopOpacity=".95" />
          <stop offset=".45" stopColor="#fffbe8" stopOpacity=".55" />
          <stop offset="1" stopColor="#fffbe8" stopOpacity="0" />
        </radialGradient>
        <clipPath id={id('ballClip')}>
          <circle cx={CX} cy={CY} r={R} />
        </clipPath>

        <linearGradient id={id('goldH')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#6e4c12" />
          <stop offset=".18" stopColor="#d4a23a" />
          <stop offset=".36" stopColor="#fff4c6" />
          <stop offset=".52" stopColor="#e9c25e" />
          <stop offset=".78" stopColor="#a77d24" />
          <stop offset="1" stopColor="#4d340a" />
        </linearGradient>
        <linearGradient id={id('goldV')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff6d4" />
          <stop offset=".5" stopColor="#e2b84a" />
          <stop offset="1" stopColor="#7a5514" />
        </linearGradient>
        <linearGradient id={id('goldCyl')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#4d340a" />
          <stop offset=".14" stopColor="#a77d24" />
          <stop offset=".32" stopColor="#fff1bd" />
          <stop offset=".42" stopColor="#f3d27a" />
          <stop offset=".7" stopColor="#b88a2a" />
          <stop offset=".9" stopColor="#6e4c12" />
          <stop offset="1" stopColor="#d9a85a" />
        </linearGradient>
        <linearGradient id={id('goldCylDark')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#3a2606" />
          <stop offset=".3" stopColor="#c99a3c" />
          <stop offset=".45" stopColor="#f1d27a" />
          <stop offset=".75" stopColor="#8f6a1c" />
          <stop offset="1" stopColor="#3a2606" />
        </linearGradient>
        <linearGradient id={id('fluteA')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f6dc8a" />
          <stop offset=".5" stopColor="#d4a43c" />
          <stop offset="1" stopColor="#8f6a1c" />
        </linearGradient>
        <linearGradient id={id('fluteB')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff4c6" />
          <stop offset=".45" stopColor="#ebc660" />
          <stop offset="1" stopColor="#a77d24" />
        </linearGradient>
        <linearGradient id={id('cylShade')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#1a0c00" stopOpacity=".7" />
          <stop offset=".2" stopColor="#1a0c00" stopOpacity=".1" />
          <stop offset=".34" stopColor="#fffbe8" stopOpacity=".35" />
          <stop offset=".46" stopColor="#fffbe8" stopOpacity="0" />
          <stop offset=".8" stopColor="#1a0c00" stopOpacity=".3" />
          <stop offset=".93" stopColor="#ff4a5e" stopOpacity=".22" />
          <stop offset="1" stopColor="#1a0c00" stopOpacity=".55" />
        </linearGradient>
        <linearGradient id={id('plinth')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a1c22" />
          <stop offset=".25" stopColor="#120b0f" />
          <stop offset="1" stopColor="#050304" />
        </linearGradient>
        <linearGradient id={id('plinthSide')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity=".6" />
          <stop offset=".3" stopColor="#ffe9b0" stopOpacity=".08" />
          <stop offset=".42" stopColor="#ffe9b0" stopOpacity="0" />
          <stop offset=".92" stopColor="#a5132d" stopOpacity=".12" />
          <stop offset="1" stopColor="#000" stopOpacity=".6" />
        </linearGradient>
        <linearGradient id={id('plate')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8a6418" />
          <stop offset=".22" stopColor="#f1d27a" />
          <stop offset=".4" stopColor="#fff4c6" />
          <stop offset=".6" stopColor="#dcb04a" />
          <stop offset="1" stopColor="#8f6a1c" />
        </linearGradient>

        <radialGradient id={id('halo')} gradientUnits="userSpaceOnUse" cx={CX} cy={CY} r="330">
          <stop offset="0" stopColor="#fff2c4" stopOpacity=".55" />
          <stop offset=".35" stopColor="#f0c860" stopOpacity=".22" />
          <stop offset=".7" stopColor="#c0182f" stopOpacity=".08" />
          <stop offset="1" stopColor="#c0182f" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('rays')} gradientUnits="userSpaceOnUse" cx={CX} cy={CY} r="470">
          <stop offset=".3" stopColor="#fff4cf" stopOpacity=".42" />
          <stop offset=".7" stopColor="#f0c860" stopOpacity=".12" />
          <stop offset="1" stopColor="#f0c860" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('floorGlow')} gradientUnits="userSpaceOnUse" cx={CX} cy="730" r="300" gradientTransform={`translate(0 ${730 * 0.84}) scale(1 .16)`}>
          <stop offset="0" stopColor="#ffe6a0" stopOpacity=".55" />
          <stop offset=".45" stopColor="#ff5a6a" stopOpacity=".2" />
          <stop offset="1" stopColor="#ff5a6a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('shadow')} gradientUnits="userSpaceOnUse" cx={CX} cy="730" r="210" gradientTransform={`translate(0 ${730 * 0.9}) scale(1 .1)`}>
          <stop offset="0" stopColor="#000" stopOpacity=".75" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id('reflFade')} gradientUnits="userSpaceOnUse" x1="0" y1="728" x2="0" y2="830">
          <stop offset="0" stopColor="#fff" stopOpacity=".3" />
          <stop offset=".5" stopColor="#fff" stopOpacity=".06" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id={id('reflMask')} maskUnits="userSpaceOnUse" x="-200" y="728" width="1040" height="260">
          <rect x="-200" y="728" width="1040" height="260" fill={url('reflFade')} />
        </mask>
        <radialGradient id={id('sparkFill')}>
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor="#f6dc8a" />
        </radialGradient>
      </defs>

      {halo && <circle cx={CX} cy={CY} r="330" fill={url('halo')} />}
      {rays && (
        <g fill={url('rays')}>
          {RAYS.map((pts, i) => (
            <polygon key={i} points={pts} />
          ))}
        </g>
      )}

      {/* floor glow + contact shadow */}
      <ellipse cx={CX} cy="730" rx="300" ry="48" fill={url('floorGlow')} />

      {reflection && (
        <g mask={url('reflMask')}>
          <g transform={`translate(0 ${TROPHY_VB.floor * 2}) scale(1 -1)`}>
            {body}
            {ball}
            {collarFront}
          </g>
        </g>
      )}
      <ellipse cx={CX} cy="730" rx="210" ry="21" fill={url('shadow')} />

      {body}
      {ball}
      {collarFront}

      {sparkles && SPARKS.map(([x, y, s], i) => <Spark key={i} x={x} y={y} s={s} fill={url('sparkFill')} />)}
    </svg>
  );
}

export default HeroTrophy;
