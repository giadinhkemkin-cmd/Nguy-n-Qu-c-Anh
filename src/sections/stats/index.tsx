import type { Content } from '../../types';
import type { StoryDef } from '../../stories/types';
import { StoryShell } from '../../components/story';

// TODO(section agent): replace this stub with the real section.
export function statsStories(content: Content): StoryDef[] {
  const ids: { id: string; title: string }[] = [{ id: 'stats-overview', title: 'Four Seasons of Romance' }, { id: 'stats-seasons', title: 'Season by Season' }, ...content.players.map((p) => ({ id: `stats-${p.id}`, title: `${p.name} Career` }))];
  return ids.map(({ id, title }) => ({
    id,
    section: 'stats',
    title,
    render: (ctx) => (
      <StoryShell ctx={ctx} section="stats" background="carpet" beams>
        <div className="display gold-text" style={{ fontSize: 110, marginTop: 200 }}>{title}</div>
      </StoryShell>
    ),
  }));
}
