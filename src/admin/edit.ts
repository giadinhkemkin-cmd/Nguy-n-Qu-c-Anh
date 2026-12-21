import { useMemo } from 'react';
import { useStore } from '../store/store';
import type { AboutContent, Award, Content, EventInfo, Message, Player, SeasonId, StatDef } from '../types';

/* Immutable update helpers for the draft. Every helper returns new objects. */

export function useEdit() {
  const { updateDraft } = useStore();
  return useMemo(
    () => ({
      event: (patch: Partial<EventInfo>) => updateDraft((d) => ({ ...d, event: { ...d.event, ...patch } })),
      about: (patch: Partial<AboutContent>) => updateDraft((d) => ({ ...d, about: { ...d.about, ...patch } })),
      player: (id: string, patch: Partial<Player>) => updateDraft((d) => ({ ...d, players: d.players.map((p) => (p.id === id ? { ...p, ...patch } : p)) })),
      award: (id: string, patch: Partial<Award>) => updateDraft((d) => ({ ...d, awards: d.awards.map((a) => (a.id === id ? { ...a, ...patch } : a)) })),
      message: (id: string, patch: Partial<Message>) =>
        updateDraft((d) => ({ ...d, messages: { ...d.messages, [id]: { ...(d.messages[id] ?? { headline: '', body: '', signature: '' }), ...patch } } })),
      stat: (pid: string, sid: SeasonId, statId: string, v: number | null) => updateDraft((d) => setStatValue(d, pid, sid, statId, v)),
      page: (id: string, hidden: boolean) => updateDraft((d) => ({ ...d, pages: setPagesHidden(d.pages, [id], hidden) })),
      pages: (ids: string[], hidden: boolean) => updateDraft((d) => ({ ...d, pages: setPagesHidden(d.pages, ids, hidden) })),
      statDefs: (fn: (defs: StatDef[]) => StatDef[]) => updateDraft((d) => ({ ...d, statDefs: fn(d.statDefs) })),
      raw: updateDraft,
    }),
    [updateDraft],
  );
}

/** Hidden pages are stored as { hidden: true }; a visible page has no entry at
 *  all, so hiding and re-showing a page leaves the draft identical to before
 *  (no phantom "unpublished changes"). */
export function setPagesHidden(pages: Content['pages'], ids: string[], hidden: boolean): Content['pages'] {
  const next: Content['pages'] = { ...pages };
  for (const id of ids) {
    if (hidden) next[id] = { ...next[id], hidden: true };
    else delete next[id];
  }
  return next;
}

export function setStatValue(d: Content, pid: string, sid: SeasonId, statId: string, v: number | null): Content {
  const player = d.stats[pid] ?? {};
  const season = player[sid] ?? {};
  return { ...d, stats: { ...d.stats, [pid]: { ...player, [sid]: { ...season, [statId]: v } } } };
}

/** Remove a stat definition and every value entered for it. */
export function deleteStat(d: Content, statId: string): Content {
  const stats: Content['stats'] = {};
  for (const [pid, seasons] of Object.entries(d.stats)) {
    const next: Content['stats'][string] = {};
    for (const [sid, vals] of Object.entries(seasons ?? {})) {
      if (!vals) continue;
      const { [statId]: _drop, ...rest } = vals;
      next[sid as SeasonId] = rest;
    }
    stats[pid] = next;
  }
  return { ...d, statDefs: d.statDefs.filter((s) => s.id !== statId), stats };
}

export const statValue = (c: Content, pid: string, sid: SeasonId, statId: string): number | null => {
  const v = c.stats[pid]?.[sid]?.[statId];
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
};

/** Career roll-up across seasons; null when nothing has been entered. */
export const careerValue = (c: Content, pid: string, def: StatDef): number | null => {
  const vals = c.seasons.map((s) => statValue(c, pid, s.id, def.id)).filter((v): v is number => v !== null);
  if (!vals.length) return null;
  return def.aggregate === 'max' ? Math.max(...vals) : vals.reduce((a, b) => a + b, 0);
};

export const countStatsEntered = (c: Content) => {
  let n = 0;
  for (const p of c.players) for (const s of c.seasons) for (const def of c.statDefs) if (statValue(c, p.id, s.id, def.id) !== null) n++;
  return n;
};

/** Parse a number input: '' → null, otherwise a non-negative integer. */
export const parseStat = (raw: string): number | null => {
  if (raw.trim() === '') return null;
  const n = Number(raw);
  if (!Number.isFinite(n)) return null;
  return Math.max(0, Math.round(n));
};
