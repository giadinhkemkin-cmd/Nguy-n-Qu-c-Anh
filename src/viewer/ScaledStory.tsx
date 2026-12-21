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
  /** Only mount the story when near the viewport (feeds / thumbnails) */
  lazy?: boolean;
  /** Fixed-size wrappers can pass a ref to the outer box */
  style?: React.CSSProperties;
}

export function ScaledStory({ story, ctx, fit = 'contain', className, lazy, style }: Props) {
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
    if (!lazy || visible || !outer.current) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: '600px 0px' },
    );
    io.observe(outer.current);
    return () => io.disconnect();
  }, [lazy, visible]);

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
