import React, { type CSSProperties, type ReactNode } from 'react';
import type { Player } from '../types';
import type { StoryCtx } from '../stories/types';
import { sectionById } from '../stories/types';
import type { SectionId } from '../types';

/* ============================================================================
 * Shared story building blocks. Every story should be wrapped in <StoryShell>
 * so the brand header, footer, gold frame, grain and safe area stay identical
 * across every section.
 *
 * TWO ORIENTATIONS. Every story renders for ctx.orientation:
 *
 *  PORTRAIT  1080 × 1920 (9:16, Instagram Story)       root: .story.story--portrait
 *    header  y ≈ 92–162  (brand left, section right)
 *    SAFE    x 90–990,  y 250–1670   (.safe = left/right 90, top/bottom 250)
 *    footer  y ≈ 1774–1834
 *    Instagram's own UI covers the top ~220 px and bottom ~240 px.
 *
 *  LANDSCAPE 1920 × 1080 (16:9, slideshow / presentation) root: .story.story--landscape
 *    header  y ≈ 50–120  across the top (brand left, section right)
 *    SAFE    x 100–1820, y 150–950   (.safe = left/right 100, top/bottom 130 → 1720 × 800)
 *    footer  y ≈ 970–1030 across the bottom
 *    Lay landscape pages out horizontally (columns, side-by-side photo + text,
 *    rows of cards): never a portrait page letterboxed into the middle.
 *
 *  Branch in TSX with isLandscape(ctx) / pick(ctx, portraitValue, landscapeValue)
 *  (src/stories/types.ts), or in CSS with `.story--landscape .my-class { … }`.
 *  Title-size tokens (--t-hero, --t-title, --t-sub) are slightly smaller in
 *  landscape automatically.
 *
 *  INTERACTION. ctx.interactive is true only on screen (viewer, presentation).
 *  Give clickable story elements the class `story-interactive` (or the
 *  attribute data-interactive): the viewer then never treats their clicks,
 *  touches or Enter/Space as navigation. Exports always render
 *  interactive = false: show the final state there.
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
  /** Put children in the safe area flex column (default true): portrait
   *  x 90–990 / y 250–1670, landscape x 100–1820 / y 150–950. */
  safe?: boolean;
  className?: string;
  children: ReactNode;
}

export function StoryShell({ ctx, section, background = 'spotlight', beams, decor, bare, safe = true, className, children }: ShellProps) {
  const sec = sectionById(section);
  const pad = (n: number) => String(n).padStart(2, '0');
  const orientation = ctx.orientation === 'landscape' ? 'landscape' : 'portrait';
  return (
    <div
      className={`story story--${orientation} ${ctx.still ? 'story--still' : ''} ${ctx.interactive ? 'story--interactive' : ''} ${className ?? ''}`}
      data-section={section}
      data-orientation={orientation}
    >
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
              BALLON D'OR
              <small>2026 · AWARDS CEREMONY</small>
            </span>
          </div>
          {orientation === 'landscape' && <span className="rule" />}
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

/** Golden-ball monogram used in the header: the Ballon d'Or inside a gold ring. */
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
      <circle cx="32" cy="32" r="21.5" fill={`url(#bm${id})`} />
      <g fill="none" stroke="#3a2606" strokeOpacity=".55" strokeWidth="1.3" strokeLinejoin="round">
        <path d="M32.0 24.8 L32.0 16.5 M38.8 29.8 L46.7 27.2 M36.2 37.8 L41.1 44.5 M27.8 37.8 L22.9 44.5 M25.2 29.8 L17.3 27.2 M32.0 16.5 L23.5 12.8 M32.0 16.5 L40.5 12.8 M46.7 27.2 L47.6 17.9 M46.7 27.2 L52.9 34.2 M41.1 44.5 L50.2 42.5 M41.1 44.5 L36.4 52.5 M22.9 44.5 L27.6 52.5 M22.9 44.5 L13.8 42.5 M17.3 27.2 L11.1 34.2 M17.3 27.2 L16.4 17.9" />
      </g>
      <path d="M32.0 24.8 L38.8 29.8 L36.2 37.8 L27.8 37.8 L25.2 29.8 Z" fill="#3a2606" opacity=".6" />
      <ellipse cx="25" cy="23" rx="6" ry="3" transform="rotate(-38 25 23)" fill="#fffbe8" opacity=".55" />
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
