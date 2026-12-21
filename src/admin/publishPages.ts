import { EMPTY_LETTER, getResult, isMessagePublic, parseResultStoryId, publicResult, withResult } from '../lib/content';
import type { Award, Content, Message } from '../types';
import { setPagesHidden } from './edit';

/* Publish single pages.
 *
 * The store's publish() copies the whole draft. Publishing or hiding one page
 * must not also publish unfinished stats, bios or messages, so this changes
 * only the chosen pages on the copy that is already published on this device:
 *   - every page: its visible / hidden state;
 *   - a message page (message-<playerId>): also that player's letter;
 *   - an award page (award-<awardId>-<seasonId> for a main award's season,
 *     award-<awardId> for a special award): also that result set (only if
 *     revealed) and the award's texts, exactly as toPublished() would.
 * Other pages (home, about, nominee, stats, TOTY) show data shared with other
 * pages, so for them only the visibility changes.
 *
 * The result is handed to the store's publishContent(), which saves it and
 * updates the public view in place. */

const MESSAGE = 'message-';
const AWARD = 'award-';

export const pageHiddenIn = (c: Content, id: string) => !!c.pages[id]?.hidden;

/** Key-order independent JSON, so normalised and edited objects compare equal. */
const stable = (v: unknown): string =>
  JSON.stringify(v, (_k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a.localeCompare(b))) : x));

/** The letter as the public would get it from this draft. */
const publicLetter = (draft: Content, pid: string): Message =>
  isMessagePublic(draft, pid) ? { ...EMPTY_LETTER, ...draft.messages[pid] } : { ...EMPTY_LETTER };

/** The award's own texts, which every page of the award shows. */
const awardTexts = (a: Award) => ({ name: a.name, subtitle: a.subtitle, description: a.description });

export interface PageChange {
  /** Visible/hidden differs between the draft and the published copy */
  visibility: boolean;
  /** The page's own content (letter / award) differs */
  content: boolean;
}

export function pageChange(draft: Content, published: Content, id: string): PageChange {
  const visibility = pageHiddenIn(draft, id) !== pageHiddenIn(published, id);
  let content = false;
  if (id.startsWith(MESSAGE)) {
    const pid = id.slice(MESSAGE.length);
    content = stable(publicLetter(draft, pid)) !== stable({ ...EMPTY_LETTER, ...published.messages[pid] });
  } else if (id.startsWith(AWARD)) {
    const hit = parseResultStoryId(draft, id);
    const pa = hit && published.awards.find((a) => a.id === hit.award.id);
    content =
      !!hit &&
      (!pa ||
        stable(publicResult(draft, hit.award, hit.key)) !== stable(getResult(pa, hit.key)) ||
        stable(awardTexts(hit.award)) !== stable(awardTexts(pa)));
  }
  return { visibility, content };
}

/** Story ids with anything to publish on their own. */
export const pendingPages = (draft: Content, published: Content, ids: string[]) =>
  ids.filter((id) => {
    const c = pageChange(draft, published, id);
    return c.visibility || c.content;
  });

/** The published copy with only these pages brought up to date with the draft. */
export function publishedWithPages(draft: Content, published: Content, ids: string[]): Content {
  const hide = ids.filter((id) => pageHiddenIn(draft, id));
  const show = ids.filter((id) => !pageHiddenIn(draft, id));
  const next: Content = {
    ...published,
    pages: setPagesHidden(setPagesHidden(published.pages, hide, true), show, false),
    messages: { ...published.messages },
    awards: [...published.awards],
  };
  for (const id of ids) {
    if (id.startsWith(MESSAGE)) {
      const pid = id.slice(MESSAGE.length);
      next.messages[pid] = publicLetter(draft, pid);
    } else if (id.startsWith(AWARD)) {
      const hit = parseResultStoryId(draft, id);
      if (hit)
        next.awards = next.awards.map((a) =>
          a.id === hit.award.id ? withResult({ ...a, ...awardTexts(hit.award) }, hit.key, publicResult(draft, hit.award, hit.key)) : a,
        );
    }
  }
  return next;
}

/** Publish only these pages through the store (no reload). Returns a status line. */
export async function publishPagesOnly(
  draft: Content,
  published: Content,
  ids: string[],
  publishContent: (c: Content) => Promise<Content>,
): Promise<string | null> {
  if (!ids.length) return null;
  await publishContent(publishedWithPages(draft, published, ids));
  const n = ids.length;
  return `Published ${n} page${n > 1 ? 's' : ''} on this device. Your other draft edits stay unpublished.`;
}
