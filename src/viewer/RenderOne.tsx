import { useMemo } from 'react';
import { useStore } from '../store/store';
import { buildStories, visibleStories } from '../stories/registry';
import { SECTIONS, storySize, type Orientation } from '../stories/types';
import { fixtureContent } from '../data/fixture';
import { toPublished } from '../lib/content';

/* Test route: renders exactly one story at its real size (no scaling) so it can
 * be screenshotted: 1080×1920 portrait or 1920×1080 landscape.
 * source: 'public' (published), 'admin' (draft), 'fixture' (dev-only filled
 * test data), 'fixture-public' (fixture as the public sees it).
 * interactive = render as on screen (ctx.interactive), e.g. a sealed reveal. */
export function RenderOne({
  storyId,
  source,
  still,
  step,
  orientation = 'portrait',
  interactive = false,
}: {
  storyId?: string;
  source: string;
  still: boolean;
  step?: number;
  orientation?: Orientation;
  interactive?: boolean;
}) {
  const { ready, draft, published } = useStore();
  const content = useMemo(() => {
    if (source.startsWith('fixture') && import.meta.env.DEV) {
      const f = fixtureContent();
      return source === 'fixture-public' ? toPublished(f) : f;
    }
    return source === 'admin' ? draft : published;
  }, [source, draft, published]);
  // What the public sees must respect hidden pages (this route also exists in
  // production builds): a hidden id renders nothing instead of the page.
  const publicSource = source === 'public' || source === 'fixture-public';
  const stories = useMemo(() => (publicSource ? visibleStories(content, false) : buildStories(content)), [content, publicSource]);
  const { w, h } = storySize(orientation);
  if (!ready) return null;
  const story = storyId ? stories.find((s) => s.id === storyId) : stories[0];
  if (!story) return <div id="render-root" data-ready="1" data-missing="1" data-orientation={orientation} style={{ width: w, height: h, background: '#07050a' }} />;
  const inSec = stories.filter((s) => s.section === story.section);
  const audience = source === 'admin' || source === 'fixture' ? 'admin' : 'public';
  return (
    <div id="render-root" style={{ width: w, height: h, overflow: 'hidden' }} data-ready="1" data-sections={SECTIONS.length} data-orientation={orientation}>
      {story.render({ content, still, audience, orientation, interactive, index: inSec.indexOf(story) + 1, total: inSec.length, revealStep: step })}
    </div>
  );
}
