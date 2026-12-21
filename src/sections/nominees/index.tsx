import type { Content } from '../../types';
import type { StoryDef } from '../../stories/types';
import { StoryShell } from '../../components/story';

// TODO(section agent): replace this stub with the real section.
export function nomineeStories(content: Content): StoryDef[] {
  const ids: { id: string; title: string }[] = [{ id: 'nominees-lineup', title: 'Meet the Players' }, ...content.players.map((p) => ({ id: `nominee-${p.id}`, title: p.name }))];
  return ids.map(({ id, title }) => ({
    id,
    section: 'nominees',
    title,
    render: (ctx) => (
      <StoryShell ctx={ctx} section="nominees" background="carpet" beams>
        <div className="display gold-text" style={{ fontSize: 110, marginTop: 200 }}>{title}</div>
      </StoryShell>
    ),
  }));
}
