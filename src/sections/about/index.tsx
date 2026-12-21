import type { Content } from '../../types';
import type { StoryDef } from '../../stories/types';
import { StoryShell } from '../../components/story';

// TODO(section agent): replace this stub with the real section.
export function aboutStories(content: Content): StoryDef[] {
  const ids: { id: string; title: string }[] = [{ id: 'about-intro', title: 'What Is Ballon d\'Love' }, { id: 'about-glossary', title: 'The Language of the Game' }, { id: 'about-awards', title: 'Award Categories' }];
  return ids.map(({ id, title }) => ({
    id,
    section: 'about',
    title,
    render: (ctx) => (
      <StoryShell ctx={ctx} section="about" background="carpet" beams>
        <div className="display gold-text" style={{ fontSize: 110, marginTop: 200 }}>{title}</div>
      </StoryShell>
    ),
  }));
}
