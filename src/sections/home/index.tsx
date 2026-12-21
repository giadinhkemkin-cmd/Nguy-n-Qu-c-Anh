import type { Content } from '../../types';
import type { StoryDef } from '../../stories/types';
import { StoryShell } from '../../components/story';

// TODO(section agent): replace this stub with the real section.
export function homeStories(content: Content): StoryDef[] {
  const ids: { id: string; title: string }[] = [{ id: 'home', title: 'Welcome' }];
  return ids.map(({ id, title }) => ({
    id,
    section: 'home',
    title,
    render: (ctx) => (
      <StoryShell ctx={ctx} section="home" background="carpet" beams>
        <div className="display gold-text" style={{ fontSize: 110, marginTop: 200 }}>{title}</div>
      </StoryShell>
    ),
  }));
}
