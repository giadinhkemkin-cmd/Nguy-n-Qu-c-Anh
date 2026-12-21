import type { StoryCtx } from '../../stories/types';
import { StoryShell, Ph, d } from '../../components/story';
import { careerLeader, careerValue, fmt, hasAnyStats, isLeader, leagueTotal, pickStats, type Num } from './compute';
import { Avatar, AwaitSeal, StTitle, seasonSpan, splitRange, tier } from './parts';

export const OVERVIEW_STATS = ['goals', 'official', 'situationships', 'transfers', 'assists', 'injuryDays'];

const numSize = (s: string) => tier(s.length, [[2, 46], [3, 42], [4, 34], [5, 28]], 24);

export function OverviewStory({ ctx }: { ctx: StoryCtx }) {
  const c = ctx.content;
  const cols = pickStats(c.statDefs, OVERVIEW_STATS, 6);
  const any = hasAnyStats(c);
  const leaders = cols.map((def) => careerLeader(c, def));

  // League table order: by career value of the first column (entered data only),
  // players without data keep roster order at the bottom.
  const rows = c.players.map((p, i) => ({ p, i, vals: cols.map((def) => careerValue(c, p.id, def)) as Num[] }));
  const key = (r: (typeof rows)[number]) => r.vals[0] ?? null;
  rows.sort((a, b) => {
    const av = key(a);
    const bv = key(b);
    if (av === null && bv === null) return a.i - b.i;
    if (av === null) return 1;
    if (bv === null) return -1;
    return bv - av || a.i - b.i;
  });
  const ranks = rows.map((r) => {
    const v = key(r);
    if (v === null) return null;
    return rows.filter((o) => key(o) !== null && (key(o) as number) > v).length + 1;
  });

  const n = rows.length || 1;
  const rowH = Math.min(112, Math.floor(790 / n));
  // Stat columns share the remaining width in proportion to their header's
  // longest word, so 20px headers fit without breaking words (minmax(0,…):
  // content can never widen a column).
  const heads = cols.map((def) => (def.short || def.label).trim());
  const longest = heads.map((h) => Math.max(1, ...h.split(/\s+/).map((w) => w.length)));
  const weights = longest.map((l) => Math.max(7, l + 1));
  const wSum = weights.reduce((a, b) => a + b, 0) || 1;
  const statW = 900 - 28 - 54 - 270; // safe width − row padding − rank − player
  const headSize = (i: number) => Math.max(16, Math.min(20, Math.floor(((statW * weights[i]) / wSum - 6) / (longest[i] * 0.52))));
  const grid = { gridTemplateColumns: `54px 270px ${weights.map((w) => `minmax(0, ${w}fr)`).join(' ') || '1fr'}` };
  const seasons = c.seasons;
  const span = seasonSpan(seasons.map((s) => s.range));

  return (
    <StoryShell ctx={ctx} section="stats" background="carpet" beams>
      <StTitle kicker="Official League Table · Career Totals" title="Four Seasons" italic="of Romance" />

      {/* season timeline */}
      <div className="st-tl anim-fade" style={d(380)}>
        <div className="st-tl__line" />
        {seasons.map((s, i) => {
          const [a, b] = splitRange(s.range);
          return (
            <div className="st-tl__item" key={s.id}>
              <div className="st-tl__s">S{i + 1}</div>
              <div className="st-tl__dot" />
              <div className="st-tl__r">
                {a}
                {b && <br />}
                {b}
              </div>
            </div>
          );
        })}
      </div>

      {/* league table */}
      <div className="st-lt anim-in" style={d(480)}>
        <div className="st-lt__head" style={grid}>
          <span className="st-lt__hc st-lt__hc--l">#</span>
          <span className="st-lt__hc st-lt__hc--l">Player</span>
          {cols.map((def, i) => (
            <span className="st-lt__hc" key={def.id} style={{ fontSize: headSize(i) }}>
              {heads[i]}
            </span>
          ))}
        </div>

        <div className="st-lt__body">
          {rows.map((r, ri) => {
            const p = r.p;
            const nameLen = p.name.length;
            const nameSize = tier(nameLen, [[10, 31], [13, 28], [16, 24]], 21);
            const meta = [p.number ? `No. ${p.number}` : '', p.position].filter(Boolean).join(' · ');
            return (
              <div className={`st-lt__row ${ri % 2 ? 'is-alt' : ''}`} key={p.id} style={{ ...grid, height: rowH, ...d(560 + ri * 70) }}>
                <span className={`st-lt__rank ${ranks[ri] === null ? 'is-none' : ''}`}>{ranks[ri] === null ? <i /> : ranks[ri]}</span>
                <span className="st-lt__player">
                  <Avatar player={p} size={Math.min(70, rowH - 26)} />
                  <span className="st-lt__pname">
                    <b style={{ fontSize: nameSize }}>{p.name}</b>
                    <Ph className="st-lt__meta" value={meta} fallback="Position TBA" />
                  </span>
                </span>
                {cols.map((def, ci) => {
                  const v = r.vals[ci];
                  const s = fmt(v);
                  const lead = isLeader(leaders[ci], p.id);
                  return (
                    <span className={`st-lt__cell ${lead ? 'is-lead' : ''} ${v === null ? 'is-null' : ''}`} key={def.id}>
                      <em style={{ fontSize: v === null ? 34 : numSize(s) }}>{s}</em>
                    </span>
                  );
                })}
              </div>
            );
          })}
          {!any && <AwaitSeal className="st-lt__await" sub="Career statistics will be entered by the league office" />}
        </div>

        <div className="st-lt__total" style={grid}>
          <span className="st-lt__tl">League Total</span>
          {cols.map((def) => {
            const t = leagueTotal(c, def);
            const s = fmt(t);
            return (
              <span className={`st-lt__tv ${t === null ? 'is-null' : ''}`} key={def.id}>
                <em className={t === null ? '' : 'gold-text'} style={{ fontSize: t === null ? 30 : Math.min(36, numSize(s)) }}>
                  {s}
                </em>
                {def.aggregate === 'max' && <small>record</small>}
              </span>
            );
          })}
        </div>
      </div>

      <div className="st-legend anim-fade" style={d(1100)}>
        <span>
          <i className="st-legend__chip" /> Column leader
        </span>
        <span>
          <i className="st-legend__dash">—</i> Not yet entered
        </span>
        <span>{seasons.length} seasons{span ? ` · ${span}` : ''}</span>
      </div>
    </StoryShell>
  );
}
