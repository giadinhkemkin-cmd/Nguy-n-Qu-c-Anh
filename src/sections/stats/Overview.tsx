import type { StoryCtx } from '../../stories/types';
import type { StatDef } from '../../types';
import { StoryShell, Ph, d } from '../../components/story';
import { careerLeader, careerValue, fmt, hasAnyStats, isLeader, leagueTotal, primaryStat, tablePages, type Num } from './compute';
import { Avatar, AwaitSeal, StTitle, oswaldW, seasonSpan, splitRange } from './parts';

/* League table geometry (px). The table is 900 wide with 14px row padding. */
const INNER_W = 900 - 28;
const RANK_W = 48;
const PLAYER_W = 256;
const STAT_W = INNER_W - RANK_W - PLAYER_W;
const HEAD_FS = 20;
const HEAD_LS = 0.04;
/** leader chip: 10px padding each side + ≥10px air to the neighbouring column */
const CHIP_EXTRA = 30;
const BODY_SIZES = [46, 44, 42, 40, 38, 36, 34, 32, 30, 28, 26];
const TOTAL_SIZES = [36, 34, 32, 30, 28, 26, 24];

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const longestWordW = (h: string, fs: number) => Math.max(0, ...h.split(/\s+/).map((w) => oswaldW(w, fs, HEAD_LS)));

/**
 * Column widths and ONE body font size for the whole table: the largest size
 * at which every entered value (plus chip padding) and every header word fits.
 * Columns get what they need, the rest of the width is shared equally — so a
 * 4-digit column widens instead of its numbers shrinking.
 */
function layoutTable(heads: string[], cells: string[][], totals: string[]) {
  const headNeed = heads.map((h) => longestWordW(h, HEAD_FS) + 10);
  const valNeed = (i: number, fs: number) => Math.max(0, ...cells[i].filter((s) => s !== '—').map((s) => oswaldW(s, fs, 0, true))) + CHIP_EXTRA;
  let body = BODY_SIZES[BODY_SIZES.length - 1];
  let need = heads.map((_, i) => Math.max(headNeed[i], valNeed(i, body)));
  for (const fs of BODY_SIZES) {
    const n = heads.map((_, i) => Math.max(headNeed[i], valNeed(i, fs)));
    if (sum(n) <= STAT_W) {
      body = fs;
      need = n;
      break;
    }
  }
  const total = sum(need);
  const widths = total <= STAT_W ? need.map((w) => w + (STAT_W - total) / Math.max(1, need.length)) : need.map((w) => (w * STAT_W) / total);
  // headers stay at 20px unless an admin-entered word is wider than its column
  const headSize = heads.map((h, i) => {
    const w = longestWordW(h, HEAD_FS);
    return w <= widths[i] - 6 ? HEAD_FS : Math.max(16, Math.floor((HEAD_FS * (widths[i] - 6)) / w));
  });
  const totalSize = TOTAL_SIZES.find((fs) => totals.every((s, i) => s === '—' || oswaldW(s, fs, 0, true) <= widths[i] - 12)) ?? TOTAL_SIZES[TOTAL_SIZES.length - 1];
  return { widths, body, headSize, totalSize };
}

/** Lines a header needs when wrapped at spaces into `w` px at 20px. */
function headLines(h: string, w: number): number {
  let lines = 1;
  let cur = 0;
  for (const word of h.split(/\s+/)) {
    const ww = oswaldW(word, HEAD_FS, HEAD_LS);
    const sp = oswaldW(' ', HEAD_FS, HEAD_LS);
    if (cur && cur + sp + ww > w) {
      lines++;
      cur = ww;
    } else cur = cur ? cur + sp + ww : ww;
  }
  return lines;
}

/** Name size: one line when it fits at ≥24px, else two lines sized by the longest word. */
function nameSize(name: string, w: number): number {
  const one = Math.floor(w / (Math.max(1, name.length) * 0.575));
  if (one >= 24 || !/\s/.test(name.trim())) return Math.max(20, Math.min(31, one));
  const word = Math.max(1, ...name.trim().split(/\s+/).map((x) => x.length));
  return Math.max(20, Math.min(28, Math.floor(w / (word * 0.6))));
}

/** The league table of career totals for the given stat columns (rows ranked by the headline stat). */
function LeagueTable({ ctx, cols, delay, bodyH = 790, maxRowH = 112 }: { ctx: StoryCtx; cols: StatDef[]; delay: number; bodyH?: number; maxRowH?: number }) {
  const c = ctx.content;
  const any = hasAnyStats(c);
  const rankDef = primaryStat(c.statDefs);
  const leaders = cols.map((def) => careerLeader(c, def));

  // Order: by career value of the headline stat (entered data only); players
  // without data keep roster order at the bottom. Same order on every page.
  const rows = c.players.map((p, i) => ({ p, i, key: rankDef ? careerValue(c, p.id, rankDef) : null, vals: cols.map((def) => careerValue(c, p.id, def)) as Num[] }));
  rows.sort((a, b) => {
    if (a.key === null && b.key === null) return a.i - b.i;
    if (a.key === null) return 1;
    if (b.key === null) return -1;
    return b.key - a.key || a.i - b.i;
  });
  const ranks = rows.map((r) => (r.key === null ? null : rows.filter((o) => o.key !== null && o.key > (r.key as number)).length + 1));

  const n = rows.length || 1;
  const rowH = Math.min(maxRowH, Math.floor(bodyH / n));
  const av = Math.max(34, Math.min(60, rowH - 30));
  const textW = PLAYER_W - av - 14 - 14;
  const totals = cols.map((def) => leagueTotal(c, def));
  const cells = cols.map((_, ci) => rows.map((r) => fmt(r.vals[ci])));
  // full labels when they set in ≤ 2 header lines at 20px (few columns), else the short forms
  const shortHeads = cols.map((def) => (def.short || def.label).trim());
  const fullHeads = cols.map((def) => def.label.trim() || shortHeads[cols.indexOf(def)]);
  const F = layoutTable(fullHeads, cells, totals.map(fmt));
  const fullFits = F.body >= 40 && fullHeads.every((h, i) => F.headSize[i] === HEAD_FS && headLines(h, F.widths[i] - 6) <= 2);
  const heads = fullFits ? fullHeads : shortHeads;
  const L = fullFits ? F : layoutTable(shortHeads, cells, totals.map(fmt));
  const grid = { gridTemplateColumns: `${RANK_W}px ${PLAYER_W}px ${L.widths.map((w) => `${w.toFixed(1)}px`).join(' ')}` };

  return (
    <div className="st-lt anim-in" style={d(delay)}>
      <div className="st-lt__head" style={grid}>
        <span className="st-lt__hc st-lt__hc--l">#</span>
        <span className="st-lt__hc st-lt__hc--l">Player</span>
        {cols.map((def, i) => (
          <span className="st-lt__hc" key={def.id} style={{ fontSize: L.headSize[i] }}>
            {heads[i]}
          </span>
        ))}
      </div>

      <div className="st-lt__body">
        {rows.map((r, ri) => {
          const p = r.p;
          const meta = [p.number ? `No. ${p.number}` : '', p.position].filter(Boolean).join(' · ');
          return (
            <div className={`st-lt__row ${ri % 2 ? 'is-alt' : ''}`} key={p.id} style={{ ...grid, height: rowH, ...d(delay + 80 + ri * 70) }}>
              <span className={`st-lt__rank ${ranks[ri] === null ? 'is-none' : ''}`}>{ranks[ri] === null ? <i /> : ranks[ri]}</span>
              <span className="st-lt__player">
                <Avatar player={p} size={av} />
                <span className="st-lt__pname">
                  <b style={{ fontSize: nameSize(p.name, textW) }}>{p.name}</b>
                  <Ph className="st-lt__meta" value={meta} fallback="Position TBA" />
                </span>
              </span>
              {cols.map((def, ci) => {
                const v = r.vals[ci];
                const lead = isLeader(leaders[ci], p.id);
                return (
                  <span className={`st-lt__cell ${lead ? 'is-lead' : ''} ${v === null ? 'is-null' : ''}`} key={def.id}>
                    <em style={{ fontSize: v === null ? Math.min(34, L.body) : L.body }}>{fmt(v)}</em>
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
        {cols.map((def, i) => {
          const t = totals[i];
          return (
            <span className={`st-lt__tv ${t === null ? 'is-null' : ''}`} key={def.id}>
              <em className={t === null ? '' : 'gold-text'} style={{ fontSize: t === null ? 30 : L.totalSize }}>
                {fmt(t)}
              </em>
              {def.aggregate === 'max' && <small>record</small>}
            </span>
          );
        })}
      </div>
    </div>
  );
}

function Legend({ ctx, delay }: { ctx: StoryCtx; delay: number }) {
  const rankDef = primaryStat(ctx.content.statDefs);
  const by = rankDef ? (rankDef.label.length <= 16 ? rankDef.label : rankDef.short || rankDef.label) : '';
  return (
    <div className="st-legend anim-fade" style={d(delay)}>
      <span>
        <i className="st-legend__chip" /> Column leader
      </span>
      <span>
        <i className="st-legend__dash">—</i> Not yet entered
      </span>
      {by && <span>Ranked by {by}</span>}
    </div>
  );
}

export function OverviewStory({ ctx }: { ctx: StoryCtx }) {
  const c = ctx.content;
  const cols = tablePages(c.statDefs)[0];
  const seasons = c.seasons;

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

      <LeagueTable ctx={ctx} cols={cols} delay={480} />
      <Legend ctx={ctx} delay={1100} />
    </StoryShell>
  );
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

/** League table continued: every stat that is not on the main table (custom stats included), 6 per page. */
export function LedgerStory({ ctx, page }: { ctx: StoryCtx; page: number }) {
  const c = ctx.content;
  const pages = tablePages(c.statDefs);
  const cols = pages[page] ?? [];
  const span = seasonSpan(c.seasons.map((s) => s.range));
  const part = ROMAN[page] ?? String(page + 1);

  return (
    <StoryShell ctx={ctx} section="stats" background="carpet" beams>
      <StTitle kicker={`League Table · Career Totals · Part ${part}`} title="The Ledger" italic="every other statistic" />
      <div className="st-led__sub anim-fade" style={d(360)}>
        {c.seasons.length} seasons{span ? ` · ${span}` : ''}
      </div>
      {cols.length ? <LeagueTable ctx={ctx} cols={cols} delay={440} bodyH={900} maxRowH={124} /> : <AwaitSeal className="st-led__await" title="No further statistics" />}
      <Legend ctx={ctx} delay={1060} />
    </StoryShell>
  );
}

