import type { Content } from '../types';
import type { StoryDef } from './types';
import { homeStories } from '../sections/home';
import { aboutStories } from '../sections/about';
import { nomineeStories } from '../sections/nominees';
import { statsStories } from '../sections/stats';
import { totyStories } from '../sections/toty';
import { awardStories } from '../sections/awards';
import { messageStories } from '../sections/messages';
import { closingStories } from '../sections/closing';

/** All stories in presentation order. Hidden pages are filtered by the viewer. */
export function buildStories(content: Content): StoryDef[] {
  return [
    ...homeStories(content),
    ...aboutStories(content),
    ...nomineeStories(content),
    ...statsStories(content),
    ...totyStories(content),
    ...awardStories(content),
    ...messageStories(content),
    ...closingStories(content),
  ];
}

/** Stories visible to the given audience (admin sees hidden pages too, flagged). */
export function visibleStories(content: Content, includeHidden: boolean): StoryDef[] {
  const all = buildStories(content);
  return includeHidden ? all : all.filter((s) => !content.pages[s.id]?.hidden);
}
