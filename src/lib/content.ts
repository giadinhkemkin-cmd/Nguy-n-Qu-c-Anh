import type { Award, Content, Placement, Player } from '../types';
import { defaultContent } from '../data/defaults';

/* Content helpers: normalising stored/imported data, publishing, lookups. */

const isObj = (v: unknown): v is Record<string, any> => !!v && typeof v === 'object' && !Array.isArray(v);

/** Merge a possibly partial / older content object onto the defaults so every
 *  field the UI expects exists. Unknown extra fields are dropped. */
export function normalizeContent(input: unknown): Content {
  const d = defaultContent();
  if (!isObj(input)) return d;
  const c = input as Partial<Content>;

  const players: Player[] = Array.isArray(c.players) && c.players.length
    ? d.players.map((dp, i) => ({ ...dp, ...(c.players!.find((p) => p?.id === dp.id) ?? c.players![i] ?? {}), id: dp.id }))
    : d.players;
  players.forEach((p) => {
    p.achievements = Array.isArray(p.achievements) ? p.achievements.map(String) : [];
    p.nominations = Array.isArray(p.nominations) ? p.nominations.map(String) : [];
    p.photoX = Number.isFinite(p.photoX) ? p.photoX : 50;
    p.photoY = Number.isFinite(p.photoY) ? p.photoY : 30;
    p.photoZoom = Number.isFinite(p.photoZoom) && p.photoZoom > 0 ? p.photoZoom : 1;
  });

  const placement = (p: unknown): Placement => (isObj(p) ? { playerId: p.playerId ?? null, note: String(p.note ?? '') } : { playerId: null, note: '' });
  const storedAwards = Array.isArray(c.awards) ? c.awards : [];
  const awards: Award[] = d.awards.map((da) => {
    const s = storedAwards.find((a) => a?.id === da.id);
    if (!s) return da;
    return { ...da, ...s, id: da.id, group: da.group, trophy: da.trophy, first: placement(s.first), second: placement(s.second), third: placement(s.third), revealed: !!s.revealed };
  });

  const statDefs = Array.isArray(c.statDefs) && c.statDefs.length ? c.statDefs : d.statDefs;

  return {
    version: 1,
    event: { ...d.event, ...(isObj(c.event) ? c.event : {}) },
    about: {
      ...d.about,
      ...(isObj(c.about) ? c.about : {}),
      glossary: isObj(c.about) && Array.isArray(c.about.glossary) ? c.about.glossary : d.about.glossary,
    },
    players,
    seasons: d.seasons.map((s) => ({ ...s, ...(Array.isArray(c.seasons) ? c.seasons.find((x) => x?.id === s.id) ?? {} : {}), id: s.id })),
    statDefs,
    stats: isObj(c.stats) ? (c.stats as Content['stats']) : {},
    awards,
    toty: { ...d.toty, ...(isObj(c.toty) ? c.toty : {}) },
    totyTitle: typeof c.totyTitle === 'string' ? c.totyTitle : d.totyTitle,
    messages: Object.fromEntries(
      players.map((p) => [p.id, { ...d.messages[p.id] ?? { headline: '', body: '', signature: '' }, ...(isObj(c.messages) && isObj(c.messages[p.id]) ? c.messages[p.id] : {}) }]),
    ),
    pages: isObj(c.pages) ? (c.pages as Content['pages']) : {},
    updatedAt: typeof c.updatedAt === 'string' ? c.updatedAt : d.updatedAt,
    publishedAt: typeof c.publishedAt === 'string' ? c.publishedAt : '',
  };
}

/** The public copy: award results that have not been revealed are removed so
 *  they cannot leak through the published data file. */
export function toPublished(draft: Content): Content {
  const copy: Content = structuredClone(draft);
  copy.awards = copy.awards.map((a) =>
    a.revealed ? a : { ...a, first: { playerId: null, note: '' }, second: { playerId: null, note: '' }, third: { playerId: null, note: '' } },
  );
  copy.publishedAt = new Date().toISOString();
  return copy;
}

export const playerById = (c: Content, id: string | null | undefined): Player | undefined =>
  id ? c.players.find((p) => p.id === id) : undefined;

export const awardById = (c: Content, id: string): Award | undefined => c.awards.find((a) => a.id === id);

export const isPageHidden = (c: Content, storyId: string) => !!c.pages[storyId]?.hidden;

/** "nghia-pham" style slug for filenames */
export const slugify = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'page';

/** Award has at least one placement entered */
export const awardHasResults = (a: Award) => !!(a.first.playerId || a.second.playerId || a.third.playerId);
