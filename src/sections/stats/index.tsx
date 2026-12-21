import type { Content } from '../../types';
import type { StoryDef } from '../../stories/types';
import { LedgerStory, OverviewStory } from './Overview';
import { PlayerStatsStory } from './PlayerStats';
import { tablePages } from './compute';
import './stats.css';

/* PAGE 4 — PLAYER STATISTICS · Four Seasons of Romance.
 * Every figure comes from content.stats (entered by the admin). Missing values
 * render as "—"; nothing is ever generated. Helpers live in ./compute.ts.
 * Every stat (custom ones included) is compared across players as career
 * totals on the league table (overview + ledger pages); each player's own
 * page shows their season-by-season figures. */
export function statsStories(content: Content): StoryDef[] {
  const ledgers = tablePages(content.statDefs).slice(1);
  const suffix = (i: number) => (i ? `-${i + 1}` : '');
  return [
    { id: 'stats-overview', section: 'stats', title: 'Four Seasons of Romance', render: (ctx) => <OverviewStory ctx={ctx} /> },
    ...ledgers.map(
      (_, i): StoryDef => ({ id: `stats-ledger${suffix(i)}`, section: 'stats', title: `The Ledger${i ? ` · Part ${i + 2}` : ''}`, render: (ctx) => <LedgerStory ctx={ctx} page={i + 1} /> }),
    ),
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
