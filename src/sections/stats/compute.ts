import type { Content, PlayerId, Season, SeasonId, StatDef } from '../../types';

/* ============================================================================
 * Pure statistics helpers for PAGE 4 (Player Statistics).
 * RULE: null / undefined / '' / NaN = "not entered" → null. 0 is a real value.
 * Nothing here ever invents a number: every result is derived from what the
 * admin entered, or null when there is nothing to derive from.
 * ========================================================================== */

export type Num = number | null;

/** Normalise a stored cell into a number or null (not entered). */
export function toNum(v: unknown): Num {
  if (v === null || v === undefined) return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'string') {
    const t = v.trim();
    if (!t) return null;
    const n = Number(t);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

/** Value of one stat for one player in one season (null = not entered). */
export function statValue(c: Content, playerId: PlayerId, seasonId: SeasonId, statId: string): Num {
  return toNum(c.stats?.[playerId]?.[seasonId]?.[statId]);
}

/** Values of a stat across all seasons, in season order. */
export function seasonValues(c: Content, playerId: PlayerId, statId: string): Num[] {
  return c.seasons.map((s) => statValue(c, playerId, s.id, statId));
}

/** Combine entered values with the stat's aggregate. null when nothing entered. */
export function aggregate(values: Num[], how: StatDef['aggregate']): Num {
  const xs = values.filter((v): v is number => v !== null);
  if (!xs.length) return null;
  return how === 'max' ? Math.max(...xs) : xs.reduce((a, b) => a + b, 0);
}

/** Career summary for one stat ('sum' → sum of entered seasons, 'max' → max). */
export function careerValue(c: Content, playerId: PlayerId, def: StatDef): Num {
  return aggregate(seasonValues(c, playerId, def.id), def.aggregate);
}

/** Seasons in which the player has at least one entered stat (any StatDef). */
export function seasonsWithData(c: Content, playerId: PlayerId): Season[] {
  return c.seasons.filter((s) => c.statDefs.some((d) => statValue(c, playerId, s.id, d.id) !== null));
}

/** true when the player has at least one entered value anywhere. */
export function playerHasData(c: Content, playerId: PlayerId): boolean {
  return seasonsWithData(c, playerId).length > 0;
}

/** true when any player has any entered value. */
export function hasAnyStats(c: Content): boolean {
  return c.players.some((p) => playerHasData(c, p.id));
}

/** true when the stat has at least one entered value for anyone. */
export function statHasData(c: Content, statId: string, seasonId?: SeasonId): boolean {
  const seasons = seasonId ? [seasonId] : c.seasons.map((s) => s.id);
  return c.players.some((p) => seasons.some((sid) => statValue(c, p.id, sid, statId) !== null));
}

export interface Leader {
  /** All players sharing the top value (ties keep roster order) */
  playerIds: PlayerId[];
  value: number;
  tie: boolean;
}

function leaderOf(entries: { id: PlayerId; v: Num }[]): Leader | null {
  const xs = entries.filter((e): e is { id: PlayerId; v: number } => e.v !== null);
  if (!xs.length) return null;
  const top = Math.max(...xs.map((e) => e.v));
  const ids = xs.filter((e) => e.v === top).map((e) => e.id);
  return { playerIds: ids, value: top, tie: ids.length > 1 };
}

/** Leader(s) of a stat within one season. null when nobody has data. */
export function seasonLeader(c: Content, seasonId: SeasonId, statId: string): Leader | null {
  return leaderOf(c.players.map((p) => ({ id: p.id, v: statValue(c, p.id, seasonId, statId) })));
}

/** Leader(s) of a stat on career totals. null when nobody has data. */
export function careerLeader(c: Content, def: StatDef): Leader | null {
  return leaderOf(c.players.map((p) => ({ id: p.id, v: careerValue(c, p.id, def) })));
}

/** true when this player leads (or co-leads) and the lead is meaningful (> 0). */
export function isLeader(l: Leader | null, playerId: PlayerId): boolean {
  return !!l && l.value > 0 && l.playerIds.includes(playerId);
}

/** The leader only when the lead means something (top value > 0); else null. */
export function meaningfulLeader(l: Leader | null): Leader | null {
  return l && l.value > 0 ? l : null;
}

/**
 * League total of a stat: for 'sum' stats the sum over every player's entered
 * values, for 'max' stats the league record (max). Optionally for one season.
 * null when nothing is entered.
 */
export function leagueTotal(c: Content, def: StatDef, seasonId?: SeasonId): Num {
  const vals = c.players.map((p) => (seasonId ? statValue(c, p.id, seasonId, def.id) : careerValue(c, p.id, def)));
  return aggregate(vals, def.aggregate);
}

/** Largest single-season value of a stat across all players (chart scaling). */
export function maxSeasonValue(c: Content, statId: string): Num {
  const vals: Num[] = [];
  c.players.forEach((p) => c.seasons.forEach((s) => vals.push(statValue(c, p.id, s.id, statId))));
  return aggregate(vals, 'max');
}

/** Pick stat defs by preferred ids (in that order), topping up with the remaining defs. */
export function pickStats(defs: StatDef[], preferred: string[], n: number): StatDef[] {
  const out: StatDef[] = [];
  preferred.forEach((id) => {
    const d = defs.find((x) => x.id === id);
    if (d && !out.includes(d)) out.push(d);
  });
  defs.forEach((d) => {
    if (!out.includes(d)) out.push(d);
  });
  return out.slice(0, n);
}

/**
 * The headline stat for charts: the preferred id if present, else the first
 * 'sum' stat (a running total of a 'max' stat would be meaningless), else the
 * first stat of any kind. undefined when there are no stat definitions.
 */
export function primaryStat(defs: StatDef[], preferred = 'goals'): StatDef | undefined {
  return defs.find((x) => x.id === preferred) ?? defs.find((x) => x.aggregate === 'sum') ?? defs[0];
}

/** Display formatting: integers with separators, decimals to one place. */
export function fmt(v: Num): string {
  if (v === null) return '—';
  const r = Math.round(v * 10) / 10;
  return Number.isInteger(r) ? r.toLocaleString('en-US') : r.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

/** "Sep 2022 – Aug 2023" → "22/23"; falls back to the season number. */
export function shortRange(s: Season, i: number): string {
  const ys = (s.range.match(/\d{4}/g) ?? []).map((y) => y.slice(2));
  if (ys.length >= 2) return ys[0] === ys[ys.length - 1] ? `’${ys[0]}` : `${ys[0]}/${ys[ys.length - 1]}`;
  if (ys.length === 1) return `’${ys[0]}`;
  return `S${i + 1}`;
}

/* ---------------------------------------------------------------------------
 * Which stats go on which comparison page. Every StatDef (custom ones too)
 * appears in a cross-player career table AND in a season-by-season view:
 *   career  → stats-overview (first 6) + stats-ledger[-n] (the rest, 6 a page)
 *   seasons → stats-seasons (headline stat + 3 leaders) + stats-leaders[-n] (the rest)
 * ------------------------------------------------------------------------- */

/** Columns of the main league table, in this order when present. */
export const OVERVIEW_STATS = ['goals', 'official', 'situationships', 'transfers', 'assists', 'injuryDays'];
/** Stat columns per league-table page. */
export const TABLE_COLS = 6;
/** Season-leader rows shown on the Season-by-Season page. */
export const SEASON_LEADER_STATS = ['official', 'transfers', 'assists'];
/** Max stat rows per Season Leaders page. */
export const LEADER_ROWS = 8;

/** Split into as few pages of ≤ max as possible, balanced (8 → 4+4, never 7+1). */
function chunkDefs(xs: StatDef[], max: number): StatDef[][] {
  if (!xs.length) return [];
  const pages = Math.ceil(xs.length / max);
  const per = Math.ceil(xs.length / pages);
  const out: StatDef[][] = [];
  for (let i = 0; i < xs.length; i += per) out.push(xs.slice(i, i + per));
  return out;
}

/** League-table pages: [main table columns, ...ledger pages]. */
export function tablePages(defs: StatDef[]): StatDef[][] {
  const main = pickStats(defs, OVERVIEW_STATS, TABLE_COLS);
  const rest = defs.filter((d) => !main.includes(d));
  return [main, ...chunkDefs(rest, TABLE_COLS)];
}

/** Season-page split: the charted headline stat, the 3 leader rows on that page, and the rest (Season Leaders pages). */
export function seasonSplit(defs: StatDef[]): { main: StatDef | undefined; others: StatDef[]; rest: StatDef[][] } {
  const main = primaryStat(defs);
  const others = pickStats(
    defs.filter((x) => x !== main),
    SEASON_LEADER_STATS,
    3,
  );
  const rest = defs.filter((x) => x !== main && !others.includes(x));
  return { main, others, rest: chunkDefs(rest, LEADER_ROWS) };
}
