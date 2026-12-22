import type { Content, PlayerId, StatDef } from '../../types';
import { numericValue, statLeaders, statText } from '../../lib/content';

/* ============================================================================
 * Pure helpers for PAGE 4 (Statistics · Four Seasons of Futbol) and the
 * player cards in PAGE 3. Values are career values (all four seasons
 * together), entered by the admin as text: a number ("14"), words ("No goal",
 * "Too many") or, for an In / Out stat, "In" / "Out". '' = not entered.
 * Nothing here ever invents a value.
 * ========================================================================== */

/** Max stat columns on the league table, per orientation. */
export const MAX_COLS = { portrait: 7, landscape: 9 } as const;

/** Formatted value for display: numbers get thousands separators, text is kept as written. */
export function fmtValue(text: string): string {
  const n = numericValue(text);
  if (n === null) return text;
  return Number.isInteger(n) ? n.toLocaleString('en-US') : n.toLocaleString('en-US', { maximumFractionDigits: 1 });
}

export interface ColumnInfo {
  def: StatDef;
  /** every entered value is a number (and at least one is entered) */
  numeric: boolean;
  /** players with the top value, only when that lead means something */
  leaders: PlayerId[];
  /** League total: sum for numeric columns, "4 In · 3 Out" for In / Out, '' otherwise */
  total: string;
  entered: number;
}

/** What a column of the league table can say about its values. */
export function columnInfo(c: Content, def: StatDef): ColumnInfo {
  const vals = c.players.map((p) => statText(c, p.id, def.id)).filter(Boolean);
  const entered = vals.length;
  if (def.kind === 'inout') {
    const ins = vals.filter((v) => v === 'In').length;
    const outs = vals.filter((v) => v === 'Out').length;
    return { def, numeric: false, leaders: [], total: entered ? `${ins} In · ${outs} Out` : '', entered };
  }
  const numeric = entered > 0 && vals.every((v) => numericValue(v) !== null);
  // a lead is meaningful when the whole column is numeric, at least two values
  // are in, and not everybody shares the top value
  let leaders: PlayerId[] = [];
  if (numeric && entered >= 2) {
    const l = statLeaders(c, def.id);
    if (l.length && l.length < entered) leaders = l;
  }
  const sum = numeric ? vals.reduce((a, v) => a + (numericValue(v) ?? 0), 0) : null;
  return { def, numeric, leaders, total: sum === null ? '' : fmtValue(String(sum)), entered };
}

/**
 * Row order of the league table: by the headline stat (goals) when every goals
 * value entered is a number, players without a value at the bottom; otherwise
 * (words such as "No goal" / "Too many" can't be ranked) the admin's order.
 */
export function tableOrder(c: Content, rankId = 'goals'): { ids: PlayerId[]; ranked: StatDef | null } {
  const def = c.statDefs.find((d) => d.id === rankId) ?? null;
  const base = c.players.map((p) => p.id);
  if (!def || def.kind === 'inout') return { ids: base, ranked: null };
  const info = columnInfo(c, def);
  if (!info.numeric || info.entered < 2) return { ids: base, ranked: null };
  const key = (id: PlayerId) => numericValue(statText(c, id, def.id));
  const ids = [...base].sort((a, b) => {
    const ka = key(a);
    const kb = key(b);
    if (ka === null && kb === null) return base.indexOf(a) - base.indexOf(b);
    if (ka === null) return 1;
    if (kb === null) return -1;
    return kb - ka || base.indexOf(a) - base.indexOf(b);
  });
  return { ids, ranked: def };
}
