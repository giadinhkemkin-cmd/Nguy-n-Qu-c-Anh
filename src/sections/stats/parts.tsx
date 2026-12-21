import type { CSSProperties, ReactNode } from 'react';
import type { Player } from '../../types';
import { PlayerPhoto, d } from '../../components/story';

/** Pick a font size from length tiers: [[maxLen, size], ...] (ascending maxLen). */
export function tier(len: number, tiers: [number, number][], fallback: number): number {
  for (const [max, size] of tiers) if (len <= max) return size;
  return fallback;
}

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
      <PlayerPhoto player={player} initialsSize={Math.round(size * 0.42)} />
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

/** Small five-point star (gold). */
export function Star({ size = 18, className }: { size?: number; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" width={size} height={size} aria-hidden>
      <path d="M12 1.8l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9l7.1-.6z" fill="#f6dc8a" />
    </svg>
  );
}

/** Split "Sep 2022 – Aug 2023" into its two ends (falls back to the whole range). */
export function splitRange(range: string): [string, string] {
  const parts = range.split(/\s*[–—-]\s*/).filter(Boolean);
  if (parts.length >= 2) return [parts[0], parts.slice(1).join(' – ')];
  return [range, ''];
}

/** A name that fits a narrow cell: the full name when short, else the first word. */
export function shortName(name: string, max = 13): string {
  const n = name.trim();
  if (n.length <= max) return n;
  const first = n.split(/\s+/)[0];
  return first || n;
}

/** Span of the season list: "Sep 2022 – Dec 2026" (from the first and last ranges). */
export function seasonSpan(ranges: string[]): string {
  if (!ranges.length) return '';
  return [splitRange(ranges[0])[0], splitRange(ranges[ranges.length - 1])[1]].filter(Boolean).join(' – ');
}

/** "2022 – 2026" from the first and last season ranges ('' when no years). */
export function seasonYears(ranges: string[]): string {
  const ys = ranges.flatMap((r) => r.match(/\d{4}/g) ?? []);
  if (!ys.length) return '';
  const a = ys[0];
  const b = ys[ys.length - 1];
  return a === b ? a : `${a} – ${b}`;
}
