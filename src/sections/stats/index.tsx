import type { Content } from '../../types';
import type { StoryDef } from '../../stories/types';
import { OverviewStory } from './Overview';
import './stats.css';

/* PAGE 4 — STATISTICS · Four Seasons of Futbol.
 * One page: the league table of career values (content.stats, entered by the
 * admin). Values are numbers or words, exactly as entered; missing values
 * render as "—"; nothing is ever generated. Each player's own figures are on
 * their player card in PAGE 3 (Nominees). */
export function statsStories(_content: Content): StoryDef[] {
  return [{ id: 'stats-overview', section: 'stats', title: 'Four Seasons of Futbol', render: (ctx) => <OverviewStory ctx={ctx} /> }];
}
