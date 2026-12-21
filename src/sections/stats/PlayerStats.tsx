import React from 'react';
import type { StoryCtx } from '../../stories/types';
import type { Player } from '../../types';
import { StoryShell, Ph, PlayerPhoto, d } from '../../components/story';
import {
  careerLeader,
  careerValue,
  fmt,
  isLeader,
  maxSeasonValue,
  pickStats,
  primaryStat,
  seasonLeader,
  seasonValues,
  seasonsWithData,
  shortRange,
  statValue,
  type Num,
} from './compute';
import { AwaitSeal, Star, oswaldW, seasonYears, tier } from './parts';
import type { StatDef } from '../../types';

const HERO = ['goals', 'official', 'longestInjury', 'transfers'];

export function PlayerStatsStory({ ctx, player }: { ctx: StoryCtx; player: Player }) {
  const c = ctx.content;
  const p = player;
  const defs = c.statDefs;
  const heroes = pickStats(defs, HERO, 4);
  const chartDef = primaryStat(defs);
  const years = seasonYears(c.seasons.map((s) => s.range));
  const played = seasonsWithData(c, p.id);
  const nameSize = tier(p.name.length, [[9, 84], [12, 74], [15, 62], [19, 52]], 44);

  // table row height tiers (default 9 rows, admin may add custom stats)
  const nRows = Math.max(defs.length, 1);
  // many custom stats: a compact (bars-only) chart frees 120px for the table
  const chartH = nRows > 13 ? 180 : 300;
  // few stats → taller, larger rows (fills the card); many → compact tiers
  const rowH = Math.max(28, Math.min(70, Math.floor((472 + 300 - chartH) / nRows)));
  const valSize = rowH >= 62 ? 36 : rowH >= 54 ? 32 : rowH >= 48 ? 30 : rowH >= 42 ? 27 : rowH >= 36 ? 24 : 20;
  const labSize = rowH >= 62 ? 29 : rowH >= 54 ? 27 : rowH >= 48 ? 25 : rowH >= 42 ? 23 : 21;
  const tableGrid = { gridTemplateColumns: '1fr repeat(4, 100px) 148px' };

  return (
    <StoryShell ctx={ctx} section="stats" background="spotlight" beams>
      {/* ---------- header ---------- */}
      <div className="st-ph">
        <div className="st-ph__num" aria-hidden>
          {p.number || ''}
        </div>
        <div className="st-ph__photo anim-zoom">
          <PlayerPhoto player={p} initialsSize={92} />
          <span className="st-ph__shine" />
        </div>
        <div className="st-ph__id">
          <div className="st-ph__k anim-fade" style={d(100)}>
            Career Statistics{years ? ` · ${years}` : ''}
          </div>
          <h1 className="st-ph__name display anim-in" style={{ fontSize: nameSize, ...d(160) }}>
            {p.name}
          </h1>
          <Ph className="st-ph__nick display-i anim-in" value={p.nickname ? `“${p.nickname}”` : ''} fallback="Nickname to be announced" style={d(240)} />
          <div className="st-ph__tags anim-in" style={d(320)}>
            <span className="st-ph__tag">
              <small>No.</small>
              <Ph value={p.number} fallback="—" />
            </span>
            <span className="st-ph__tag st-ph__tag--pos">
              <Ph value={p.position} fallback="Position TBA" />
            </span>
            {/* gold only once seasons are entered — "0/4" is not an achievement */}
            {played.length ? (
              <span className="st-ph__tag st-ph__tag--gold">
                {played.length}/{c.seasons.length} <small>seasons</small>
              </span>
            ) : (
              <span className="st-ph__tag">
                <span className="ph">—/{c.seasons.length}</span> <small>seasons</small>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ---------- hero numbers ---------- */}
      <div className="st-hero">
        {heroes.map((def, i) => {
          const v = careerValue(c, p.id, def);
          const s = fmt(v);
          const lead = isLeader(careerLeader(c, def), p.id);
          return (
            <div className={`st-hero__t ${i === 0 ? 'is-main' : ''} anim-in`} key={def.id} style={d(380 + i * 90)}>
              <div className="st-hero__l" style={{ fontSize: heroLabelSize(heroLabel(def)) }}>
                {heroLabel(def)}
              </div>
              <div className="st-hero__vrow">
                <span className={`st-hero__v ${v === null ? 'is-null' : ''}`} style={{ fontSize: v === null ? 70 : tier(s.length + (def.unit ? 1 : 0), [[2, 92], [3, 80], [4, 64], [5, 52]], 42) }}>
                  {s}
                </span>
                {def.unit && v !== null && <small className="st-hero__unit">{def.unit}</small>}
              </div>
              <div className="st-hero__u">
                {lead ? (
                  <>
                    <Star size={15} /> League best
                  </>
                ) : def.aggregate === 'max' ? (
                  'Best season'
                ) : (
                  'Career total'
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* ---------- career progress chart ---------- */}
      {chartDef && <ProgressChart ctx={ctx} player={p} def={chartDef} H={chartH} />}

      {/* ---------- per-season table ---------- */}
      <div className="st-tb anim-fade" style={d(700)}>
        <div className="st-tb__career" />
        <div className="st-tb__head" style={tableGrid}>
          <span className="st-tb__hl">Statistic</span>
          {c.seasons.map((s, i) => (
            <span className="st-tb__hs" key={s.id}>
              S{i + 1}
              <small>{shortRange(s, i)}</small>
            </span>
          ))}
          <span className="st-tb__hc">Career</span>
        </div>
        {defs.map((def, ri) => {
          const career = careerValue(c, p.id, def);
          const cap = [def.unit, def.aggregate === 'max' ? 'max' : ''].filter(Boolean).join(' · ');
          // fit label + caption in the label column (336px): Inter ≈ .48em/char (measured), caption = 20px Oswald
          const capW = cap ? oswaldW(cap, 20, 0.08) + 10 : 0;
          const ls = Math.max(20, Math.min(labSize, Math.floor((334 - capW) / (Math.max(def.label.length, 1) * 0.48))));
          return (
            <div className={`st-tb__row ${ri % 2 ? 'is-alt' : ''}`} key={def.id} style={{ ...tableGrid, height: rowH }}>
              <span className="st-tb__lab">
                <span style={{ fontSize: ls }}>{def.label}</span>
                {cap && <small>{cap}</small>}
              </span>
              {c.seasons.map((s) => {
                const v = statValue(c, p.id, s.id, def.id);
                const lead = isLeader(seasonLeader(c, s.id, def.id), p.id);
                return (
                  <span className={`st-tb__v ${v === null ? 'is-null' : ''} ${lead ? 'is-lead' : ''}`} key={s.id} style={{ fontSize: valSize }}>
                    {fmt(v)}
                  </span>
                );
              })}
              <span className={`st-tb__c ${career === null ? 'is-null' : ''}`} style={{ fontSize: valSize + 4 }}>
                <span className={career === null ? '' : 'gold-text'}>{fmt(career)}</span>
              </span>
            </div>
          );
        })}
        <div className="st-tb__foot">
          <span>
            <i className="st-tb__dot" /> League best that season
          </span>
          <span>— Not yet entered</span>
          <span>Career = all seasons</span>
        </div>
      </div>
    </StoryShell>
  );
}

/** Hero tile label: the full label when it sets in two short lines, else the short form. */
function heroLabel(def: StatDef): string {
  const full = def.label.trim();
  const words = full.split(/\s+/);
  if (full.length <= 24 && words.every((w) => w.length <= 13) && words.length <= 3) return full;
  return (def.short || full).trim();
}
const heroLabelSize = (t: string) => tier(Math.max(...t.split(/\s+/).map((w) => w.length)), [[11, 21]], 20);

/* Career-progress graphic, hand-drawn SVG in two lanes: the upper lane is the
 * running career total (line + area), the lower lane the per-season bars. Bars
 * share the league's best season and the line the league's best career, so
 * every player card is on the same honest scale. */
function ProgressChart({ ctx, player, def, H }: { ctx: StoryCtx; player: Player; def: StatDef; H: number }) {
  const c = ctx.content;
  const statId = def.id;
  const label = def.label;
  // 'sum' stats: running career total. 'max' stats: running best (never a sum of maxima).
  const isMax = def.aggregate === 'max';
  const fold = (acc: number, v: number) => (isMax ? Math.max(acc, v) : acc + v);
  const uid = React.useId().replace(/:/g, '');
  const W = 900;
  // compact (H < 300): bars only — no room for the running-total lane
  const compact = H < 300;
  const base = H - 46; // bar baseline
  const barMax = compact ? base - 52 : 92;
  const divY = base - barMax - 52;
  const lTop = 44;
  const lBot = divY - 18;
  const vals = seasonValues(c, player.id, statId);
  const has = vals.some((v) => v !== null);
  const maxSeason = maxSeasonValue(c, statId) ?? 0;
  const maxCareer = Math.max(
    0,
    ...c.players.map((p) => seasonValues(c, p.id, statId).reduce<number>((a, v) => (v === null ? a : fold(a, v)), 0)),
  );
  const nS = c.seasons.length || 1;
  const slot = W / nS;
  const bw = Math.min(110, slot * 0.5);
  const xc = (i: number) => slot * i + slot / 2;

  let run: number | null = null;
  const pts: { x: number; y: number; v: number }[] = [];
  vals.forEach((v: Num, i) => {
    if (v === null) return;
    run = run === null ? v : fold(run, v);
    pts.push({ x: xc(i), y: maxCareer > 0 ? lBot - (run / maxCareer) * (lBot - lTop) : lBot, v: run });
  });
  const line = pts.map((pt, i) => `${i ? 'L' : 'M'}${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(' ');
  const area = pts.length > 1 ? `${line} L${pts[pts.length - 1].x.toFixed(1)} ${lBot} L${pts[0].x.toFixed(1)} ${lBot} Z` : '';

  return (
    <div className="st-ch anim-fade" style={d(560)}>
      <div className="st-ch__head">
        <span className="st-ch__k">Career Progress · {label}</span>
        <span className="st-ch__leg">
          {!compact && (
            <>
              <i className="st-ch__ll" /> {isMax ? 'best so far' : 'running total'}
            </>
          )}
          <i className="st-ch__lb" /> per season
        </span>
      </div>
      <div className="st-ch__plot" style={{ height: H }}>
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden>
          <defs>
            <linearGradient id={`bar${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff4c6" />
              <stop offset=".35" stopColor="#e6c260" />
              <stop offset="1" stopColor="#7a5716" />
            </linearGradient>
            <linearGradient id={`area${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#d3223f" stopOpacity=".5" />
              <stop offset="1" stopColor="#d3223f" stopOpacity="0" />
            </linearGradient>
          </defs>
          {/* column guides */}
          {c.seasons.map((s, i) => (
            <line key={s.id} x1={xc(i)} x2={xc(i)} y1={compact ? 10 : lTop - 20} y2={base} stroke="rgba(224,183,90,.12)" strokeWidth={1.5} strokeDasharray="3 7" />
          ))}
          {/* lane guides */}
          {!compact && <line x1={0} x2={W} y1={lBot} y2={lBot} stroke="rgba(235,166,173,.22)" strokeWidth={1.5} />}
          {!compact && <line x1={0} x2={W} y1={divY} y2={divY} stroke="rgba(224,183,90,.1)" strokeWidth={1} strokeDasharray="4 8" />}
          <line x1={0} x2={W} y1={base} y2={base} stroke="rgba(224,183,90,.6)" strokeWidth={2} />
          {/* running total */}
          {!compact && area && <path d={area} fill={`url(#area${uid})`} />}
          {!compact && pts.length > 1 && <path d={line} fill="none" stroke="#eba6ad" strokeWidth={3.5} strokeLinejoin="round" strokeLinecap="round" />}
          {!compact && pts.map((pt, i) => {
            const lastPt = i === pts.length - 1;
            return (
              <g key={i}>
                <circle cx={pt.x} cy={pt.y} r={lastPt ? 10 : 7} fill="#170e1a" stroke={lastPt ? '#f6dc8a' : '#eba6ad'} strokeWidth={3.5} />
                <text x={pt.x} y={pt.y - 20} textAnchor="middle" className={lastPt ? 'st-ch__cv st-ch__cv--last' : 'st-ch__cv'}>
                  {fmt(pt.v)}
                </text>
              </g>
            );
          })}
          {/* season bars */}
          {vals.map((v, i) => {
            const x = xc(i) - bw / 2;
            if (v === null) {
              return (
                <g key={i}>
                  <rect x={x} y={base - 46} width={bw} height={46} rx={8} fill="rgba(247,238,220,.03)" stroke="rgba(224,183,90,.32)" strokeWidth={2} strokeDasharray="6 6" />
                  {/* per-bar "—" only next to real bars; an all-empty chart carries the Awaiting seal instead */}
                  {has && (
                    <text x={xc(i)} y={base - 60} textAnchor="middle" className="st-ch__nv">
                      —
                    </text>
                  )}
                </g>
              );
            }
            const h = maxSeason > 0 ? Math.max(v > 0 ? 6 : 3, (v / maxSeason) * barMax) : 3;
            return (
              <g key={i}>
                <rect className="st-grow-y" style={d(760 + i * 110)} x={x} y={base - h} width={bw} height={h} rx={h > 12 ? 8 : 2} fill={`url(#bar${uid})`} />
                <text x={xc(i)} y={base - h - 12} textAnchor="middle" className="st-ch__v">
                  {fmt(v)}
                </text>
              </g>
            );
          })}
          {/* season labels */}
          {c.seasons.map((s, i) => (
            <text key={s.id} x={xc(i)} y={H - 12} textAnchor="middle" className="st-ch__s">
              {`S${i + 1}`} · {shortRange(s, i)}
            </text>
          ))}
        </svg>
        {!has && <AwaitSeal className="st-ch__await" title="Awaiting data" sub="Season figures appear once entered" />}
      </div>
    </div>
  );
}
