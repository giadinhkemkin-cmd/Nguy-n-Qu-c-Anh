import type { CSSProperties, ReactNode } from 'react';
import type { Player } from '../../types';
import { PlayerPhoto, d } from '../../components/story';

/** Section title block shared by the stats stories. */
export function StTitle({ kicker, title, italic, delay = 0 }: { kicker: ReactNode; title: ReactNode; italic: ReactNode; delay?: number }) {
  return (
    <div className="st-title">
      <div className="st-title__kicker anim-fade" style={d(delay)}>
        <i />
        <span>{kicker}</span>
        <i />
      </div>
      <h1 className="st-title__main display gold-text anim-in" style={d(delay + 120)}>
        {title}
      </h1>
      <div className="st-title__italic display-i anim-in" style={d(delay + 240)}>
        {italic}
      </div>
    </div>
  );
}

/** Round avatar (photo, or a gold monogram on wine when there is no photo). */
export function Avatar({ player, size, className, style }: { player?: Player; size: number; className?: string; style?: CSSProperties }) {
  return (
    <div className={`st-avatar ${className ?? ''}`} style={{ width: size, height: size, ...style }}>
      <PlayerPhoto player={player} initialsSize={Math.max(20, Math.round(size * 0.42))} />
    </div>
  );
}

/** "Awaiting official data" seal shown in empty states. */
export function AwaitSeal({ title = 'Awaiting official data', sub, className, style }: { title?: string; sub?: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div className={`st-await ${className ?? ''}`} style={style}>
      <span className="st-await__dia" />
      <div>
        <div className="st-await__t">{title}</div>
        {sub && <div className="st-await__s">{sub}</div>}
      </div>
      <span className="st-await__dia" />
    </div>
  );
}

/** Split "Sep 2022 – Aug 2023" into its two ends (falls back to the whole range). */
export function splitRange(range: string): [string, string] {
  const parts = range.split(/\s*[–—-]\s*/).filter(Boolean);
  if (parts.length >= 2) return [parts[0], parts.slice(1).join(' – ')];
  return [range, ''];
}

/* Oswald 500 advance widths (em, measured in Chromium) — used to size table
 * columns so every value and header fits at one font size, with no shrinking
 * of individual cells. Unknown characters count as a wide-ish 0.56em. */
const OSWALD: Record<string, number> = {
  '0': 0.534, '1': 0.382, '2': 0.497, '3': 0.496, '4': 0.504, '5': 0.493, '6': 0.521, '7': 0.413, '8': 0.51, '9': 0.521,
  A: 0.522, B: 0.557, C: 0.54, D: 0.557, E: 0.428, F: 0.413, G: 0.559, H: 0.586, I: 0.275, J: 0.326, K: 0.532, L: 0.421, M: 0.683,
  N: 0.545, O: 0.563, P: 0.527, Q: 0.564, R: 0.561, S: 0.483, T: 0.43, U: 0.566, V: 0.516, W: 0.712, X: 0.499, Y: 0.487, Z: 0.425,
  ' ': 0.243, '.': 0.217, ',': 0.213, '-': 0.314, '·': 0.202, '/': 0.396, '&': 0.587, '—': 0.8,
};

/** Estimated width (px) of `text` set in Oswald (uppercase-transformed) at `fs` px with `ls` em letter-spacing. */
export function oswaldW(text: string, fs: number, ls = 0, bold = false): number {
  const em = [...text.toUpperCase()].reduce((a, ch) => a + (OSWALD[ch] ?? 0.56) + ls, 0);
  return em * fs * (bold ? 1.04 : 1);
}

/** Lines `text` needs when wrapped at spaces into `w` px (Oswald at `fs`, letter-spacing `ls` em). */
export function oswaldLines(text: string, fs: number, w: number, ls = 0): number {
  let lines = 1;
  let cur = 0;
  const sp = oswaldW(' ', fs, ls);
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const ww = oswaldW(word, fs, ls);
    if (ww > w) {
      // a single over-long word breaks anywhere
      const extra = Math.ceil(ww / w) - 1;
      lines += (cur ? 1 : 0) + extra;
      cur = ww - extra * w;
      continue;
    }
    if (cur && cur + sp + ww > w) {
      lines++;
      cur = ww;
    } else cur = cur ? cur + sp + ww : ww;
  }
  return lines;
}
