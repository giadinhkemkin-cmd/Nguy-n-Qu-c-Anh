import type { Content } from '../../types';
import type { StoryDef } from '../../stories/types';
import { StoryShell } from '../../components/story';

// TODO(section agent): replace this stub with the real section.
export function totyStories(content: Content): StoryDef[] {
  const ids: { id: string; title: string }[] = [{ id: 'toty', title: 'Team of the Year' }];
  return ids.map(({ id, title }) => ({
    id,
    section: 'toty',
    title,
    render: (ctx) => (
      <StoryShell ctx={ctx} section="toty" background="carpet" beams>
        <div className="display gold-text" style={{ fontSize: 110, marginTop: 200 }}>{title}</div>
      </StoryShell>
    ),
  }));
}
