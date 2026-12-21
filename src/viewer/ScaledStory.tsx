import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { StoryCtx, StoryDef } from '../stories/types';
import { STORY_H, STORY_W } from '../lib/export';

/* Renders a 1080×1920 story scaled to fit its parent box (contain), or to a
 * fixed width. The story itself is always laid out at real size. */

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
  /** Fixed-size wrappers can pass a ref to the outer box */
  style?: React.CSSProperties;
}

function ScaledStoryImpl({ story, ctx, fit = 'contain', className, lazy, style }: Props) {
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
  }, [fit]);

  useEffect(() => {
    if (!lazy || !outer.current) return;
    const io = new IntersectionObserver((entries) => setVisible(entries[entries.length - 1].isIntersecting), {
      rootMargin: '1200px 400px',
    });
    io.observe(outer.current);
    return () => io.disconnect();
  }, [lazy]);

  const scale = box ? box.w / STORY_W : 0;
  return (
    <div
      ref={outer}
      className={`scaled-story ${className ?? ''}`}
      style={{ width: box?.w ?? 0, height: box?.h ?? 0, ...style }}
    >
      {box && visible && (
        <div className="scaled-story__inner" style={{ width: STORY_W, height: STORY_H, transform: `scale(${scale})` }}>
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
    p.className === n.className &&
    sameShallow(p.style, n.style) &&
    sameShallow(p.ctx, n.ctx),
);
