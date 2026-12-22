import React from 'react';

/* ============================================================================
 * TEAM OF THE YEAR — stadium + pitch backdrop (full-bleed inline SVG).
 * The pitch is drawn with a real perspective projection (pinhole camera above
 * and behind the near goal), so every marking is geometrically correct:
 * stripes, boxes, arcs and goals all converge on the same vanishing point.
 * Everything is deterministic (seeded random) so exports match the viewer.
 * ========================================================================== */

/* ---------- projection ---------- */
const CX = 540;
export const NEAR_Y = 1712; // screen y of the near goal line
const FAR_Y = 596; // screen y of the far goal line
const FAR_RATIO = 0.5; // far width / near width
const NEAR_HALF_W = 640; // half of the 68 m pitch width at the near goal line, px
const L = 105; // pitch length (m)
const HALF = 34; // half pitch width (m)
const K = 1 / FAR_RATIO - 1;
const HORIZON = (FAR_Y - NEAR_Y * FAR_RATIO) / (1 - FAR_RATIO);
const PX_PER_M = NEAR_HALF_W / HALF; // at the near goal line

/** depth factor (1 at near goal line, FAR_RATIO at far goal line) */
const r = (v: number) => 1 / (1 + (K * v) / L);
/** pixels per metre at depth v */
export const scaleAt = (v: number) => PX_PER_M * r(v);
/** project pitch coords (u across, centre = 0, metres; v from near goal line) lifted by h metres */
export function proj(u: number, v: number, h = 0): [number, number] {
  const rv = r(v);
  return [CX + u * PX_PER_M * rv, HORIZON + (NEAR_Y - HORIZON) * rv - h * PX_PER_M * rv];
}

const f = (n: number) => Math.round(n * 10) / 10;
const pts = (list: [number, number][]) => list.map(([x, y]) => `${f(x)},${f(y)}`).join(' ');
const quad = (u0: number, v0: number, u1: number, v1: number) => pts([proj(u0, v0), proj(u1, v0), proj(u1, v1), proj(u0, v1)]);
/** sampled arc in pitch space (angle 0 = +v direction, clockwise towards +u) */
function arc(cu: number, cv: number, R: number, a0: number, a1: number, n = 48): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    out.push(proj(cu + R * Math.sin(a), cv + R * Math.cos(a)));
  }
  return out;
}

/* ---------- seeded random ---------- */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- static geometry, computed once ---------- */
interface Dot {
  x: number;
  y: number;
  r: number;
  c: string;
  o: number;
}

const GEO = (() => {
  const rand = rng(20260);
  // grass (run-off included)
  const grass = quad(-40, -14, 40, L + 4.5);
  // mowing stripes along the length
  const N = 18;
  const stripes: string[] = [];
  for (let i = 0; i < N; i += 2) stripes.push(quad(-40, (L / N) * i, 40, (L / N) * (i + 1)));
  // run-off beyond the goal lines keeps the stripe rhythm
  stripes.push(quad(-40, -14, 40, -(L / N)));
  stripes.push(quad(-40, L + L / N, 40, L + 4.5));

  /* ---- markings ---- */
  const lines: { d: string; w: number }[] = [];
  const W = (v: number) => Math.max(1.6, 3.6 * r(v));
  const seg = (a: [number, number][], v: number, closed = false) =>
    lines.push({ d: 'M' + a.map(([x, y]) => `${f(x)} ${f(y)}`).join(' L') + (closed ? ' Z' : ''), w: W(v) });
  const rect = (u0: number, v0: number, u1: number, v1: number) =>
    seg([proj(u0, v0), proj(u1, v0), proj(u1, v1), proj(u0, v1)], (v0 + v1) / 2, true);
  rect(-HALF, 0, HALF, L);
  seg([proj(-HALF, L / 2), proj(HALF, L / 2)], L / 2);
  seg(arc(0, L / 2, 9.15, 0, 360, 96), L / 2, true);
  for (const end of [0, 1]) {
    const g = end ? L : 0;
    const s = end ? -1 : 1; // direction into the pitch
    rect(-20.16, g, 20.16, g + s * 16.5);
    rect(-9.16, g, 9.16, g + s * 5.5);
    // penalty arc (part outside the box)
    const a = (Math.acos(5.5 / 9.15) * 180) / Math.PI;
    seg(end ? arc(0, L - 11, 9.15, 180 - a, 180 + a) : arc(0, 11, 9.15, -a, a), g + s * 18);
    // corner arcs
    seg(end ? arc(-HALF, L, 1.2, 90, 180, 10) : arc(-HALF, 0, 1.2, 0, 90, 10), g);
    seg(end ? arc(HALF, L, 1.2, 180, 270, 10) : arc(HALF, 0, 1.2, 270, 360, 10), g);
  }
  const spots = [
    [0, L / 2, 0.32],
    [0, 11, 0.26],
    [0, L - 11, 0.26],
  ].map(([u, v, rad]) => {
    const [x, y] = proj(u, v);
    return { x, y, rx: rad * scaleAt(v), ry: rad * scaleAt(v) * 0.55 };
  });

  /* ---- goals ---- */
  const goal = (far: boolean) => {
    const g = far ? L : 0;
    const back = far ? L + 2.2 : -2.2;
    const H = 2.44;
    const P = 3.66;
    const frame = [proj(-P, g), proj(-P, g, H), proj(P, g, H), proj(P, g)];
    const backFrame = [proj(-P, back), proj(-P, back, H * 0.82), proj(P, back, H * 0.82), proj(P, back)];
    const net: string[] = [];
    for (let i = 1; i < 12; i++) {
      const u = -P + (2 * P * i) / 12;
      net.push(`M${pts([proj(u, g, H), proj(u, back, H * 0.82), proj(u, back)]).replace(/ /g, ' L')}`);
    }
    for (let j = 1; j < 5; j++) {
      const h = (H * 0.82 * j) / 5;
      net.push(`M${pts([proj(-P, g, h * (H / (H * 0.82)) * 0.999), proj(-P, back, h), proj(P, back, h), proj(P, g, h * (H / (H * 0.82)) * 0.999)]).replace(/ /g, ' L')}`);
    }
    return {
      posts: `M${pts(frame).replace(/ /g, ' L')}`,
      back: `M${pts([proj(-P, g, H), proj(-P, back, H * 0.82), proj(-P, back), proj(-P, g)]).replace(/ /g, ' L')} M${pts([proj(P, g, H), proj(P, back, H * 0.82), proj(P, back), proj(P, g)]).replace(/ /g, ' L')} M${pts(backFrame).replace(/ /g, ' L')}`,
      netFill: pts([proj(-P, g, H), proj(-P, back, H * 0.82), proj(P, back, H * 0.82), proj(P, g, H), proj(P, g), proj(P, back), proj(-P, back), proj(-P, g)]),
      net: net.join(' '),
      w: Math.max(2.4, 0.12 * scaleAt(g)),
    };
  };

  /* ---- stands ---- */
  const tiers: { d: string; shade: number }[] = [];
  const dots: Dot[] = [];
  const crowd = (x: number, y: number, depthScale: number) => {
    const roll = rand();
    const c = roll < 0.06 ? '#fff7e0' : roll < 0.2 ? '#d3223f' : roll < 0.42 ? '#f1d27a' : '#e9cfa6';
    dots.push({ x, y, r: (1.2 + rand() * 3.2) * depthScale, c, o: roll < 0.06 ? 0.75 : 0.12 + rand() * 0.35 });
  };
  // far stand: 22 raked rows behind the far goal
  const rowV = (i: number) => L + 9 + i * 2.6;
  const rowH = (i: number) => 0.6 + i * 1.25;
  for (let i = 0; i < 22; i++) {
    const v0 = rowV(i);
    const v1 = rowV(i + 1);
    const a = proj(-140, v0, rowH(i));
    const b = proj(140, v0, rowH(i));
    const c = proj(140, v1, rowH(i + 1));
    const d = proj(-140, v1, rowH(i + 1));
    tiers.push({ d: pts([a, b, c, d]), shade: i % 2 });
    const n = 46;
    for (let k = 0; k < n; k++) {
      const t = rand();
      const x = a[0] + (b[0] - a[0]) * t;
      const y = a[1] + (d[1] - a[1]) * (0.25 + rand() * 0.6);
      if (x > -10 && x < 1090) crowd(x, y, 0.9 + i * 0.02);
    }
  }
  // side stands along both touchlines
  const sideU = (i: number) => HALF + 7.5 + i * 2.6;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 16; i++) {
      const row: [number, number][] = [];
      const row2: [number, number][] = [];
      for (let v = -40; v <= L + 9; v += 6) row.push(proj(side * sideU(i), v, rowH(i)));
      for (let v = L + 9; v >= -40; v -= 6) row2.push(proj(side * sideU(i + 1), v, rowH(i + 1)));
      tiers.push({ d: pts([...row, ...row2]), shade: i % 2 });
      for (let k = 0; k < 34; k++) {
        const v = L + 9 - Math.pow(rand(), 0.7) * 120;
        const [x0, y0] = proj(side * sideU(i), v, rowH(i));
        const [x1, y1] = proj(side * sideU(i + 1), v, rowH(i + 1));
        const t = 0.2 + rand() * 0.6;
        const x = x0 + (x1 - x0) * t;
        const y = y0 + (y1 - y0) * t;
        if (x > -10 && x < 1090 && y > 0 && y < 1300) crowd(x, y, Math.min(1.6, scaleAt(v) / 9));
      }
    }
  }

  // LED board behind the far goal
  // (text runs sit either side of the far goal so the goal frame never covers them)
  const board = {
    a: proj(-30, L + 5.2, 2.2),
    b: proj(30, L + 5.2, 0),
    lx: proj(-17.4, L + 5.2)[0],
    rx: proj(17.4, L + 5.2)[0],
  };
  // side boards along the touchlines (gold glow strips)
  const sideBoards = [-1, 1].map((s) =>
    pts([proj(s * (HALF + 5.2), -14, 0), proj(s * (HALF + 5.2), L + 5.2, 0), proj(s * (HALF + 5.2), L + 5.2, 0.9), proj(s * (HALF + 5.2), -14, 0.9)]),
  );

  return { grass, stripes, lines, spots, goals: [goal(true), goal(false)], tiers, dots, board, sideBoards };
})();

/** Full-bleed stadium + pitch. */
export function StadiumPitch() {
  const uid = React.useId().replace(/:/g, '');
  const id = (k: string) => `tp${k}${uid}`;
  const url = (k: string) => `url(#${id(k)})`;
  const g = GEO;
  const [bx0, by0] = g.board.a;
  const [bx1, by1] = g.board.b;
  const farL = proj(-HALF, L);
  const farR = proj(HALF, L);
  return (
    <svg className="toty-stage" viewBox="0 0 1080 1920" width="1080" height="1920" aria-hidden>
      <defs>
        <linearGradient id={id('sky')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#030205" />
          <stop offset=".18" stopColor="#0a0710" />
          <stop offset=".32" stopColor="#120c12" />
          <stop offset="1" stopColor="#07060a" />
        </linearGradient>
        <linearGradient id={id('grass')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#245a30" />
          <stop offset=".5" stopColor="#173f20" />
          <stop offset="1" stopColor="#0b2212" />
        </linearGradient>
        <linearGradient id={id('stripe')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#33753f" />
          <stop offset=".5" stopColor="#23592d" />
          <stop offset="1" stopColor="#123018" />
        </linearGradient>
        <radialGradient id={id('pool')} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#fff6da" stopOpacity=".28" />
          <stop offset=".55" stopColor="#fff0c8" stopOpacity=".08" />
          <stop offset="1" stopColor="#fff0c8" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('flood')} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#fffdf2" stopOpacity="1" />
          <stop offset=".08" stopColor="#fff4cf" stopOpacity=".85" />
          <stop offset=".28" stopColor="#f6dc8a" stopOpacity=".28" />
          <stop offset="1" stopColor="#f6dc8a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id('streak')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff4cf" stopOpacity="0" />
          <stop offset=".5" stopColor="#fffbe8" stopOpacity=".9" />
          <stop offset="1" stopColor="#fff4cf" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id('beamL')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff6da" stopOpacity=".22" />
          <stop offset="1" stopColor="#fff6da" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id('beamR')} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff6da" stopOpacity=".22" />
          <stop offset="1" stopColor="#fff6da" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id('bottom')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#07050a" stopOpacity="0" />
          <stop offset=".45" stopColor="#120509" stopOpacity=".72" />
          <stop offset="1" stopColor="#07050a" stopOpacity=".98" />
        </linearGradient>
        <radialGradient id={id('carpet')} cx="50%" cy="100%" r="70%">
          <stop offset="0" stopColor="#d3223f" stopOpacity=".42" />
          <stop offset=".5" stopColor="#6d0b1d" stopOpacity=".22" />
          <stop offset="1" stopColor="#6d0b1d" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('vig')} cx="50%" cy="58%" r="75%">
          <stop offset=".55" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".7" />
        </radialGradient>
        <linearGradient id={id('board')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2c0710" />
          <stop offset=".5" stopColor="#5a0f20" />
          <stop offset="1" stopColor="#2c0710" />
        </linearGradient>
        <linearGradient id={id('gold')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#a77d24" />
          <stop offset=".5" stopColor="#fff1b8" />
          <stop offset="1" stopColor="#a77d24" />
        </linearGradient>
        <linearGradient id={id('haze')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f3e7cc" stopOpacity="0" />
          <stop offset=".5" stopColor="#f3e7cc" stopOpacity=".13" />
          <stop offset="1" stopColor="#f3e7cc" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id('side')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#050806" stopOpacity=".75" />
          <stop offset=".22" stopColor="#050806" stopOpacity="0" />
          <stop offset=".78" stopColor="#050806" stopOpacity="0" />
          <stop offset="1" stopColor="#050806" stopOpacity=".75" />
        </linearGradient>
        <filter id={id('blur')} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="1.4" />
        </filter>
        <filter id={id('soft')} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="22" />
        </filter>
        <filter id={id('noise')} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency=".9 .35" numOctaves="2" seed="7" />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0.1  0 0 0 0 0  0 0 0 .55 -.12" />
        </filter>
        <clipPath id={id('clip')}>
          <polygon points={g.grass} />
        </clipPath>
      </defs>

      {/* night sky + stands */}
      <rect width="1080" height="1920" fill={url('sky')} />
      <g>
        {g.tiers.map((t, i) => (
          <polygon key={i} points={t.d} fill={t.shade ? '#0f0a10' : '#140d14'} stroke="#1c131a" strokeWidth="1" />
        ))}
      </g>
      <g filter={url('blur')}>
        {g.dots.map((p, i) => (
          <circle key={i} cx={f(p.x)} cy={f(p.y)} r={f(p.r)} fill={p.c} opacity={f(p.o * 100) / 100} />
        ))}
      </g>
      {/* darkness over the upper stands so the brand header stays clean */}
      <rect width="1080" height="420" fill="#050307" opacity=".55" />
      <rect y="0" width="1080" height="260" fill="#050307" opacity=".55" />

      {/* boards */}
      {g.sideBoards.map((p, i) => (
        <polygon key={i} points={p} fill={url('board')} opacity=".9" />
      ))}
      <rect x={f(bx0)} y={f(by0)} width={f(bx1 - bx0)} height={f(by1 - by0)} fill={url('board')} />
      <rect x={f(bx0)} y={f(by0)} width={f(bx1 - bx0)} height="1.4" fill={url('gold')} opacity=".9" />
      {[
        [g.board.lx, "BALLON D'OR 2026"],
        [g.board.rx, 'THE GOLDEN NIGHT'],
      ].map(([x, label]) => (
        <text
          key={label as string}
          x={f(x as number)}
          y={f(by0 + (by1 - by0) * 0.71)}
          textAnchor="middle"
          fontFamily="Cinzel, serif"
          fontWeight="700"
          fontSize={f((by1 - by0) * 0.6)}
          letterSpacing="2.4"
          fill="#f6dc8a"
          opacity=".92"
        >
          {label}
        </text>
      ))}

      {/* grass */}
      <polygon points={g.grass} fill={url('grass')} />
      <g clipPath={url('clip')}>
        {g.stripes.map((p, i) => (
          <polygon key={i} points={p} fill={url('stripe')} opacity=".55" />
        ))}
        <rect width="1080" height="1920" filter={url('noise')} opacity=".6" />
        <rect width="1080" height="1920" fill={url('side')} />
        <ellipse cx="540" cy="760" rx="520" ry="200" fill={url('pool')} />
        <ellipse cx="540" cy="1120" rx="620" ry="330" fill={url('pool')} opacity=".7" />
        <ellipse cx="300" cy="1460" rx="420" ry="260" fill={url('pool')} opacity=".45" />
        <ellipse cx="800" cy="1440" rx="420" ry="260" fill={url('pool')} opacity=".45" />
      </g>

      {/* markings */}
      <g fill="none" stroke="#f4f1e6" strokeLinejoin="round" strokeLinecap="round" opacity=".86">
        {g.lines.map((l, i) => (
          <path key={i} d={l.d} strokeWidth={f(l.w)} />
        ))}
      </g>
      {g.spots.map((s, i) => (
        <ellipse key={i} cx={f(s.x)} cy={f(s.y)} rx={f(s.rx)} ry={f(s.ry)} fill="#f4f1e6" opacity=".85" />
      ))}

      {/* goals */}
      {g.goals.map((gl, i) => (
        <g key={i}>
          <polygon points={gl.netFill} fill="#f4f1e6" opacity=".07" />
          <path d={gl.net} fill="none" stroke="#f4f1e6" strokeWidth={i ? 1.2 : 0.8} opacity=".35" />
          <path d={gl.back} fill="none" stroke="#e9e4d4" strokeWidth={f(gl.w * 0.55)} opacity=".6" />
          <path d={gl.posts} fill="none" stroke="#fffdf4" strokeWidth={f(gl.w)} strokeLinejoin="round" />
        </g>
      ))}

      {/* floodlight haze + beams */}
      <polygon points={`70,206 ${f(farL[0] + 40)},${f(farL[1] - 10)} 560,1500 0,1250`} fill={url('beamL')} filter={url('soft')} opacity=".7" />
      <polygon points={`1010,206 ${f(farR[0] - 40)},${f(farR[1] - 10)} 520,1500 1080,1250`} fill={url('beamR')} filter={url('soft')} opacity=".7" />
      <rect x="0" y="470" width="1080" height="260" fill={url('haze')} />

      {/* crimson red-carpet glow + bottom fade under the footer */}
      <rect x="0" y="1180" width="1080" height="740" fill={url('carpet')} />
      <rect x="0" y="1560" width="1080" height="360" fill={url('bottom')} />
      <rect width="1080" height="1920" fill={url('vig')} />

      {/* floodlight banks */}
      {[
        [70, 206, -1],
        [1010, 206, 1],
      ].map(([x, y, s]) => (
        <g key={x}>
          <circle cx={x} cy={y} r="240" fill={url('flood')} opacity=".42" />
          <circle cx={x} cy={y} r="64" fill={url('flood')} />
          <rect x={x - 330} y={y - 2.5} width="660" height="5" fill={url('streak')} opacity=".55" />
          <rect x={x - 2} y={y - 120} width="4" height="240" fill={url('streak')} opacity=".25" transform={`rotate(90 ${x} ${y}) rotate(${s * 30} ${x} ${y})`} />
          <g transform={`translate(${x - 30 * s - 22} ${y - 26})`}>
            {[0, 1, 2].map((rI) =>
              [0, 1, 2, 3].map((cI) => <rect key={`${rI}${cI}`} x={cI * 13} y={rI * 17} width="10" height="13" rx="2" fill="#fffbea" opacity=".95" />),
            )}
          </g>
        </g>
      ))}
    </svg>
  );
}

/* ============================================================================
 * LANDSCAPE (1920×1080): a flat, floodlit pitch on the right (goal on the
 * left, attack to the right) and a dark stand behind the title panel.
 * ========================================================================== */

/** Pitch rectangle on the landscape canvas (11.4 px per metre): x 595–1792,
 *  y 162–937, i.e. inset inside the safe zone (x ≤ 1820) and clear of the
 *  header rule; vertically centred on the canvas. */
export const FLAT = { x0: 595, y0: 162, pxm: 11.4, len: 105, wid: 68 } as const;
const fx = (m: number) => FLAT.x0 + m * FLAT.pxm;
const fy = (m: number) => FLAT.y0 + m * FLAT.pxm;

const FLAT_GEO = (() => {
  const rand = rng(20261);
  const { len, wid, pxm } = FLAT;
  const cy = wid / 2;
  const lines: string[] = [];
  const rect = (m0: number, n0: number, m1: number, n1: number) => lines.push(`M${f(fx(m0))} ${f(fy(n0))} H${f(fx(m1))} V${f(fy(n1))} H${f(fx(m0))} Z`);
  rect(0, 0, len, wid);
  lines.push(`M${f(fx(len / 2))} ${f(fy(0))} V${f(fy(wid))}`);
  const circle = (m: number, n: number, rad: number) => `M${f(fx(m) - rad * pxm)} ${f(fy(n))} a${f(rad * pxm)} ${f(rad * pxm)} 0 1 0 ${f(2 * rad * pxm)} 0 a${f(rad * pxm)} ${f(rad * pxm)} 0 1 0 ${f(-2 * rad * pxm)} 0`;
  lines.push(circle(len / 2, cy, 9.15));
  const a = Math.acos(5.5 / 9.15); // penalty arc outside the box
  for (const end of [0, 1]) {
    const g = end ? len : 0;
    const s = end ? -1 : 1;
    rect(g, cy - 20.16, g + s * 16.5, cy + 20.16);
    rect(g, cy - 9.16, g + s * 5.5, cy + 9.16);
    const ps = g + s * 11;
    const R = 9.15 * pxm;
    const y0 = fy(cy) - R * Math.sin(a);
    const y1 = fy(cy) + R * Math.sin(a);
    const xA = fx(ps) + s * R * Math.cos(a);
    lines.push(`M${f(xA)} ${f(y0)} A${f(R)} ${f(R)} 0 0 ${end ? 0 : 1} ${f(xA)} ${f(y1)}`);
    // corner arcs
    for (const n of [0, wid]) {
      const sy = n ? -1 : 1;
      lines.push(`M${f(fx(g))} ${f(fy(n + sy * 1.2))} A${f(1.2 * pxm)} ${f(1.2 * pxm)} 0 0 ${(s === 1) === (sy === 1) ? 0 : 1} ${f(fx(g + s * 1.2))} ${f(fy(n))}`);
    }
  }
  const spots = [
    [len / 2, cy, 0.32],
    [11, cy, 0.26],
    [len - 11, cy, 0.26],
  ].map(([m, n, rad]) => ({ x: fx(m), y: fy(n), r: Math.max(3, rad * pxm) }));
  const goals = [0, 1].map((end) => {
    const g = fx(end ? len : 0);
    const d = (end ? 1 : -1) * 2.2 * pxm;
    return { x: Math.min(g, g + d), y: fy(cy - 3.66), w: Math.abs(d), h: 7.32 * pxm, line: g };
  });
  // mowing stripes across the length
  const N = 18;
  const stripes: { x: number; w: number }[] = [];
  for (let i = 0; i < N; i += 2) stripes.push({ x: fx((len / N) * i), w: (len / N) * pxm });
  // crowd bokeh in the stands above / below the pitch and behind the panel
  const dots: Dot[] = [];
  for (let i = 0; i < 520; i++) {
    const zone = rand();
    let x: number;
    let y: number;
    if (zone < 0.42) {
      x = rand() * 1920;
      y = rand() * 120;
    } else if (zone < 0.7) {
      x = rand() * 1920;
      y = 980 + rand() * 100;
    } else {
      x = rand() * 560;
      y = 120 + rand() * 860;
    }
    const roll = rand();
    const c = roll < 0.06 ? '#fff7e0' : roll < 0.2 ? '#d3223f' : roll < 0.42 ? '#f1d27a' : '#e9cfa6';
    dots.push({ x, y, r: 1.2 + rand() * 3.4, c, o: roll < 0.06 ? 0.6 : 0.08 + rand() * 0.26 });
  }
  return { lines, spots, goals, stripes, dots };
})();

/** Full-bleed landscape stadium: flat pitch on the right, dark stand on the left. */
export function FlatPitch() {
  const uid = React.useId().replace(/:/g, '');
  const id = (k: string) => `fp${k}${uid}`;
  const url = (k: string) => `url(#${id(k)})`;
  const g = FLAT_GEO;
  const P = { x: fx(0), y: fy(0), w: FLAT.len * FLAT.pxm, h: FLAT.wid * FLAT.pxm };
  return (
    <svg className="toty-stage toty-stage--land" viewBox="0 0 1920 1080" width="1920" height="1080" aria-hidden>
      <defs>
        <linearGradient id={id('sky')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#09060b" />
          <stop offset=".35" stopColor="#120b11" />
          <stop offset="1" stopColor="#07060a" />
        </linearGradient>
        <linearGradient id={id('grass')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#123519" />
          <stop offset=".5" stopColor="#1d4c27" />
          <stop offset="1" stopColor="#123519" />
        </linearGradient>
        <radialGradient id={id('pool')} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#fff6da" stopOpacity=".26" />
          <stop offset=".55" stopColor="#fff0c8" stopOpacity=".07" />
          <stop offset="1" stopColor="#fff0c8" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('flood')} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#fffdf2" stopOpacity="1" />
          <stop offset=".08" stopColor="#fff4cf" stopOpacity=".85" />
          <stop offset=".28" stopColor="#f6dc8a" stopOpacity=".28" />
          <stop offset="1" stopColor="#f6dc8a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('carpet')} cx="0%" cy="100%" r="80%">
          <stop offset="0" stopColor="#d3223f" stopOpacity=".4" />
          <stop offset=".5" stopColor="#6d0b1d" stopOpacity=".18" />
          <stop offset="1" stopColor="#6d0b1d" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('halo')} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#f6dc8a" stopOpacity=".16" />
          <stop offset="1" stopColor="#f6dc8a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('vig')} cx="62%" cy="52%" r="72%">
          <stop offset=".6" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".7" />
        </radialGradient>
        <linearGradient id={id('edge')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#050307" stopOpacity=".85" />
          <stop offset=".14" stopColor="#050307" stopOpacity="0" />
          <stop offset=".86" stopColor="#050307" stopOpacity="0" />
          <stop offset="1" stopColor="#050307" stopOpacity=".85" />
        </linearGradient>
        <filter id={id('blur')} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="1.6" />
        </filter>
        <filter id={id('noise')} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency=".35 .9" numOctaves="2" seed="7" />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0.1  0 0 0 0 0  0 0 0 .5 -.12" />
        </filter>
        <clipPath id={id('clip')}>
          <rect x={P.x - 150} y={P.y - 24} width={P.w + 250} height={P.h + 48} />
        </clipPath>
        <linearGradient id={id('fadeG')} gradientUnits="userSpaceOnUse" x1={P.x - 150} y1="0" x2={P.x - 6} y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#fff" stopOpacity="1" />
        </linearGradient>
        <mask id={id('fade')} maskUnits="userSpaceOnUse" x="0" y="0" width="1920" height="1080">
          <rect width="1920" height="1080" fill={url('fadeG')} />
        </mask>
      </defs>

      <rect width="1920" height="1080" fill={url('sky')} />
      <g filter={url('blur')}>
        {g.dots.map((p, i) => (
          <circle key={i} cx={f(p.x)} cy={f(p.y)} r={f(p.r)} fill={p.c} opacity={f(p.o * 100) / 100} />
        ))}
      </g>
      <rect width="1920" height="1080" fill={url('carpet')} />
      <ellipse cx="320" cy="470" rx="420" ry="360" fill={url('halo')} />

      {/* run-off + pitch */}
      <g mask={url('fade')}>
      <g clipPath={url('clip')}>
        <rect x={P.x - 150} y={P.y - 24} width={P.w + 250} height={P.h + 48} fill={url('grass')} opacity=".9" />
        {g.stripes.map((s, i) => (
          <rect key={i} x={f(s.x)} y={P.y - 24} width={f(s.w)} height={P.h + 48} fill="#2f6e3a" opacity=".34" />
        ))}
        <rect x={P.x - 150} y={P.y - 24} width={P.w + 250} height={P.h + 48} filter={url('noise')} opacity=".55" />
        <ellipse cx={P.x + P.w * 0.22} cy={P.y + P.h / 2} rx="420" ry="330" fill={url('pool')} />
        <ellipse cx={P.x + P.w * 0.56} cy={P.y + P.h / 2} rx="520" ry="380" fill={url('pool')} opacity=".8" />
        <ellipse cx={P.x + P.w * 0.86} cy={P.y + P.h / 2} rx="420" ry="330" fill={url('pool')} />
      </g>
      </g>

      {/* markings */}
      <g fill="none" stroke="#f4f1e6" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" opacity=".8">
        {g.lines.map((dd, i) => (
          <path key={i} d={dd} />
        ))}
      </g>
      {g.spots.map((s, i) => (
        <circle key={i} cx={f(s.x)} cy={f(s.y)} r={f(s.r)} fill="#f4f1e6" opacity=".85" />
      ))}
      {g.goals.map((gl, i) => (
        <g key={i}>
          <rect x={f(gl.x)} y={f(gl.y)} width={f(gl.w)} height={f(gl.h)} fill="#f4f1e6" opacity=".08" />
          <path
            d={`M${f(gl.x)} ${f(gl.y)} h${f(gl.w)} v${f(gl.h)} h${f(-gl.w)} Z`}
            fill="none"
            stroke="#f4f1e6"
            strokeWidth="1"
            strokeDasharray="3 4"
            opacity=".45"
          />
          <path d={`M${f(gl.line)} ${f(gl.y)} V${f(gl.y + gl.h)}`} stroke="#fffdf4" strokeWidth="5" />
        </g>
      ))}

      <rect width="1920" height="1080" fill={url('edge')} />
      <rect width="1920" height="1080" fill={url('vig')} />

      {/* floodlight banks */}
      {[
        [760, 14],
        [1700, 14],
      ].map(([x, y]) => (
        <g key={x}>
          <circle cx={x} cy={y} r="210" fill={url('flood')} opacity=".22" />
          <circle cx={x} cy={y} r="40" fill={url('flood')} opacity=".7" />
        </g>
      ))}
    </svg>
  );
}
