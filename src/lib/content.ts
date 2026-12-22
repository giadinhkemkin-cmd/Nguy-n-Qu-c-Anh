import type { Award, AwardResult, Content, Placement, Player, ResultKey, SeasonId } from '../types';
import { SEASON_IDS, defaultContent, emptyResult } from '../data/defaults';
import { LEGACY_ABOUT, LEGACY_AWARDS, LEGACY_CLOSING_MESSAGE, LEGACY_EVENT, LEGACY_STATS, LEGACY_TITLE } from '../data/legacyDefaults';
import { fingerprint } from './fingerprint';

/* Content helpers: normalising stored/imported data, publishing, lookups. */

const isObj = (v: unknown): v is Record<string, any> => !!v && typeof v === 'object' && !Array.isArray(v);

/* ---- One-time migrations (applied when stored content is older) -----------
 * Content saved earlier still holds the defaults of its time. Replace a field
 * only where it is still the untouched old default, never over the
 * organiser's own edits.
 *  v1 → v2: the night was renamed from "Ballon d'Love" to "Ballon d'Or" and set
 *           for 26 Dec 2026, 12:00 Chicago time.
 *  v2 → v3: the default copy was rewritten in plain football language (award
 *           subtitles / descriptions, stat labels, welcome, About, closing). The
 *           old strings live in src/data/legacyDefaults.ts. The About fields
 *           that are no longer shown or editable (mission, meaning, glossary)
 *           are reset to the new defaults outright. */
function migrateEventV1(e: Content['event'], d: Content['event'], v1: boolean): Content['event'] {
  if (!v1) return e;
  const out = { ...e };
  if (typeof out.title === 'string' && fingerprint(out.title) === LEGACY_TITLE) out.title = d.title;
  if (!out.date && !out.time) Object.assign(out, { date: d.date, time: d.time, timezone: d.timezone });
  return out;
}

/** The new default when `stored` is still one of the old defaults, else `stored`. */
const upgrade = <T,>(stored: T, legacy: readonly string[] | undefined, next: string): T | string =>
  typeof stored === 'string' && !!legacy?.includes(fingerprint(stored)) ? next : stored;

function migrateStatDefsV2(defs: unknown[], d: Content['statDefs']): Content['statDefs'] {
  return defs.map((s) => {
    if (!isObj(s) || s.custom) return s;
    const old = LEGACY_STATS[s.id];
    const def = d.find((x) => x.id === s.id);
    if (!old || !def) return s;
    return { ...s, label: upgrade(s.label, old.label, def.label), short: upgrade(s.short, old.short, def.short) };
  }) as Content['statDefs'];
}

/** The built-in stat once stored under an older id is now 'loanSpells'.
 *  Rename it (definition + every stored value); idempotent, any version. */
// old id kept out of the bundle's plain text (reversed): 'spihsnoitautis'
const RENAMED_STATS: Record<string, string> = { ['spihsnoitautis'.split('').reverse().join('')]: 'loanSpells' };
function renameStatIds(defs: Content['statDefs'], stats: Content['stats']): [Content['statDefs'], Content['stats']] {
  const has = (id: string) => defs.some((x) => isObj(x) && x.id === id);
  const renames = Object.entries(RENAMED_STATS).filter(([from, to]) => has(from) && !has(to));
  if (!renames.length) return [defs, stats];
  const map = Object.fromEntries(renames);
  const nextDefs = defs.map((x) => (isObj(x) && !x.custom && map[x.id] ? { ...x, id: map[x.id] } : x));
  const nextStats: Content['stats'] = {};
  for (const [pid, seasons] of Object.entries(stats)) {
    if (!isObj(seasons)) { nextStats[pid] = seasons; continue; }
    nextStats[pid] = Object.fromEntries(
      Object.entries(seasons).map(([sid, vals]) => [sid, isObj(vals) ? Object.fromEntries(Object.entries(vals).map(([k, v]) => [map[k] ?? k, v])) : vals]),
    );
  }
  return [nextDefs, nextStats];
}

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

  const version = typeof c.version === 'number' ? c.version : 1;
  const v1 = version < 2;
  const pre3 = version < 3;

  const placement = (p: unknown): Placement => (isObj(p) ? { playerId: p.playerId ?? null, note: String(p.note ?? '') } : { playerId: null, note: '' });
  const storedAwards = Array.isArray(c.awards) ? c.awards : [];
  const awards: Award[] = d.awards.map((da) => {
    const s = storedAwards.find((a) => a?.id === da.id);
    if (!s) return da;
    const seasons = Object.fromEntries(
      SEASON_IDS.map((sid) => {
        const r = isObj(s.seasons) ? (s.seasons as Record<string, unknown>)[sid] : undefined;
        return [sid, isObj(r) ? { first: placement(r.first), second: placement(r.second), third: placement(r.third), revealed: !!r.revealed } : emptyResult()];
      }),
    ) as Award['seasons'];
    const old = pre3 ? LEGACY_AWARDS[da.id] : undefined;
    // A missing / null field falls back to the default before upgrading, so a
    // partial old award object never blanks the default copy.
    const copy = old
      ? { subtitle: upgrade(s.subtitle ?? da.subtitle, old.subtitle, da.subtitle), description: upgrade(s.description ?? da.description, old.description, da.description) }
      : {};
    return { ...da, ...s, ...copy, id: da.id, group: da.group, trophy: da.trophy, first: placement(s.first), second: placement(s.second), third: placement(s.third), revealed: !!s.revealed, seasons };
  });

  const storedDefs = Array.isArray(c.statDefs) && c.statDefs.length ? c.statDefs : d.statDefs;
  const [renamedDefs, stats] = renameStatIds(storedDefs as Content['statDefs'], isObj(c.stats) ? (c.stats as Content['stats']) : {});
  const statDefs = pre3 ? migrateStatDefsV2(renamedDefs, d.statDefs) : renamedDefs;

  const event = migrateEventV1({ ...d.event, ...(isObj(c.event) ? c.event : {}) }, d.event, v1);
  const about = { ...d.about, ...(isObj(c.about) ? c.about : {}) };
  const closing = { ...d.closing, ...(isObj(c.closing) ? c.closing : {}) };
  let glossary = isObj(c.about) && Array.isArray(c.about.glossary) ? c.about.glossary : d.about.glossary;
  if (pre3) {
    event.welcome = upgrade(event.welcome, LEGACY_EVENT.welcome, d.event.welcome);
    for (const k of ['concept', 'history'] as const) about[k] = upgrade(about[k], LEGACY_ABOUT[k], d.about[k]);
    closing.message = upgrade(closing.message, LEGACY_CLOSING_MESSAGE, d.closing.message);
    // mission / meaning / glossary are no longer shown or editable anywhere, so
    // an old value (even an edited one) could never be removed by the organiser
    // yet would still ship in content.json: reset them to today's defaults.
    about.mission = d.about.mission;
    about.meaning = d.about.meaning;
    glossary = d.about.glossary;
  }

  return {
    version: 3,
    event,
    about: { ...about, glossary },
    players,
    seasons: d.seasons.map((s) => ({ ...s, ...(Array.isArray(c.seasons) ? c.seasons.find((x) => x?.id === s.id) ?? {} : {}), id: s.id })),
    statDefs,
    stats,
    awards,
    toty: { ...d.toty, ...(isObj(c.toty) ? c.toty : {}) },
    totyTitle: typeof c.totyTitle === 'string' ? c.totyTitle : d.totyTitle,
    messages: Object.fromEntries(
      players.map((p) => [p.id, { ...d.messages[p.id] ?? { headline: '', body: '', signature: '' }, ...(isObj(c.messages) && isObj(c.messages[p.id]) ? c.messages[p.id] : {}) }]),
    ),
    closing,
    pages: migratePages(isObj(c.pages) ? (c.pages as Content['pages']) : {}, awards),
    updatedAt: typeof c.updatedAt === 'string' ? c.updatedAt : d.updatedAt,
    publishedAt: typeof c.publishedAt === 'string' ? c.publishedAt : '',
  };
}

/** A main award used to have one page, award-<id>; it now has one per season
 * (award-<id>-s1..s4). Carry a hidden flag from the old page over to every
 * season page so the admin's choice survives, then drop the old id. */
function migratePages(pages: Content['pages'], awards: Award[]): Content['pages'] {
  const out = { ...pages };
  for (const a of awards) {
    if (!isMainAward(a)) continue;
    const old = `award-${a.id}`;
    if (!(old in out)) continue;
    if (out[old]?.hidden) for (const sid of SEASON_IDS) out[`${old}-${sid}`] = { ...out[`${old}-${sid}`], hidden: true };
    delete out[old];
  }
  return out;
}

const EMPTY_PLACEMENT: Placement = { playerId: null, note: '' };
const EMPTY_MESSAGE = { headline: '', body: '', signature: '' };

/* ---- Award results ---------------------------------------------------------
 * A main award has four result sets (one podium per season, one page each:
 * award-<id>-<seasonId>); a special award has one (the four-season winner,
 * page award-<id>). Every helper below goes through these, so the rules for
 * what is public live in one place. */

export const isMainAward = (a: Award) => a.group === 'main';
/** The result keys an award has, in page order. */
export const resultKeys = (a: Award): ResultKey[] => (isMainAward(a) ? [...SEASON_IDS] : ['all']);
/** The result set behind one key. */
export const getResult = (a: Award, key: ResultKey): AwardResult =>
  key === 'all' ? { first: a.first, second: a.second, third: a.third, revealed: a.revealed } : a.seasons[key];
/** The award with one result set replaced (immutable). */
export const withResult = (a: Award, key: ResultKey, r: AwardResult): Award =>
  key === 'all' ? { ...a, first: r.first, second: r.second, third: r.third, revealed: r.revealed } : { ...a, seasons: { ...a.seasons, [key]: r } };
/** Story id of the page that announces one result set. */
export const resultStoryId = (a: Award, key: ResultKey) => (key === 'all' ? `award-${a.id}` : `award-${a.id}-${key}`);
/** Parse an award page id back into its award and result key. */
export function parseResultStoryId(c: Content, storyId: string): { award: Award; key: ResultKey } | undefined {
  if (!storyId.startsWith('award-')) return undefined;
  for (const a of c.awards) for (const key of resultKeys(a)) if (resultStoryId(a, key) === storyId) return { award: a, key };
  return undefined;
}
/** Places announced for an award: a podium for main awards, the winner only for special ones. */
export const placesOf = (a: Award): 1 | 3 => (isMainAward(a) ? 3 : 1);

/** Results the public may see: none until revealed, none for a hidden page. */
export const isResultPublic = (c: Content, a: Award, key: ResultKey) => getResult(a, key).revealed && !c.pages[resultStoryId(a, key)]?.hidden;
/** A letter the public may read: not when its page (message-<playerId>) is hidden. */
export const isMessagePublic = (c: Content, playerId: string) => !c.pages[`message-${playerId}`]?.hidden;

const sealedResult = (): AwardResult => ({ first: { ...EMPTY_PLACEMENT }, second: { ...EMPTY_PLACEMENT }, third: { ...EMPTY_PLACEMENT }, revealed: false });
/** One result set as the public gets it: sealed (no names) unless public. */
export const publicResult = (c: Content, a: Award, key: ResultKey): AwardResult => {
  if (!isResultPublic(c, a, key)) return sealedResult();
  const r = structuredClone(getResult(a, key));
  if (!isMainAward(a)) r.second = { ...EMPTY_PLACEMENT }, r.third = { ...EMPTY_PLACEMENT }; // winner only
  return r;
};
/** The award as the public gets it from this draft: every non-public result sealed. */
export const publicAward = (c: Content, a: Award): Award => {
  const out = resultKeys(a).reduce((acc, key) => withResult(acc, key, publicResult(c, a, key)), structuredClone(a));
  /* Fields the award's group does not use are never published either: a main
   * award's top-level podium (left over from the old single-podium model) and a
   * special award's per-season results. They have no page, so they stay sealed. */
  if (isMainAward(a)) return withResult(out, 'all', sealedResult());
  return { ...out, seasons: Object.fromEntries(SEASON_IDS.map((s) => [s, sealedResult()])) as Award['seasons'] };
};
export const EMPTY_LETTER = EMPTY_MESSAGE;

/** The public copy. Content that must not leak through the published data file
 *  (./content.json is readable by anyone) is removed:
 *   - award results that have not been revealed, or whose page is hidden;
 *   - the letter behind a hidden message page.
 *  Hidden pages that show shared data (a player, the About text, stats) only
 *  keep their hidden flag: that data also appears on other, visible pages. */
export function toPublished(draft: Content): Content {
  const copy: Content = structuredClone(draft);
  copy.awards = draft.awards.map((a) => publicAward(draft, a));
  for (const id of Object.keys(copy.messages)) if (!isMessagePublic(draft, id)) copy.messages[id] = { ...EMPTY_MESSAGE };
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

/** A result set has at least one placement entered */
export const resultHasPlacements = (r: AwardResult) => !!(r.first.playerId || r.second.playerId || r.third.playerId);
/** Award has at least one placement entered in any of its result sets */
export const awardHasResults = (a: Award) => resultKeys(a).some((k) => resultHasPlacements(getResult(a, k)));
export type { ResultKey, SeasonId };
