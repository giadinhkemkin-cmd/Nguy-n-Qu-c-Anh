import type { Content } from '../../types';
import type { StoryDef } from '../../stories/types';
import { StoryShell } from '../../components/story';

// TODO(section agent): replace this stub with the real section.
export function awardStories(content: Content): StoryDef[] {
  const ids: { id: string; title: string }[] = [{ id: 'awards-overview', title: 'The Golden Night' }, ...content.awards.map((a) => ({ id: `award-${a.id}`, title: a.name }))];
  return ids.map(({ id, title }) => ({
    id,
    section: 'awards',
    title,
    render: (ctx) => (
      <StoryShell ctx={ctx} section="awards" background="carpet" beams>
        <div className="display gold-text" style={{ fontSize: 110, marginTop: 200 }}>{title}</div>
      </StoryShell>
    ),
  }));
}
