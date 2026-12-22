import type { StoryCtx } from '../../stories/types';
import { isLandscape } from '../../stories/types';
import type { StatDef } from '../../types';
import { StoryShell, Ph, d } from '../../components/story';
import { hasAnyStat, numericValue, statText } from '../../lib/content';
import { MAX_COLS, columnInfo, fmtValue, tableOrder, type ColumnInfo } from './compute';
import { Avatar, AwaitSeal, StTitle, oswaldLines, oswaldW, splitRange } from './parts';

/* ============================================================================
 * PAGE 4 — Four Seasons of Futbol: the league table of career values.
 * One row per player, one column per statistic (admin order). Values are
 * numbers or words, exactly as entered; an In / Out stat shows as a badge.
 * Rows follow the goals ranking only when every goals value is a number.
 * ========================================================================== */

interface Geo {
  /** table outer width */
  width: number;
  playerW: number;
  /** width of an In / Out column */
  inoutW: number;
  bodyH: number;
  maxRowH: number;
  numSizes: number[];
}

const GEO: Record<'portrait' | 'landscape', Geo> = {
  portrait: { width: 900, playerW: 270, inoutW: 118, bodyH: 790, maxRowH: 112, numSizes: [46, 44, 42, 40, 38, 36, 34, 32, 30, 28, 26] },
  landscape: { width: 1200, playerW: 318, inoutW: 140, bodyH: 656, maxRowH: 96, numSizes: [46, 44, 42, 40, 38, 36, 34, 32, 30, 28, 26] },
};
const ROW_PAD = 14;
const HEAD_FS = 20;
const HEAD_LS = 0.04;
/** leader chip: 10px padding each side + air to the neighbouring column */
const CHIP_EXTRA = 30;
const TEXT_SIZES = [30, 28, 26, 24, 22, 20, 18];
const TEXT_LS = 0.02;

/** Name size: one line when it fits at ≥24px, else at most two lines (the
 *  longest word must fit a line); CSS clamps to two lines as a safety net. */
function nameSize(name: string, w: number, maxFs: number): number {
  const n = name.trim();
  const one = Math.floor(w / (Math.max(1, n.length) * 0.575));
  if (one >= 24 || !/\s/.test(n)) return Math.max(18, Math.min(31, maxFs + 6, one));
  const word = Math.max(1, ...n.split(/\s+/).map((x) => x.length));
  const byWord = Math.floor(w / (word * 0.6));
  const byTwo = Math.floor((1.75 * w) / (n.length * 0.575));
  return Math.max(18, Math.min(28, maxFs, byWord, byTwo));
}

/** Font size + line clamp for a worded value in a cell of width w and height h. */
function textFit(text: string, w: number, h: number, cap: number): { fs: number; lines: number } {
  for (const fs of TEXT_SIZES) {
    if (fs > cap) continue;
    const lines = oswaldLines(text, fs, w * 0.94, TEXT_LS);
    if (lines <= 3 && lines * fs * 1.08 <= h) return { fs, lines };
  }
  return { fs: TEXT_SIZES[TEXT_SIZES.length - 1], lines: 3 };
}

function LeagueTable({ ctx, cols, delay }: { ctx: StoryCtx; cols: ColumnInfo[]; delay: number }) {
  const c = ctx.content;
  const g = GEO[isLandscape(ctx) ? 'landscape' : 'portrait'];
  const { ids } = tableOrder(c);
  const players = ids.map((id) => c.players.find((p) => p.id === id)!).filter(Boolean);
  const any = hasAnyStat(c);

  // column widths: In / Out columns are narrow, the rest share what is left
  const statW = g.width - ROW_PAD * 2 - g.playerW;
  const nIo = cols.filter((x) => x.def.kind === 'inout').length;
  const nRest = cols.length - nIo;
  const ioW = nRest ? Math.min(g.inoutW, statW / Math.max(1, cols.length)) : statW / Math.max(1, nIo);
  const restW = nRest ? (statW - nIo * ioW) / nRest : 0;
  const widths = cols.map((x) => (x.def.kind === 'inout' ? ioW : restW));

  const n = players.length || 1;
  const rowH = Math.min(g.maxRowH, Math.floor(g.bodyH / n));
  const av = Math.max(34, Math.min(60, rowH - 30));
  const textW = g.playerW - av - 14 - 14;
  // two name lines + the meta line must fit the row
  const nameMax = Math.floor((rowH - 12 - 26) / 2.2);

  // ONE size for every number in the table: the largest at which each fits its column (with the leader chip)
  const numCap = Math.floor(rowH * 0.48);
  const numSize =
    g.numSizes.find(
      (fs) =>
        fs <= numCap &&
        cols.every((col, ci) =>
          players.every((p) => {
            const t = statText(c, p.id, col.def.id);
            return col.def.kind === 'inout' || numericValue(t) === null || oswaldW(fmtValue(t), fs, 0, true) + CHIP_EXTRA <= widths[ci];
          }),
        ),
    ) ?? 24;
  const textCap = Math.min(30, numSize - 4);

  // headers: full labels when every one sets in ≤ 2 lines, else the short forms
  const label = (def: StatDef) => def.label.trim() || def.short.trim() || 'Stat';
  const short = (def: StatDef) => def.short.trim() || def.label.trim() || 'Stat';
  const fullFits = cols.every((col, i) => oswaldLines(label(col.def), HEAD_FS, widths[i] - 8, HEAD_LS) <= 2);
  const heads = cols.map((col) => (fullFits ? label(col.def) : short(col.def)));
  const headSize = heads.map((h, i) => {
    const longest = Math.max(0, ...h.split(/\s+/).map((wd) => oswaldW(wd, HEAD_FS, HEAD_LS)));
    return longest <= widths[i] - 8 ? HEAD_FS : Math.max(15, Math.floor((HEAD_FS * (widths[i] - 8)) / longest));
  });

  const grid = { gridTemplateColumns: `${g.playerW}px ${widths.map((w) => `${w.toFixed(1)}px`).join(' ')}` };
  const totalSize = (s: string, w: number) => [36, 34, 32, 30, 28, 26, 24, 22].find((fs) => oswaldW(s, fs, 0, true) <= w - 14) ?? 20;

  return (
    <div className="st-lt anim-in" style={{ ...d(delay), width: g.width }}>
      <div className="st-lt__head" style={grid}>
        <span className="st-lt__hc st-lt__hc--l">Player</span>
        {cols.map((col, i) => (
          <span className="st-lt__hc" key={col.def.id} style={{ fontSize: headSize[i] }}>
            {heads[i]}
          </span>
        ))}
      </div>

      <div className="st-lt__body">
        {players.map((p, ri) => {
          const meta = [p.number ? `No. ${p.number}` : '', p.position].filter(Boolean).join(' · ');
          return (
            <div className={`st-lt__row ${ri % 2 ? 'is-alt' : ''}`} key={p.id} style={{ ...grid, height: rowH, ...d(delay + 80 + ri * 70) }}>
              <span className="st-lt__player">
                <Avatar player={p} size={av} />
                <span className="st-lt__pname">
                  <b className={p.name.trim() ? '' : 'ph'} style={{ fontSize: nameSize(p.name || 'Player TBA', textW, nameMax) }}>
                    {p.name.trim() || 'Player TBA'}
                  </b>
                  <Ph className="st-lt__meta" value={meta} fallback="Position TBA" />
                </span>
              </span>
              {cols.map((col, ci) => {
                const t = statText(c, p.id, col.def.id);
                if (!t)
                  return (
                    <span className="st-lt__cell is-null" key={col.def.id}>
                      <em style={{ fontSize: Math.min(34, numSize) }}>—</em>
                    </span>
                  );
                if (col.def.kind === 'inout')
                  return (
                    <span className="st-lt__cell" key={col.def.id}>
                      <span className={`st-io st-io--${t === 'In' ? 'in' : 'out'}`}>{t}</span>
                    </span>
                  );
                if (numericValue(t) !== null) {
                  const lead = col.leaders.includes(p.id);
                  return (
                    <span className={`st-lt__cell ${lead ? 'is-lead' : ''}`} key={col.def.id}>
                      <em style={{ fontSize: numSize }}>{fmtValue(t)}</em>
                    </span>
                  );
                }
                const f = textFit(t, widths[ci] - 16, rowH - 14, textCap);
                return (
                  <span className="st-lt__cell is-text" key={col.def.id}>
                    <em style={{ fontSize: f.fs, WebkitLineClamp: f.lines }}>{t}</em>
                  </span>
                );
              })}
            </div>
          );
        })}
        {!any && <AwaitSeal className="st-lt__await" sub="Career statistics will be entered by the league office" style={{ left: `calc(${g.playerW + ROW_PAD}px + (100% - ${g.playerW + ROW_PAD}px) / 2)` }} />}
      </div>

      <div className="st-lt__total" style={grid}>
        <span className="st-lt__tl">Squad Total</span>
        {cols.map((col, i) => {
          if (col.def.kind === 'inout') {
            const [ins, outs] = col.total ? col.total.split(' · ') : [];
            return (
              <span className={`st-lt__tv st-lt__tv--io ${col.total ? '' : 'is-null'}`} key={col.def.id}>
                {col.total ? (
                  <>
                    <small>{ins}</small>
                    <small>{outs}</small>
                  </>
                ) : (
                  <em>—</em>
                )}
              </span>
            );
          }
          if (!col.entered)
            return (
              <span className="st-lt__tv is-null" key={col.def.id}>
                <em>—</em>
              </span>
            );
          return (
            <span className="st-lt__tv" key={col.def.id}>
              {col.total ? (
                <em className="gold-text" style={{ fontSize: totalSize(col.total, widths[i]) }}>
                  {col.total}
                </em>
              ) : (
                <i className="st-lt__tdia" aria-hidden />
              )}
            </span>
          );
        })}
      </div>
    </div>
  );
}

function Legend({ delay, ranked }: { delay: number; ranked: StatDef | null }) {
  const by = ranked ? (ranked.label.trim().length <= 18 ? ranked.label.trim() : ranked.short.trim() || ranked.label.trim()) : '';
  return (
    <div className="st-legend anim-fade" style={d(delay)}>
      <span>
        <i className="st-legend__chip" /> Column leader
      </span>
      <span>
        <i className="st-legend__dash">—</i> Not yet entered
      </span>
      <span>{by ? `Ranked by ${by}` : 'Squad order'}</span>
    </div>
  );
}

function Timeline({ ctx, delay }: { ctx: StoryCtx; delay: number }) {
  const land = isLandscape(ctx);
  return (
    <div className="st-tl anim-fade" style={d(delay)}>
      <div className="st-tl__line" />
      {ctx.content.seasons.map((s, i) => {
        const [a, b] = splitRange(s.range);
        return (
          <div className="st-tl__item" key={s.id}>
            <div className="st-tl__s">S{i + 1}</div>
            <div className="st-tl__dot" />
            <div className="st-tl__r">
              {a}
              {b && (land ? ' – ' : <br />)}
              {b}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function OverviewStory({ ctx }: { ctx: StoryCtx }) {
  const c = ctx.content;
  const land = isLandscape(ctx);
  const cols = c.statDefs.slice(0, MAX_COLS[land ? 'landscape' : 'portrait']).map((def) => columnInfo(c, def));
  const { ranked } = tableOrder(c);

  if (land)
    return (
      <StoryShell ctx={ctx} section="stats" background="carpet" beams className="st-ov st-ov--land">
        <div className="st-ovl">
          <aside className="st-ovl__aside">
            <div className="st-ovl__kicker anim-fade">
              <i /> Official League Table
            </div>
            <h1 className="st-ovl__title display gold-text anim-in" style={d(120)}>
              Four
              <br />
              Seasons
            </h1>
            <div className="st-ovl__italic display-i anim-in" style={d(240)}>
              of Futbol
            </div>
            <div className="st-ovl__sub anim-fade" style={d(320)}>
              Career totals · all four seasons
            </div>
            <Timeline ctx={ctx} delay={380} />
            <Legend delay={1100} ranked={ranked} />
          </aside>
          <LeagueTable ctx={ctx} cols={cols} delay={420} />
        </div>
      </StoryShell>
    );

  return (
    <StoryShell ctx={ctx} section="stats" background="carpet" beams className="st-ov">
      <StTitle kicker="Official League Table · Career Totals" title="Four Seasons" italic="of Futbol" />
      <Timeline ctx={ctx} delay={380} />
      <LeagueTable ctx={ctx} cols={cols} delay={480} />
      <Legend delay={1100} ranked={ranked} />
    </StoryShell>
  );
}
