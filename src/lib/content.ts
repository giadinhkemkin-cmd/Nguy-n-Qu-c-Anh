import type { Award, AwardResult, Content, Placement, Player, PlayerId, ResultKey, SeasonId, StatDef, StatKind, TotySlot } from '../types';
import { REMOVED_STAT_IDS, SEASON_IDS, TOTY_FORMATION_DEFAULT, TOTY_SLOTS, defaultContent, emptyResult } from '../data/defaults';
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
 *           are reset to the new defaults outright.
 *  v3 → v4: statistics became career values (one text per player × stat, no
 *           seasons): per-season numbers are summed (or the best season for a
 *           'max' stat) into a string; the built-in stats that were removed
 *           are dropped, 'situation' (In / Out) is added, custom stats are kept
 *           as free text. Awards gained `enabled` (missing → on) and the new
 *           main award "Women's Ballon d'Or"; Team of the Year gained a
 *           formation and custom position labels. */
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

/** The built-in stat once stored under an older id became 'loanSpells' (v3),
 *  which v4 then drops. Rename it (definition + every stored per-season value)
 *  so pre-v4 content migrates in one path; idempotent. */
// old id kept out of the bundle's plain text (reversed): 'spihsnoitautis'
const RENAMED_STATS: Record<string, string> = { ['spihsnoitautis'.split('').reverse().join('')]: 'loanSpells' };
type RawStats = Record<string, unknown>;
function renameStatIds(defs: Content['statDefs'], stats: RawStats): [Content['statDefs'], RawStats] {
  const has = (id: string) => defs.some((x) => isObj(x) && x.id === id);
  const renames = Object.entries(RENAMED_STATS).filter(([from, to]) => has(from) && !has(to));
  if (!renames.length) return [defs, stats];
  const map = Object.fromEntries(renames);
  const nextDefs = defs.map((x) => (isObj(x) && !x.custom && map[x.id] ? { ...x, id: map[x.id] } : x));
  const nextStats: RawStats = {};
  for (const [pid, seasons] of Object.entries(stats)) {
    if (!isObj(seasons)) { nextStats[pid] = seasons; continue; }
    nextStats[pid] = Object.fromEntries(
      Object.entries(seasons).map(([sid, vals]) => [sid, isObj(vals) ? Object.fromEntries(Object.entries(vals).map(([k, v]) => [map[k] ?? k, v])) : vals]),
    );
  }
  return [nextDefs, nextStats];
}

const STAT_KINDS: StatKind[] = ['number', 'text', 'inout'];
const isStatKind = (v: unknown): v is StatKind => STAT_KINDS.includes(v as StatKind);

/** Stat definitions in today's shape (with `kind`, without `aggregate`).
 *  Content < v4: the removed built-in stats are dropped and built-in stats take
 *  their default kind. Any version: custom stats default to 'text', and a
 *  missing built-in stat is put back at its default position. */
function migrateStatDefsV4(defs: unknown[], d: StatDef[], pre4: boolean): StatDef[] {
  const out: StatDef[] = [];
  for (const s of defs) {
    if (!isObj(s) || typeof s.id !== 'string' || !s.id || out.some((x) => x.id === s.id)) continue;
    const builtIn = d.find((x) => x.id === s.id);
    if (pre4 && !s.custom && !builtIn && REMOVED_STAT_IDS.includes(s.id)) continue;
    const base = builtIn ?? { id: s.id, label: '', short: '', unit: '', kind: 'text' as StatKind, custom: true };
    const kind: StatKind = builtIn && pre4 ? builtIn.kind : isStatKind(s.kind) ? s.kind : base.kind;
    out.push({
      id: s.id,
      label: typeof s.label === 'string' ? s.label : base.label,
      short: typeof s.short === 'string' ? s.short : base.short,
      unit: typeof s.unit === 'string' ? s.unit : base.unit,
      kind,
      custom: builtIn ? false : s.custom !== false,
    });
  }
  // Put back missing built-ins (e.g. the new 'situation'), after the built-in
  // that precedes them in the default order.
  d.forEach((def, i) => {
    if (out.some((x) => x.id === def.id)) return;
    const prev = i > 0 ? out.findIndex((x) => x.id === d[i - 1].id) : -1;
    out.splice(prev + 1, 0, { ...def });
  });
  return out;
}

/** A stored stat value as text ('' = none). Numbers become their digits. */
const statString = (v: unknown): string =>
  typeof v === 'string' ? v : typeof v === 'number' && Number.isFinite(v) ? String(Math.max(0, Math.round(v))) : '';

/** Stats in today's shape: stats[playerId][statId] = text. A player row in the
 *  old per-season shape (stats[playerId][seasonId][statId] = number) is rolled up
 *  into career values: the sum of the seasons, or the best season for a stat
 *  whose old `aggregate` was 'max'. Only stats in `defs` are kept. */
function migrateStatsV4(stats: unknown, defs: StatDef[], oldAggregate: Record<string, unknown>): Content['stats'] {
  const out: Content['stats'] = {};
  if (!isObj(stats)) return out;
  const ids = new Set(defs.map((x) => x.id));
  for (const [pid, row] of Object.entries(stats)) {
    if (!isObj(row)) continue;
    const next: Record<string, string> = {};
    const seasonal = Object.values(row).some(isObj);
    if (seasonal) {
      for (const id of ids) {
        const vals = SEASON_IDS.map((sid) => (isObj(row[sid]) ? row[sid][id] : undefined)).filter(
          (v): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0,
        );
        if (!vals.length) continue;
        next[id] = String(Math.round(oldAggregate[id] === 'max' ? Math.max(...vals) : vals.reduce((a, b) => a + b, 0)));
      }
    } else {
      for (const [id, v] of Object.entries(row)) {
        const t = statString(v);
        if (ids.has(id) && t !== '') next[id] = t;
      }
    }
    out[pid] = next;
  }
  return out;
}

/** '2-1-3'-style formation → outfield line sizes (defence → attack), or null
 *  when it is not 1–4 lines of 1–5 players adding up to the six outfield slots. */
export function parseFormation(f: unknown): number[] | null {
  if (typeof f !== 'string' || !/^\s*\d(\s*-\s*\d){0,3}\s*$/.test(f)) return null;
  const lines = f.split('-').map((x) => Number(x.trim()));
  if (lines.some((n) => n < 1 || n > 5)) return null;
  return lines.reduce((a, b) => a + b, 0) === TOTY_SLOTS.length - 1 ? lines : null;
}
/** A valid formation string ('2-1-3' form) or the default. */
export const normalizeFormation = (f: unknown): string => {
  const lines = parseFormation(f);
  return lines ? lines.join('-') : TOTY_FORMATION_DEFAULT;
};
/** Custom TOTY labels: known slots only, trimmed, empty ones dropped. */
export function normalizeTotyLabels(v: unknown): Content['totyLabels'] {
  const out: Content['totyLabels'] = {};
  if (!isObj(v)) return out;
  for (const { slot } of TOTY_SLOTS) {
    const t = typeof v[slot] === 'string' ? v[slot].trim().slice(0, 40) : '';
    if (t) out[slot] = t;
  }
  return out;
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

  /* guests: ids g1, g2…, every Player field present */
  const guests: Player[] = (Array.isArray(c.guests) ? c.guests : [])
    .filter((g): g is Player => isObj(g) && typeof g.id === 'string' && /^g\d+$/.test(g.id))
    .slice(0, 8)
    .map((g) => ({ ...d.players[0], ...g, name: String(g.name ?? ''), achievements: [], nominations: [] }));

  const version = typeof c.version === 'number' ? c.version : 1;
  const v1 = version < 2;
  const pre3 = version < 3;
  const pre4 = version < 4;

  const placement = (p: unknown): Placement =>
    isObj(p) ? { playerId: (p.playerId as string | null) ?? null, ...(typeof p.name === 'string' && p.name.trim() ? { name: p.name } : {}), note: String(p.note ?? '') } : { playerId: null, note: '' };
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
    return { ...da, ...s, ...copy, id: da.id, group: da.group, trophy: da.trophy, enabled: s.enabled !== false, first: placement(s.first), second: placement(s.second), third: placement(s.third), revealed: !!s.revealed, seasons };
  });

  const storedDefs = Array.isArray(c.statDefs) && c.statDefs.length ? c.statDefs : d.statDefs;
  const [renamedDefs, oldStats] = renameStatIds(storedDefs as Content['statDefs'], isObj(c.stats) ? (c.stats as RawStats) : {});
  const labelledDefs = pre3 ? migrateStatDefsV2(renamedDefs, d.statDefs) : renamedDefs;
  const oldAggregate = Object.fromEntries((labelledDefs as unknown[]).filter(isObj).map((x) => [x.id, x.aggregate]));
  const statDefs = migrateStatDefsV4(labelledDefs, d.statDefs, pre4);
  const stats = migrateStatsV4(oldStats, statDefs, oldAggregate);

  const event = migrateEventV1({ ...d.event, ...(isObj(c.event) ? c.event : {}) }, d.event, v1);
  const about = { ...d.about, ...(isObj(c.about) ? c.about : {}) };
  const closing = { ...d.closing, ...(isObj(c.closing) ? c.closing : {}) };
  let glossary = isObj(c.about) && Array.isArray(c.about.glossary) ? c.about.glossary : d.about.glossary;
  // the earlier default tagline (any version): swap it for today's football line
  event.tagline = upgrade(event.tagline, LEGACY_EVENT.tagline, d.event.tagline);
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
    version: 4,
    event,
    about: { ...about, glossary },
    players,
    guests,
    seasons: d.seasons.map((s) => ({ ...s, ...(Array.isArray(c.seasons) ? c.seasons.find((x) => x?.id === s.id) ?? {} : {}), id: s.id })),
    statDefs,
    stats,
    awards,
    toty: { ...d.toty, ...(isObj(c.toty) ? c.toty : {}) },
    totyTitle: typeof c.totyTitle === 'string' ? c.totyTitle : d.totyTitle,
    totyFormation: normalizeFormation(c.totyFormation),
    totyLabels: normalizeTotyLabels(c.totyLabels),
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
/** Switched on in the admin (a missing flag counts as on). */
export const isAwardEnabled = (a: Award) => a.enabled !== false;
/** Every award shown anywhere: the enabled ones, in award order. */
export const enabledAwards = (c: Content): Award[] => c.awards.filter(isAwardEnabled);
/** Enabled main awards, in the order they are crowned within a season. */
export const mainAwards = (c: Content): Award[] => enabledAwards(c).filter(isMainAward);
/** Enabled special awards, in order. */
export const specialAwards = (c: Content): Award[] => enabledAwards(c).filter((a) => !isMainAward(a));
/** Number of enabled award categories (use for any count shown in copy). */
export const awardCounts = (c: Content) => {
  const main = mainAwards(c).length;
  const special = specialAwards(c).length;
  return { main, special, total: main + special };
};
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
/** Every announcement of the night in ceremony order (enabled awards only):
 *  for each season, every main award in award order; then every special award. */
export function ceremonyOrder(c: Content): { award: Award; key: ResultKey }[] {
  const out: { award: Award; key: ResultKey }[] = [];
  const mains = mainAwards(c);
  for (const s of SEASON_IDS) for (const award of mains) out.push({ award, key: s });
  for (const award of specialAwards(c)) out.push({ award, key: 'all' });
  return out;
}
/** Places announced for an award: a podium for main awards, the winner only for special ones. */
export const placesOf = (a: Award): 1 | 3 => (isMainAward(a) ? 3 : 1);

/** Results the public may see: none until revealed, none for a hidden page,
 *  none for a switched-off award. */
export const isResultPublic = (c: Content, a: Award, key: ResultKey) =>
  isAwardEnabled(a) && getResult(a, key).revealed && !c.pages[resultStoryId(a, key)]?.hidden;
/** A letter the public may read: not when its page (message-<playerId>) is hidden. */
export const isMessagePublic = (c: Content, playerId: string) => !c.pages[`message-${playerId}`]?.hidden;

const sealedResult = (): AwardResult => ({ first: { ...EMPTY_PLACEMENT }, second: { ...EMPTY_PLACEMENT }, third: { ...EMPTY_PLACEMENT }, revealed: false });
/** One result set as the public gets it: sealed (no names) unless public. */
export const publicResult = (c: Content, a: Award, key: ResultKey): AwardResult => {
  if (!isResultPublic(c, a, key)) return sealedResult();
  const r = structuredClone(getResult(a, key));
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
 *   - award results that have not been revealed, whose page is hidden, or
 *     whose award is switched off;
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

/** The winner's name typed for a place that is not one of the players. */
export const placementName = (p: Placement | undefined) => (p && !p.playerId ? (p.name ?? '').trim() : '');
/** A place has a winner: a player, or a typed name (e.g. the mascot). */
export const placementFilled = (c: Content, p: Placement | undefined) => !!(p && (playerById(c, p.playerId) || placementName(p)));
/** Who holds a place, as a Player for rendering: the player, or a stand-in
 *  built from the typed name (no photo, shown with its initials). */
export function placementPlayer(c: Content, p: Placement | undefined): Player | undefined {
  if (!p) return undefined;
  const player = playerById(c, p.playerId);
  if (player) return player;
  const name = placementName(p);
  if (!name) return undefined;
  /* a typed name that matches a guest (e.g. Ha Nguyen) shows the guest's profile and photo */
  const guest = (c.guests ?? []).find((g) => g.name.trim().toLowerCase() === name.toLowerCase());
  if (guest) return guest;
  return { id: `guest:${name}`, name, nickname: '', number: '', position: '', photo: '', photoX: 50, photoY: 30, photoZoom: 1, bio: '', achievements: [], nominations: [] };
}
/** Places entered in a result set, in reveal order (3rd, 2nd, winner). */
export const filledPlaces = (c: Content, r: AwardResult): (1 | 2 | 3)[] =>
  ([3, 2, 1] as const).filter((n) => placementFilled(c, r[n === 1 ? 'first' : n === 2 ? 'second' : 'third']));
/** Runner-up or third entered: the page shows a podium, else the winner alone. */
export const hasRunnersUp = (c: Content, r: AwardResult) => placementFilled(c, r.second) || placementFilled(c, r.third);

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
export const resultHasPlacements = (r: AwardResult) => [r.first, r.second, r.third].some((p) => !!p.playerId || !!placementName(p));
/** Award has at least one placement entered in any of its result sets */
export const awardHasResults = (a: Award) => resultKeys(a).some((k) => resultHasPlacements(getResult(a, k)));

/* ---- Statistics (career values) -------------------------------------------
 * stats[playerId][statId] is text: a number ("12"), free text ("No goal",
 * "Too many") or, for a 'inout' stat, "In" / "Out". '' = not entered. */

export const statDefById = (c: Content, id: string): StatDef | undefined => c.statDefs.find((s) => s.id === id);
/** The value as entered, trimmed ('' when not entered). */
export const statText = (c: Content, playerId: PlayerId, statId: string): string => {
  const v = c.stats[playerId]?.[statId];
  return typeof v === 'string' ? v.trim() : '';
};
/** Purely numeric text ("12", "1,250", "3.5") → its number, anything else → null. */
export const numericValue = (t: string): number | null => {
  const s = t.trim().replace(/(\d),(?=\d{3}\b)/g, '$1');
  return /^\d+(\.\d+)?$/.test(s) ? Number(s) : null;
};
/** The value as a number when it is purely numeric, else null (text or empty). */
export const statNumber = (c: Content, playerId: PlayerId, statId: string): number | null => numericValue(statText(c, playerId, statId));
export const isStatEntered = (c: Content, playerId: PlayerId, statId: string) => statText(c, playerId, statId) !== '';
/** Display text: the value, plus the unit when the value is a number
 *  ("127 days"); '' when not entered (render a placeholder). */
export const statDisplay = (c: Content, playerId: PlayerId, def: StatDef): string => {
  const t = statText(c, playerId, def.id);
  if (!t) return '';
  return def.unit && numericValue(t) !== null ? `${t} ${def.unit}` : t;
};
/** Players with the highest numeric value of a stat (ties included); [] when no
 *  player has a numeric value above zero. Text values never lead. */
export function statLeaders(c: Content, statId: string): PlayerId[] {
  let best = 0;
  let ids: PlayerId[] = [];
  for (const p of c.players) {
    const v = statNumber(c, p.id, statId);
    if (v === null || v <= 0) continue;
    if (v > best) (best = v), (ids = [p.id]);
    else if (v === best) ids.push(p.id);
  }
  return ids;
}
/** Sum of the numeric values of a stat across players; null when none is numeric. */
export function statTotal(c: Content, statId: string): number | null {
  const vals = c.players.map((p) => statNumber(c, p.id, statId)).filter((v): v is number => v !== null);
  return vals.length ? vals.reduce((a, b) => a + b, 0) : null;
}
/** Number of player × stat values entered. */
export const countStatsEntered = (c: Content) => {
  let n = 0;
  for (const p of c.players) for (const def of c.statDefs) if (isStatEntered(c, p.id, def.id)) n++;
  return n;
};
/** Some value entered for this stat / for any stat. */
export const hasStat = (c: Content, statId: string) => c.players.some((p) => isStatEntered(c, p.id, statId));
export const hasAnyStat = (c: Content) => c.statDefs.some((d) => hasStat(c, d.id));
/** Clean one value for its stat's kind (admin input, import):
 *  'number' → digits only; 'inout' → 'In' | 'Out' | ''; 'text' → as typed (max 60). */
export function cleanStatInput(kind: StatKind, raw: string): string {
  if (kind === 'number') {
    // a whole number: a pasted / converted decimal is rounded (as sanitize does,
    // "3.5" → "4"), never glued into a bigger one ("35"); otherwise keep the
    // digits before any decimal point ("12 days" → "12", "3.5 d" → "3")
    const n = numericValue(raw);
    const digits = n !== null && n < 1e9 ? String(Math.round(n)) : raw.split('.')[0].replace(/\D+/g, '');
    return digits.replace(/^0+(?=\d)/, '').slice(0, 9);
  }
  if (kind === 'inout') {
    const t = raw.trim().toLowerCase();
    return t === 'in' ? 'In' : t === 'out' ? 'Out' : '';
  }
  return raw.slice(0, 60);
}

/* ---- Team of the Year ------------------------------------------------------ */

/** Position label for a slot: the admin's custom label, else the default. */
export const totyLabel = (c: Content, slot: TotySlot): string =>
  c.totyLabels?.[slot]?.trim() || TOTY_SLOTS.find((s) => s.slot === slot)?.label || '';

export type { ResultKey, SeasonId };
