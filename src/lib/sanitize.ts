import type { Award, Content, Placement, SeasonId, StatDef, TotySlot } from '../types';
import { defaultContent } from '../data/defaults';
import { cleanStatInput, normalizeContent, numericValue, normalizeFormation, normalizeTotyLabels } from './content';

/* ============================================================================
 * Type-safe clean-up for content that did not come from this dashboard
 * (imported backups, hand-edited JSON, an older draft in this browser).
 * normalizeContent() fills in missing fields; this additionally coerces every
 * field to the type the UI expects, so a wrong-typed value can never crash a
 * tab. Only shapes are fixed: no value is invented.
 * ========================================================================== */

const isObj = (v: unknown): v is Record<string, any> => !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v: unknown): string => (typeof v === 'string' ? v : typeof v === 'number' && Number.isFinite(v) ? String(v) : '');
const num = (v: unknown, fallback: number, min = -Infinity, max = Infinity): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
const strList = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x) => typeof x === 'string' || (typeof x === 'number' && Number.isFinite(x))).map(String) : []);

const SEASONS: SeasonId[] = ['s1', 's2', 's3', 's4'];

/** Clean a raw (parsed JSON) value into a valid Content object. */
export function sanitizeContent(raw: unknown): Content {
  const d = defaultContent();
  // Pre-clean arrays whose entries normalizeContent would stringify blindly.
  const input: Record<string, any> = isObj(raw) ? { ...raw } : {};
  if (Array.isArray(input.players)) {
    input.players = input.players.filter(isObj).map((p) => ({ ...p, achievements: strList(p.achievements), nominations: strList(p.nominations) }));
  } else delete input.players;
  if (!Array.isArray(input.statDefs) || !input.statDefs.some((s: unknown) => isObj(s) && typeof s.id === 'string' && s.id)) delete input.statDefs;

  const c = normalizeContent(input);
  const playerIds = new Set(c.players.map((p) => p.id));
  /* stats rows: players and guests */
  const statIds = new Set([...playerIds, ...c.guests.map((g) => g.id)]);
  const awardIds = new Set(d.awards.map((a) => a.id));
  const pid = (v: unknown): string | null => (typeof v === 'string' && playerIds.has(v) ? v : null);
  const placement = (p: Placement): Placement => {
    const playerId = pid(p?.playerId);
    const name = playerId ? '' : str(p?.name).trim().slice(0, 40);
    return { playerId, ...(name ? { name } : {}), note: str(p?.note) };
  };

  const event = { ...d.event };
  for (const k of Object.keys(event) as (keyof typeof event)[]) {
    const v = c.event[k] as unknown;
    event[k] = k === 'timezone' ? (typeof v === 'string' && v ? v : d.event.timezone) : typeof v === 'string' ? v : str(v);
  }
  // date / time feed the countdown: anything not in the input format becomes "TBA"
  if (!/^\d{4}-\d{2}-\d{2}$/.test(event.date)) event.date = '';
  if (!/^\d{2}:\d{2}$/.test(event.time)) event.time = '';

  // normalizeContent already migrated stats to career text values and gave
  // every definition a valid kind; here only the value types are enforced.
  const statDefs: StatDef[] = [];
  const seenDefs = new Set<string>();
  for (const s of c.statDefs) {
    if (!isObj(s) || typeof s.id !== 'string' || !s.id || seenDefs.has(s.id)) continue;
    seenDefs.add(s.id);
    const kind = s.kind === 'number' || s.kind === 'inout' ? s.kind : 'text';
    statDefs.push({ id: s.id, label: str(s.label), short: str(s.short), unit: str(s.unit), kind, custom: !!s.custom });
  }
  const finalDefs = statDefs.length ? statDefs : d.statDefs;
  const kindOf = new Map(finalDefs.map((x) => [x.id, x.kind]));

  const stats: Content['stats'] = {};
  for (const [p, row] of Object.entries(isObj(c.stats) ? c.stats : {})) {
    if (!statIds.has(p) || !isObj(row)) continue;
    const clean: Record<string, string> = {};
    for (const [k, v] of Object.entries(row)) {
      const kind = kindOf.get(k);
      if (!kind) continue;
      const raw = str(v).trim();
      const n = kind === 'number' ? numericValue(raw) : null;
      const t = kind === 'number' ? (n === null ? '' : String(Math.round(n))) : cleanStatInput(kind, raw).trim();
      if (t) clean[k] = t;
    }
    stats[p] = clean;
  }

  const awards: Award[] = c.awards.map((a) => ({
    ...a,
    name: str(a.name),
    subtitle: str(a.subtitle),
    description: str(a.description),
    first: placement(a.first),
    second: placement(a.second),
    third: placement(a.third),
    revealed: a.revealed === true,
    enabled: a.enabled !== false,
    seasons: Object.fromEntries(
      SEASONS.map((sid) => {
        const r = a.seasons?.[sid];
        return [sid, { first: placement(r?.first), second: placement(r?.second), third: placement(r?.third), revealed: r?.revealed === true }];
      }),
    ) as Award['seasons'],
  }));

  const toty = { ...d.toty };
  for (const k of Object.keys(toty) as TotySlot[]) toty[k] = pid(c.toty[k]);

  const pages: Content['pages'] = {};
  for (const [id, v] of Object.entries(c.pages)) if (isObj(v) && v.hidden === true) pages[id] = { hidden: true };

  return {
    ...c,
    event,
    about: {
      concept: str(c.about.concept),
      history: str(c.about.history),
      mission: str(c.about.mission),
      meaning: str(c.about.meaning),
      glossary: (Array.isArray(c.about.glossary) ? c.about.glossary : []).filter(isObj).map((g) => ({ term: str(g.term), meaning: str(g.meaning) })),
    },
    players: c.players.map((p) => ({
      ...p,
      name: str(p.name),
      nickname: str(p.nickname),
      number: str(p.number),
      position: str(p.position),
      photo: str(p.photo),
      bio: str(p.bio),
      photoX: num(p.photoX, 50, 0, 100),
      photoY: num(p.photoY, 30, 0, 100),
      photoZoom: num(p.photoZoom, 1, 1, 2.5),
      achievements: strList(p.achievements),
      nominations: strList(p.nominations).filter((id) => awardIds.has(id)),
    })),
    guests: c.guests.map((g) => ({
      ...g,
      name: str(g.name),
      nickname: str(g.nickname),
      number: str(g.number),
      position: str(g.position),
      photo: str(g.photo),
      bio: str(g.bio),
      photoX: num(g.photoX, 50, 0, 100),
      photoY: num(g.photoY, 30, 0, 100),
      photoZoom: num(g.photoZoom, 1, 1, 2.5),
      achievements: [],
      nominations: [],
    })),
    seasons: c.seasons.map((s) => ({ ...s, label: str(s.label), range: str(s.range) })),
    statDefs: finalDefs,
    stats,
    awards,
    toty,
    totyTitle: str(c.totyTitle),
    totyFormation: normalizeFormation(c.totyFormation),
    totyLabels: normalizeTotyLabels(c.totyLabels),
    messages: Object.fromEntries(
      c.players.map((p) => {
        const m: Record<string, unknown> = isObj(c.messages[p.id]) ? (c.messages[p.id] as unknown as Record<string, unknown>) : {};
        return [p.id, { headline: str(m.headline), body: str(m.body), signature: str(m.signature) }];
      }),
    ),
    closing: { headline: str(c.closing?.headline), message: str(c.closing?.message), signoff: str(c.closing?.signoff) },
    pages,
  };
}
