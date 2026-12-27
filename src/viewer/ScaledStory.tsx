import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { storySize, type StoryCtx, type StoryDef } from '../stories/types';

/* Renders a story scaled to fit its parent box (contain), or to a fixed width.
 * The story itself is always laid out at real size: 1080×1920 for
 * ctx.orientation 'portrait', 1920×1080 for 'landscape'. */

interface Props {
  story: StoryDef;
  ctx: StoryCtx;
  /** 'contain' = fit inside parent; number = render at this CSS width */
  fit?: 'contain' | number;
  className?: string;
  /** Only mount the story while it is near the viewport (feeds / thumbnails):
   *  it mounts on approach and unmounts again once it is far away, so a long
   *  feed keeps only a handful of animated stories alive. */
  lazy?: boolean;
  /** How far outside the viewport a lazy story mounts (IntersectionObserver rootMargin). */
  lazyMargin?: string;
  /** Scale with CSS zoom instead of a transform: the story is laid out and painted at its
   *  on-screen size, so the browser never rasterises a full 1080×1920 page per story
   *  (phones: iPhone Safari runs out of memory on a feed of transformed full-size pages). */
  zoom?: boolean;
  /** Fixed-size wrappers can pass a ref to the outer box */
  style?: React.CSSProperties;
}

function ScaledStoryImpl({ story, ctx, fit = 'contain', className, lazy, lazyMargin = '1200px 400px', zoom, style }: Props) {
  const { w: STORY_W, h: STORY_H } = storySize(ctx.orientation);
  const outer = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(typeof fit === 'number' ? { w: fit, h: (fit * STORY_H) / STORY_W } : null);
  const [visible, setVisible] = useState(!lazy);

  useLayoutEffect(() => {
    if (typeof fit === 'number') {
      setBox({ w: fit, h: (fit * STORY_H) / STORY_W });
      return;
    }
    const el = outer.current?.parentElement;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      const pw = r.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const phh = r.height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const s = Math.max(0.05, Math.min(pw / STORY_W, phh / STORY_H));
      setBox({ w: STORY_W * s, h: STORY_H * s });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fit, STORY_W, STORY_H]);

  useEffect(() => {
    if (!lazy || !outer.current) return;
    const io = new IntersectionObserver((entries) => setVisible(entries[entries.length - 1].isIntersecting), {
      rootMargin: lazyMargin,
    });
    io.observe(outer.current);
    return () => io.disconnect();
  }, [lazy, lazyMargin]);

  const scale = box ? box.w / STORY_W : 0;
  return (
    <div
      ref={outer}
      className={`scaled-story scaled-story--${ctx.orientation === 'landscape' ? 'landscape' : 'portrait'} ${className ?? ''}`}
      style={{ width: box?.w ?? 0, height: box?.h ?? 0, ...style }}
    >
      {box && visible && (
        <div className="scaled-story__inner" style={zoom ? { width: STORY_W, height: STORY_H, zoom: scale } : { width: STORY_W, height: STORY_H, transform: `scale(${scale})` }}>
          {story.render(ctx)}
        </div>
      )}
    </div>
  );
}

const sameShallow = (a: object | undefined, b: object | undefined) => {
  if (a === b) return true;
  if (!a || !b) return false;
  const ka = Object.keys(a);
  return ka.length === Object.keys(b).length && ka.every((k) => (a as any)[k] === (b as any)[k]);
};

/* Callers build a fresh ctx object on every render; re-render the (heavy)
 * story only when something it reads actually changed. */
export const ScaledStory = React.memo(
  ScaledStoryImpl,
  (p, n) =>
    p.story === n.story &&
    p.fit === n.fit &&
    p.lazy === n.lazy &&
    p.lazyMargin === n.lazyMargin &&
    p.zoom === n.zoom &&
    p.className === n.className &&
    sameShallow(p.style, n.style) &&
    sameShallow(p.ctx, n.ctx),
);
