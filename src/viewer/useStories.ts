import { useCallback, useMemo } from 'react';
import { useStore } from '../store/store';
import { visibleStories } from '../stories/registry';
import { SECTIONS, type StoryCtx, type StoryDef } from '../stories/types';
import { slugify } from '../lib/content';
import type { ExportItem } from './Exporter';
import type { Content } from '../types';

export type Audience = 'public' | 'admin';

/** Content + ordered stories for an audience, with per-story context helpers.
 *  The admin audience (preview) includes hidden pages, flagged; pass
 *  includeHidden=false to leave them out (ceremony mode on the big screen). */
export function useStories(audience: Audience, opts?: { includeHidden?: boolean }) {
  const { draft, published } = useStore();
  const content: Content = audience === 'admin' ? draft : published;
  const includeHidden = audience === 'admin' && (opts?.includeHidden ?? true);
  const stories = useMemo(() => visibleStories(content, includeHidden), [content, includeHidden]);

  const position = useMemo(() => {
    const m = new Map<string, { index: number; total: number; global: number }>();
    for (const sec of SECTIONS) {
      const inSec = stories.filter((s) => s.section === sec.id);
      inSec.forEach((s, i) => m.set(s.id, { index: i + 1, total: inSec.length, global: stories.indexOf(s) }));
    }
    return m;
  }, [stories]);

  const ctxFor = useCallback(
    (story: StoryDef, extra?: Partial<StoryCtx>): StoryCtx => {
      const p = position.get(story.id) ?? { index: 1, total: 1 };
      return { content, still: false, audience, index: p.index, total: p.total, ...extra };
    },
    [content, audience, position],
  );

  const exportItem = useCallback(
    (story: StoryDef): ExportItem => {
      const p = position.get(story.id);
      const num = String((p?.global ?? 0) + 1).padStart(2, '0');
      const { still: _s, ...ctx } = ctxFor(story);
      return { story, ctx, name: `ballon-dlove-2026-${num}-${slugify(story.title)}` };
    },
    [ctxFor, position],
  );

  return { content, stories, ctxFor, exportItem, position };
}
