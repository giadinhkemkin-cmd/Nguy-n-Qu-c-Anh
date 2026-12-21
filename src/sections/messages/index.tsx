import type { Content } from '../../types';
import type { StoryDef } from '../../stories/types';
import { StoryShell } from '../../components/story';

// TODO(section agent): replace this stub with the real section.
export function messageStories(content: Content): StoryDef[] {
  const ids: { id: string; title: string }[] = [{ id: 'messages-intro', title: 'Messages to the Fans' }, ...content.players.map((p) => ({ id: `message-${p.id}`, title: `Message from ${p.name}` }))];
  return ids.map(({ id, title }) => ({
    id,
    section: 'messages',
    title,
    render: (ctx) => (
      <StoryShell ctx={ctx} section="messages" background="carpet" beams>
        <div className="display gold-text" style={{ fontSize: 110, marginTop: 200 }}>{title}</div>
      </StoryShell>
    ),
  }));
}
