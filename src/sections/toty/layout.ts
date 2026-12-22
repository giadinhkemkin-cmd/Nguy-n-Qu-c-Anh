import type { TotySlot } from '../../types';
import type { Orientation } from '../../stories/types';
import { TOTY_FORMATION_DEFAULT } from '../../data/defaults';
import { totyPositions, type TotyPosition } from './formation';

/* ============================================================================
 * TEAM OF THE YEAR — where every marker stands, per formation + orientation.
 * A marker is anchored at the bottom-centre of its name plate (x, y in story
 * px) and drawn at scale s. Portrait: goal at the bottom, attack at the top
 * (perspective: further lines are slightly smaller). Landscape: a flat pitch
 * on the right, goal on the left, attack to the right; a line runs top →
 * bottom (the team's left = the top).
 * The overall scale is the largest one at which no two markers overlap,
 * using each marker's estimated plate height (long names / labels wrap).
 * ========================================================================== */

export interface Spot {
  x: number;
  y: number;
  s: number;
}

/** Marker footprint at scale 1 (see .toty-mk): plate width, ring part
 *  (ring + code chip + gap above the plate) and a default plate height. */
const W = 296;
const RING_W = 176;
const RING_H = 168;
export const PLATE_H_DEFAULT = 168;

/** Hand-tuned portrait spots of the classic 2-1-3 (kept exactly). */
const CLASSIC_PORTRAIT: Record<TotySlot, Spot> = {
  cf: { x: 540, y: 884, s: 0.9 },
  lw: { x: 234, y: 994, s: 0.93 },
  rw: { x: 846, y: 994, s: 0.93 },
  cm: { x: 540, y: 1208, s: 0.97 },
  defL: { x: 262, y: 1378, s: 1 },
  defR: { x: 818, y: 1378, s: 1 },
  gk: { x: 540, y: 1648, s: 1.03 },
};

type Box = [number, number, number, number]; // x0, y0, x1, y1
const boxes = ({ x, y, s }: Spot, ph: number): Box[] => [
  [x - (RING_W / 2) * s, y - (ph + RING_H) * s, x + (RING_W / 2) * s, y - ph * s],
  [x - (W / 2) * s, y - ph * s, x + (W / 2) * s, y],
];
const GAP = 8; // breathing room between two markers
const hit = (a: Box, b: Box) => a[0] < b[2] + GAP && b[0] < a[2] + GAP && a[1] < b[3] + GAP && b[1] < a[3] + GAP;
function clear(spots: Spot[], ph: number[]): boolean {
  if (spots.some((s) => !Number.isFinite(s.y))) return false;
  const all = spots.map((s, i) => boxes(s, ph[i]));
  for (let i = 0; i < all.length; i++)
    for (let j = i + 1; j < all.length; j++) for (const a of all[i]) for (const b of all[j]) if (hit(a, b)) return false;
  return true;
}

/** centred offsets −1…1 for k players */
const spread = (i: number, k: number) => (k === 1 ? 0 : (i - (k - 1) / 2) / ((k - 1) / 2));

function portrait(pos: TotyPosition[], g: number, ph: number[]): Spot[] {
  const n = pos[0].lines;
  const depth = (line: number) => 1.03 - (0.13 * line) / n;
  const yGk = 1648;
  const top = 580; // marker tops stay below the title block
  const m = pos.map((p, i) => {
    const s = g * depth(p.line);
    const t = spread(p.index, p.count);
    let half: number;
    if (p.count === 2) half = 278;
    else if (p.count === 3) half = 306;
    else half = Math.max(0, (900 - W * s) / 2);
    // the attack line arcs: wide forwards drop deeper than the centre forward
    const arc = p.line === n && p.count >= 3 ? 110 * g * Math.abs(t) : 0;
    return { line: p.line, x: 540 + t * half, s, arc, h: (ph[i] + RING_H) * s };
  });
  // Rows from the keeper up: each row sits as low as it can without any of its
  // markers covering a marker of a lower row that it overlaps horizontally.
  const base: number[] = [yGk];
  for (let r = 1; r <= n; r++) {
    let y = base[r - 1] - 130 * g;
    for (const a of m.filter((q) => q.line === r))
      for (const b of m.filter((q) => q.line < r))
        if (Math.abs(a.x - b.x) < (W / 2) * (a.s + b.s) + 8) y = Math.min(y, base[b.line] + b.arc - a.h - 10 - a.arc);
    base.push(y);
  }
  // Stretch the rows over the whole pitch (stretching only adds room).
  const topMost = Math.min(...m.map((q) => base[q.line] + q.arc - q.h));
  const k = (yGk - top - (base[n] - topMost)) / Math.max(1, yGk - base[n]);
  const out = m.map((q) => ({ x: q.x, y: yGk - (yGk - base[q.line]) * k + q.arc, s: q.s }));
  return k >= 1 ? out : out.map((o) => ({ ...o, y: NaN }));
}

function landscape(pos: TotyPosition[], g: number, ph: number[]): Spot[] {
  const n = pos[0].lines;
  const xGk = 720;
  const xLast = 1822 - (W / 2) * g;
  const yMin = 156; // marker tops below the header
  const yMax = 948; // plate bottoms above the footer
  const out: Spot[] = pos.map(() => ({ x: 0, y: NaN, s: g }));
  for (let line = 0; line <= n; line++) {
    const idx = pos.map((p, i) => (p.line === line ? i : -1)).filter((i) => i >= 0);
    const hs = idx.map((i) => (ph[i] + RING_H) * g);
    const sum = hs.reduce((a, b) => a + b, 0);
    const free = yMax - yMin - sum;
    if (free < 0) return out;
    const k = idx.length;
    // even gaps between the markers of the line (half a gap above and below), capped
    const gap = k === 1 ? 0 : Math.min(free / k, k === 2 ? 190 : 150);
    let y = (yMin + yMax) / 2 - (sum + (k - 1) * gap) / 2;
    idx.forEach((i, j) => {
      const p = pos[i];
      y += hs[j];
      const x = line === 0 ? xGk : xGk + (line * (xLast - xGk)) / n;
      // the attack line arcs: wide forwards stay a little deeper than the centre forward
      const arc = line === n && k >= 3 ? 64 * g * Math.abs(spread(p.index, k)) : 0;
      out[i] = { x: x - arc, y, s: g };
      y += gap;
    });
  }
  return out;
}

/** Marker spots for a formation, keyed by slot. `plateH` = estimated plate
 *  height per slot at scale 1 (defaults to a one-line name + nickname). */
export function markerSpots(formation: string | undefined, orientation: Orientation, plateH: Partial<Record<TotySlot, number>> = {}): Record<TotySlot, Spot> {
  const pos = totyPositions(formation);
  const f = pos
    .slice(1)
    .reduce<number[]>((a, p) => ((a[p.line - 1] = p.count), a), [])
    .join('-');
  const ph = pos.map((p) => plateH[p.slot] ?? PLATE_H_DEFAULT);
  // the classic line-up keeps its hand-tuned spots unless long names / labels would collide there
  if (orientation === 'portrait' && f === TOTY_FORMATION_DEFAULT && clear(pos.map((p) => CLASSIC_PORTRAIT[p.slot]), ph)) return CLASSIC_PORTRAIT;
  const build = orientation === 'portrait' ? portrait : landscape;
  const min = 0.5;
  let best = build(pos, min, ph);
  for (let g = orientation === 'portrait' ? 1 : 0.86; g >= min; g -= 0.02) {
    const spots = build(pos, g, ph);
    if (clear(spots, ph)) {
      best = spots;
      break;
    }
  }
  return Object.fromEntries(pos.map((p, i) => [p.slot, best[i]])) as Record<TotySlot, Spot>;
}
