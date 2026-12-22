import { useMemo } from 'react';
import { useStore } from '../store/store';
import type { AboutContent, Award, Content, EventInfo, Message, Player, StatDef, TotySlot } from '../types';
import { cleanStatInput, countStatsEntered, isStatEntered, normalizeFormation, statDefById } from '../lib/content';
import { totyPositions } from '../sections/toty/formation';

export { countStatsEntered };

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
      /** Set one career value. The text is cleaned for the stat's kind ('' clears it). */
      stat: (pid: string, statId: string, v: string) => updateDraft((d) => setStatValue(d, pid, statId, v)),
      /** Switch an award on / off (off = gone from every page, list and count). */
      awardEnabled: (id: string, enabled: boolean) => updateDraft((d) => ({ ...d, awards: d.awards.map((a) => (a.id === id ? { ...a, enabled } : a)) })),
      /** Change the formation; picks and custom labels are remapped (see changeTotyFormation). */
      totyFormation: (f: string) => updateDraft((d) => changeTotyFormation(d, f).content),
      /** Custom position label for a TOTY slot ('' = back to the default label). */
      totyLabel: (slot: TotySlot, label: string) => updateDraft((d) => ({ ...d, totyLabels: setTotyLabel(d.totyLabels, slot, label) })),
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

/** One career value, cleaned for the stat's kind; '' removes it. Text is kept
 *  as typed (trailing spaces included, so typing is not disturbed); trim when
 *  displaying (statText does). */
export function setStatValue(d: Content, pid: string, statId: string, raw: string): Content {
  const def = statDefById(d, statId);
  const v = cleanStatInput(def?.kind ?? 'text', raw);
  const { [statId]: _old, ...rest } = d.stats[pid] ?? {};
  return { ...d, stats: { ...d.stats, [pid]: v.trim() ? { ...rest, [statId]: v } : rest } };
}

/** Remove a stat definition and every value entered for it. */
export function deleteStat(d: Content, statId: string): Content {
  const stats: Content['stats'] = {};
  for (const [pid, row] of Object.entries(d.stats)) {
    const { [statId]: _drop, ...rest } = row ?? {};
    stats[pid] = rest;
  }
  return { ...d, statDefs: d.statDefs.filter((s) => s.id !== statId), stats };
}

/** Number of values entered for one stat (e.g. for a delete confirmation). */
export const countStatValues = (c: Content, statId: string) => c.players.filter((p) => isStatEntered(c, p.id, statId)).length;

/** Change a stat's kind: values that do not fit the new kind are cleaned
 *  ('number' keeps the digits, 'inout' keeps In / Out only). */
export function setStatKind(d: Content, statId: string, kind: StatDef['kind']): Content {
  const statDefs = d.statDefs.map((s) => (s.id === statId ? { ...s, kind } : s));
  const stats: Content['stats'] = {};
  for (const [pid, row] of Object.entries(d.stats)) {
    const { [statId]: old, ...rest } = row ?? {};
    const v = old === undefined ? '' : cleanStatInput(kind, old).trim();
    stats[pid] = v ? { ...rest, [statId]: v } : rest;
  }
  return { ...d, statDefs, stats };
}

/**
 * Change the Team of the Year formation. Picks and custom labels are stored
 * per slot, and which position a slot holds depends on the formation, so they
 * are remapped by position rather than left on the slot:
 *  - a position whose code survives (GK, LCB, CF, …) keeps its player and its
 *    custom label;
 *  - the other players move, in order from defence to attack, to the new
 *    positions; a custom label written for a position that no longer exists
 *    is cleared (it would otherwise name the wrong position).
 * `cleared` lists the labels dropped (for a notice in the admin).
 */
export function changeTotyFormation(d: Content, f: string): { content: Content; cleared: string[] } {
  const totyFormation = normalizeFormation(f);
  if (totyFormation === normalizeFormation(d.totyFormation)) return { content: { ...d, totyFormation }, cleared: [] };
  const before = totyPositions(d.totyFormation);
  const after = totyPositions(totyFormation);
  const from = new Map<TotySlot, TotySlot>(); // new slot → old slot
  const usedOld = new Set<TotySlot>();
  for (const p of after) {
    const same = before.find((o) => !usedOld.has(o.slot) && o.short !== '' && o.short === p.short);
    if (same) {
      from.set(p.slot, same.slot);
      usedOld.add(same.slot);
    }
  }
  const restOld = before.filter((o) => !usedOld.has(o.slot));
  const kept = new Set(from.keys());
  after.filter((p) => !from.has(p.slot)).forEach((p, i) => from.set(p.slot, restOld[i]?.slot ?? p.slot));

  const toty = { ...d.toty };
  const labels = d.totyLabels ?? {};
  const totyLabels: Content['totyLabels'] = {};
  const cleared: string[] = [];
  for (const p of after) {
    const old = from.get(p.slot)!;
    toty[p.slot] = d.toty[old] ?? null;
    const label = labels[old]?.trim();
    if (!label) continue;
    if (kept.has(p.slot)) totyLabels[p.slot] = labels[old];
    else cleared.push(label);
  }
  return { content: { ...d, totyFormation, toty, totyLabels }, cleared };
}

export function setTotyLabel(labels: Content['totyLabels'], slot: TotySlot, label: string): Content['totyLabels'] {
  const next = { ...labels };
  if (label.trim()) next[slot] = label.slice(0, 40);
  else delete next[slot];
  return next;
}
