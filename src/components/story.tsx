import React, { type CSSProperties, type ReactNode } from 'react';
import type { Player } from '../types';
import type { StoryCtx } from '../stories/types';
import { sectionById } from '../stories/types';
import type { SectionId } from '../types';

/* ============================================================================
 * Shared story building blocks. Every story should be wrapped in <StoryShell>
 * so the brand header, footer, gold frame, grain and safe area stay identical
 * across all seven sections.
 * ========================================================================== */

export type Background = 'carpet' | 'spotlight' | 'velvet' | 'editorial' | 'stadium' | 'none';

interface ShellProps {
  ctx: StoryCtx;
  section: SectionId;
  background?: Background;
  /** Show the spotlight cones */
  beams?: boolean;
  /** Extra absolute-positioned decoration rendered behind content */
  decor?: ReactNode;
  /** @deprecated Ignored. The footer is identical on every story: event
   *  location left, section-relative "NN / TT" right. Put per-story context
   *  ("Letter IV", "Special 04 / 17") in the in-content kicker instead. */
  footLeft?: ReactNode;
  /** @deprecated Ignored, see footLeft. */
  footRight?: ReactNode;
  /** Hide the header/footer chrome (rarely needed) */
  bare?: boolean;
  /** Put children in the 250..1670 safe area flex column (default true) */
  safe?: boolean;
  className?: string;
  children: ReactNode;
}

export function StoryShell({ ctx, section, background = 'spotlight', beams, decor, bare, safe = true, className, children }: ShellProps) {
  const sec = sectionById(section);
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    <div className={`story ${ctx.still ? 'story--still' : ''} ${className ?? ''}`} data-section={section}>
      {background !== 'none' && <div className={`bg bg--${background}`} />}
      {beams && (
        <div className="beams">
          <i />
          <i />
          <i />
        </div>
      )}
      {decor}
      {!bare && (
        <header className="s-head">
          <div className="brand">
            <BrandMark />
            <span>
              BALLON D'LOVE
              <small>2026 · AWARDS CEREMONY</small>
            </span>
          </div>
          <div className="sec">
            {sec.num} · {sec.label.toUpperCase()}
            <small>{sec.title.toUpperCase()}</small>
          </div>
        </header>
      )}
      {safe ? <div className="safe">{children}</div> : children}
      {!bare && (
        <footer className="s-foot">
          <span>{ctx.content.event.location?.trim() || 'Chicago, IL'}</span>
          <span className="rule" />
          <span className="pg">{`${pad(ctx.index)} / ${pad(ctx.total)}`}</span>
        </footer>
      )}
      <div className="frame">
        <b />
        <b />
        <b />
        <b />
      </div>
      <div className="grain" />
    </div>
  );
}

/** Golden heart-ball monogram used in the header. */
export function BrandMark({ size = 46 }: { size?: number }) {
  const id = React.useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden>
      <defs>
        <radialGradient id={`bm${id}`} cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#fff6d4" />
          <stop offset=".45" stopColor="#e2b84a" />
          <stop offset="1" stopColor="#6b4a10" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="30" fill="none" stroke={`url(#bm${id})`} strokeWidth="2.5" />
      <path d="M32 50 C17 40 13 31 13 24.5 a9.5 9.5 0 0 1 19-2.5 a9.5 9.5 0 0 1 19 2.5 c0 6.5-4 15.5-19 25.5z" fill={`url(#bm${id})`} />
      <path d="M32 22 l5 3.6 -1.9 5.9 h-6.2 l-1.9-5.9z" fill="#3a0a14" opacity=".55" />
    </svg>
  );
}

/** Renders `value` or a muted placeholder when it is empty. */
export function Ph({ value, fallback, className, style }: { value?: string | number | null; fallback: string; className?: string; style?: CSSProperties }) {
  const empty = value === undefined || value === null || String(value).trim() === '';
  return (
    <span className={`${className ?? ''} ${empty ? 'ph' : ''}`} style={style}>
      {empty ? fallback : value}
    </span>
  );
}

export const isEmpty = (v: unknown) => v === undefined || v === null || String(v).trim() === '';

/** Player photo filling its parent box (give the parent a size), with the
 *  admin-defined focal point / zoom.
 *  Empty states, the same in every section:
 *   - a known player without a photo: a centred gold monogram (initials);
 *   - no player at all (e.g. a sealed result): a silhouette.
 *  Never both: initials drawn over the silhouette's head read as a smudge. */
export function PlayerPhoto({ player, className, style, initialsSize = 160, alt }: { player?: Player; className?: string; style?: CSSProperties; initialsSize?: number; alt?: string }) {
  const initials = (player?.name ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const empty = !player?.photo;
  return (
    <div className={`photo ${empty ? (initials ? 'photo--monogram' : 'photo--unknown') : ''} ${className ?? ''}`} style={style}>
      {player?.photo ? (
        <img
          src={player.photo}
          alt={alt ?? player.name}
          crossOrigin="anonymous"
          style={{
            objectPosition: `${player.photoX}% ${player.photoY}%`,
            transform: player.photoZoom && player.photoZoom !== 1 ? `scale(${player.photoZoom})` : undefined,
            transformOrigin: `${player.photoX}% ${player.photoY}%`,
          }}
        />
      ) : initials ? (
        <span className="initials" style={{ fontSize: initialsSize || undefined }} aria-label={player?.name}>
          {initials}
        </span>
      ) : (
        <div className="sil">
          <Silhouette />
        </div>
      )}
    </div>
  );
}

export function Silhouette() {
  const id = React.useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 200 220" aria-hidden>
      <defs>
        <linearGradient id={`sg${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d9b25a" stopOpacity=".55" />
          <stop offset="1" stopColor="#d9b25a" stopOpacity=".08" />
        </linearGradient>
      </defs>
      <circle cx="100" cy="78" r="42" fill={`url(#sg${id})`} />
      <path d="M18 220 C22 160 58 132 100 132 C142 132 178 160 182 220 Z" fill={`url(#sg${id})`} />
    </svg>
  );
}

export function DiamondRule({ style, className }: { style?: CSSProperties; className?: string }) {
  return (
    <div className={`diamond-rule ${className ?? ''}`} style={style}>
      <i />
    </div>
  );
}

/** Decorative twinkling sparkles at fixed positions (deterministic → same in exports). */
export function Sparkles({ points }: { points: [number, number, number?][] }) {
  return (
    <>
      {points.map(([x, y, s = 1], i) => (
        <span
          key={i}
          className="sparkle anim-twinkle"
          style={{ left: x, top: y, width: 24 * s, height: 24 * s, ['--d' as any]: `${(i * 370) % 2400}ms` }}
        />
      ))}
    </>
  );
}

/** Animation delay helper: style={d(300)} */
export const d = (ms: number): CSSProperties => ({ ['--d' as any]: `${ms}ms` });
