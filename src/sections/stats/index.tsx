import type { Content } from '../../types';
import type { StoryDef } from '../../stories/types';
import { OverviewStory } from './Overview';
import { SeasonsStory } from './Seasons';
import { PlayerStatsStory } from './PlayerStats';
import './stats.css';

/* PAGE 4 — PLAYER STATISTICS · Four Seasons of Romance.
 * Every figure comes from content.stats (entered by the admin). Missing values
 * render as "—"; nothing is ever generated. Helpers live in ./compute.ts. */
export function statsStories(content: Content): StoryDef[] {
  return [
    { id: 'stats-overview', section: 'stats', title: 'Four Seasons of Romance', render: (ctx) => <OverviewStory ctx={ctx} /> },
    { id: 'stats-seasons', section: 'stats', title: 'Season by Season', render: (ctx) => <SeasonsStory ctx={ctx} /> },
    ...content.players.map(
      (p): StoryDef => ({
        id: `stats-${p.id}`,
        section: 'stats',
        title: `${p.name} · Career Stats`,
        render: (ctx) => {
          // look the player up in the rendered content (it may be newer than `content`)
          const player = ctx.content.players.find((x) => x.id === p.id) ?? p;
          return <PlayerStatsStory ctx={ctx} player={player} />;
        },
      }),
    ),
  ];
}
