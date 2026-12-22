import React, { type CSSProperties } from 'react';
import type { Award, AwardResult, Content, Placement, Player, ResultKey, Season } from '../../types';
import type { StoryCtx, StoryDef } from '../../stories/types';
import { StoryShell, PlayerPhoto, Ph, DiamondRule, Sparkles, d, isEmpty } from '../../components/story';
import { Trophy } from '../../components/trophies';
import { getResult, isMainAward, isResultPublic, publicResult, resultKeys, resultStoryId } from '../../lib/content';
import './awards.css';

/* ============================================================================
 * PAGE 6 — AWARDS & WINNERS · The Golden Night
 *  - awards-overview         : programme, part I: the running order, season by
 *                              season, each with its 4 main awards
 *  - awards-overview-special : programme, part II: the special awards
 *  - award-<id>-<seasonId>   : a main award, one season: 1st/2nd/3rd podium
 *                              (revealSteps: 3 → 3rd, 2nd, winner)
 *  - award-<id>              : a special award, all four seasons combined:
 *                              the winner only (revealSteps: 1)
 *
 * Page order: season by season (Season 1: Ballon d'Or, Golden Boot, Cruyff,
 * Sócrates; then Season 2, …), then the special awards. Each season is one
 * chapter of the night, crowning its four main awards before the next season
 * begins. The programme (awards-overview) and each main-award kicker
 * ("SEASON 1 | MAIN AWARD 1 / 4") follow the same order.
 *
 * Visibility (every rule goes through src/lib/content.ts):
 *  - public audience + result not public (unrevealed or page hidden) → sealed
 *    poster, no names/photos (the published data has no results for it anyway).
 *  - otherwise the entered placements; empty ones read "To be announced".
 * ========================================================================== */

type Place = 1 | 2 | 3;

const PLACE_META: Record<Place, { label: string; sub: string; ord: string; key: 'first' | 'second' | 'third' }> = {
  1: { label: 'First Place', sub: 'Winner', ord: '1st', key: 'first' },
  2: { label: 'Second Place', sub: 'Runner-up', ord: '2nd', key: 'second' },
  3: { label: 'Third Place', sub: '', ord: '3rd', key: 'third' },
};

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function fmtDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!m) return '';
  const month = MONTHS[Number(m[2]) - 1];
  return month ? `${Number(m[3])} ${month} ${m[1]}` : '';
}

function fmtTime(hhmm: string): string {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) return '';
  const h = Number(m[1]);
  return `${((h + 11) % 12) + 1}:${m[2]} ${h < 12 ? 'AM' : 'PM'}`;
}

/** Pick a font size by text length: tiers = [[maxLen, px], ...] */
function tier(text: string, tiers: [number, number][], min: number): number {
  const n = text.trim().length;
  for (const [max, px] of tiers) if (n <= max) return px;
  return min;
}

const playerOf = (c: Content, id: string | null | undefined): Player | undefined => (id ? c.players.find((p) => p.id === id) : undefined);

const pad2 = (n: number) => String(n).padStart(2, '0');

/** The kicker above a trophy. A main award reads season first, in the order the
 *  pages run (Season 1 → its four main awards, then Season 2, …):
 *  "SEASON 1 | MAIN AWARD 1 / 4". A special award: "SPECIAL AWARD | 01 / 17". */
function groupInfo(c: Content, award: Award, key: ResultKey) {
  const list = c.awards.filter((a) => a.group === award.group);
  const i = list.findIndex((a) => a.id === award.id);
  if (isMainAward(award)) return { season: seasonLabel(c, key), label: 'Main Award', pos: `Main Award ${i + 1} / ${list.length}` };
  return { season: '', label: 'Special Award', pos: `${pad2(i + 1)} / ${pad2(list.length)}` };
}

/** The season behind a result key (undefined for a special award's 'all'). */
const seasonOf = (c: Content, key: ResultKey): Season | undefined => (key === 'all' ? undefined : c.seasons.find((s) => s.id === key));
const seasonLabel = (c: Content, key: ResultKey) => seasonOf(c, key)?.label.trim() || (key === 'all' ? '' : `Season ${key.slice(1)}`);

/** "Sep 2022 – Dec 2026": the start of the first season's range to the end of
 *  the last one's, from the admin's season labels ('' when not available). */
function allSeasonsRange(c: Content): string {
  const parts = (r: string | undefined) => (r ?? '').split(/\s+[–—-]\s+/).map((x) => x.trim()).filter(Boolean);
  const first = parts(c.seasons[0]?.range);
  const last = parts(c.seasons[c.seasons.length - 1]?.range);
  if (!first.length || !last.length) return '';
  return `${first[0]} – ${last[last.length - 1]}`;
}

/** The result set a page shows: for the public, only what may be public. */
function resultFor(ctx: StoryCtx, award: Award, key: ResultKey): AwardResult {
  return ctx.audience === 'public' ? publicResult(ctx.content, award, key) : getResult(award, key);
}

/** Sealed for this audience: the public never sees an unrevealed / hidden result. */
const isSealedFor = (ctx: StoryCtx, award: Award, key: ResultKey) => ctx.audience === 'public' && !isResultPublic(ctx.content, award, key);

/* ---------------------------------------------------------------- shared bits */

/* A gold match ball, the emblem pressed into the wax (centred in a 100×100 seal):
 * the central pentagon, its five seams and the outer pentagons clipped by the rim. */
const BALL_R = 22;
const ballAng = (k: number) => ((-90 + k * 72) * Math.PI) / 180;
const ballPt = (cx: number, cy: number, r: number, a: number) => `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
const pentagon = (cx: number, cy: number, r: number, rot: number) => `M${[0, 1, 2, 3, 4].map((k) => ballPt(cx, cy, r, rot + ballAng(k))).join(' L')} Z`;
const BALL_CORE = pentagon(50, 50, 7.6, 0);
const BALL_EDGE = [0, 1, 2, 3, 4].map((k) => pentagon(50 + (BALL_R + 2.4) * Math.cos(ballAng(k)), 50 + (BALL_R + 2.4) * Math.sin(ballAng(k)), 7.6, Math.PI)).join(' ');
const BALL_SEAMS = [0, 1, 2, 3, 4].map((k) => `M${ballPt(50, 50, 7.6, ballAng(k))} L${ballPt(50, 50, BALL_R + 2.4 - 7.6, ballAng(k))}`).join(' ');

function SealBall({ id, fill, ink }: { id: string; fill: string; ink: string }) {
  return (
    <g>
      <defs>
        <clipPath id={id}>
          <circle cx={50} cy={50} r={BALL_R} />
        </clipPath>
      </defs>
      <circle cx={50} cy={50} r={BALL_R} fill={fill} />
      <g clipPath={`url(#${id})`} fill={ink} stroke={ink} strokeWidth={0.9} strokeLinejoin="round">
        <path d={BALL_CORE} />
        <path d={BALL_EDGE} />
        <path d={BALL_SEAMS} fill="none" />
      </g>
      <circle cx={50} cy={50} r={BALL_R} fill="none" stroke={ink} strokeWidth={1.4} />
    </g>
  );
}

function WaxSeal({ size = 120, label }: { size?: number; label?: string }) {
  const id = 'ws' + React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const bumps = Array.from({ length: 18 }, (_, k) => {
    const a = (k / 18) * Math.PI * 2;
    const r = k % 2 ? 46 : 50;
    return `${50 + r * Math.cos(a)} ${50 + r * Math.sin(a)}`;
  });
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden className="aw-seal">
      <defs>
        <radialGradient id={`${id}r`} cx=".38" cy=".32" r=".75">
          <stop offset="0" stopColor="#ec5b63" />
          <stop offset=".35" stopColor="#c81d3a" />
          <stop offset=".8" stopColor="#7a0c20" />
          <stop offset="1" stopColor="#4a0612" />
        </radialGradient>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff4c6" />
          <stop offset=".5" stopColor="#dcb04a" />
          <stop offset="1" stopColor="#8f6a1c" />
        </linearGradient>
      </defs>
      <path d={`M${bumps.join(' L')} Z`} fill={`url(#${id}r)`} stroke="#4a0612" strokeWidth={1} strokeLinejoin="round" />
      <circle cx={50} cy={50} r={33} fill="none" stroke="#5a0717" strokeWidth={2.4} />
      <circle cx={50} cy={50} r={33} fill="none" stroke="#f08a80" strokeOpacity=".35" strokeWidth={1} transform="translate(-.8 -.8)" />
      {label ? (
        <text x={50} y={62} textAnchor="middle" fontFamily="Cinzel, serif" fontWeight={900} fontSize={34} fill={`url(#${id}g)`}>
          {label}
        </text>
      ) : (
        <SealBall id={`${id}b`} fill={`url(#${id}g)`} ink="#5a0717" />
      )}
      <ellipse cx={34} cy={28} rx={12} ry={6} transform="rotate(-35 34 28)" fill="#fff" opacity=".22" />
    </svg>
  );
}

/* ---------------------------------------------------------------- overview */

/**
 * True when the overview is shown in live ceremony mode (ctx.ceremony, set by
 * the presentation), or when an explicit revealStep is given
 * (e.g. #/render/awards-overview/admin/still/0).
 */
function isCeremony(ctx: StoryCtx): boolean {
  return ctx.ceremony === true || ctx.revealStep !== undefined;
}

/**
 * Which results the programme may name. The overview shows what the public
 * would see (isResultPublic: revealed and its page not hidden), in every
 * audience. In ceremony mode the programme is shown before the envelopes are
 * opened on stage: every result reads as sealed, whatever its draft flag, so
 * it never spoils a winner ahead of that award's own reveal.
 */
function programme(ctx: StoryCtx) {
  const c = ctx.content;
  const ceremony = isCeremony(ctx);
  const isOpen = (aw: Award, key: ResultKey) => !ceremony && isResultPublic(c, aw, key);
  const winnerName = (aw: Award, key: ResultKey) => (isOpen(aw, key) ? playerOf(c, getResult(aw, key).first.playerId)?.name : undefined);
  return { c, isOpen, winnerName };
}

function OvHead({ ctx, kicker, the, title, lede }: { ctx: StoryCtx; kicker: string; the: string; title: string; lede: string }) {
  const a = !ctx.still;
  return (
    <div className={`aw-ov__head ${a ? 'anim-in' : ''}`} style={d(0)}>
      <div className="kicker">{kicker}</div>
      <h1 className="aw-ov__title">
        <span className="aw-ov__the display-i">{the}</span>
        <span className="display gold-text">{title}</span>
      </h1>
      <p className="aw-ov__lede">{lede}</p>
    </div>
  );
}

function OvFoot({ ctx, open, total, extra }: { ctx: StoryCtx; open: number; total: number; extra?: string }) {
  const a = !ctx.still;
  const status =
    open === 0
      ? 'All results sealed · revealed live at the ceremony'
      : open === total
        ? 'All results revealed · thank you for a golden night'
        : `${open} of ${total} revealed · the rest live at the ceremony`;
  return (
    <div className={`aw-ov__foot ${a ? 'anim-fade' : ''}`} style={d(1500)}>
      <DiamondRule />
      {extra && <p className="aw-ov__next">{extra}</p>}
      <p>{status}</p>
    </div>
  );
}

/** Programme, part I: the running order of the main awards, season by season
 *  (Season 1: the four main awards, then Season 2, …), as the pages follow. */
function OverviewMain({ ctx }: { ctx: StoryCtx }) {
  const { c, isOpen, winnerName } = programme(ctx);
  const main = c.awards.filter(isMainAward);
  const special = c.awards.filter((a) => !isMainAward(a));
  const total = c.seasons.length * main.length;
  const open = c.seasons.reduce((n, s) => n + main.filter((aw) => isOpen(aw, s.id)).length, 0);
  const a = !ctx.still;
  return (
    <StoryShell ctx={ctx} section="awards" background="carpet" beams className="aw-story aw-ov aw-ov--main" decor={<div className="aw-ov__glow" />}>
      <OvHead
        ctx={ctx}
        kicker="The Ceremony Programme · Part I"
        the="The"
        title="Golden Night"
        lede={`Season by season · ${main.length} main awards crowned for each`}
      />

      <div className={`aw-ov__group ${a ? 'anim-fade' : ''}`} style={d(250)}>
        <span>Running Order</span>
        <i />
        <em>{`${c.seasons.length} seasons · one podium each`}</em>
      </div>
      <div className="aw-ovm">
        {c.seasons.map((s, si) => {
          const done = main.filter((aw) => isOpen(aw, s.id)).length;
          return (
            <section key={s.id} className={`aw-ovm__season ${a ? 'anim-in' : ''}`} style={d(320 + si * 140)}>
              <header className="aw-ovm__shead">
                <span className="aw-band__pips" aria-hidden>
                  {c.seasons.map((x) => (
                    <i key={x.id} className={x.id === s.id ? 'is-on' : ''} />
                  ))}
                </span>
                <span className="aw-ovm__slabel" style={{ fontSize: tier(seasonLabel(c, s.id), [[10, 28], [13, 25], [16, 22], [18, 20]], 18) }}>
                  {seasonLabel(c, s.id)}
                </span>
                {s.range.trim() && (
                  <>
                    <span className="aw-band__sep" />
                    <span className="aw-ovm__srange">{s.range.trim()}</span>
                  </>
                )}
                <em className={`aw-ovm__scount ${done ? 'is-open' : ''}`}>
                  {done === main.length ? 'All revealed' : done ? `${done} / ${main.length} revealed` : 'Sealed'}
                </em>
              </header>
              <ol className="aw-ovm__awards" style={{ gridTemplateColumns: `repeat(${Math.max(1, main.length)}, minmax(0, 1fr))` }}>
                {main.map((aw, i) => {
                  const o = isOpen(aw, s.id);
                  const w = winnerName(aw, s.id);
                  return (
                    <li key={aw.id} className={`aw-ovm__cell ${o ? 'is-open' : ''}`}>
                      <em className="aw-ovm__num">{i + 1}</em>
                      <div className="aw-ovm__trophy">
                        <Trophy kind={aw.trophy} size={43} halo={false} />
                      </div>
                      <div className="aw-ovm__name" style={{ fontSize: tier(aw.name, [[12, 24], [16, 23], [20, 22]], 20) }}>
                        <span>{aw.name}</span>
                      </div>
                      <div className="aw-ovm__stat">
                        {o ? <i className="aw-chip__star" /> : <i className="aw-chip__wax" />}
                        <span className={w ? 'is-name' : ''}>{w ?? (o ? 'Revealed' : 'Sealed')}</span>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
      </div>

      <OvFoot
        ctx={ctx}
        open={open}
        total={total}
        extra={special.length ? `Then ${special.length} special awards · one winner across all four seasons` : undefined}
      />
    </StoryShell>
  );
}

/** Programme, part II: the special awards, one winner for all four seasons. */
function OverviewSpecial({ ctx }: { ctx: StoryCtx }) {
  const { c, isOpen, winnerName } = programme(ctx);
  const special = c.awards.filter((a) => !isMainAward(a));
  const open = special.filter((aw) => isOpen(aw, 'all')).length;
  const a = !ctx.still;
  const range = allSeasonsRange(c);
  const odd = special.length % 2 === 1;
  return (
    <StoryShell ctx={ctx} section="awards" background="carpet" beams className="aw-story aw-ov aw-ov--special" decor={<div className="aw-ov__glow" />}>
      <OvHead
        ctx={ctx}
        kicker="The Ceremony Programme · Part II"
        the="The"
        title="Special Awards"
        lede={`${special.length} trophies · one winner each · all four seasons combined`}
      />

      <div className={`aw-ov__group ${a ? 'anim-fade' : ''}`} style={d(250)}>
        <span>All Four Seasons</span>
        <i />
        {range && <em>{range}</em>}
      </div>
      <div className="aw-ovs">
        {special.map((aw, i) => {
          const o = isOpen(aw, 'all');
          const w = winnerName(aw, 'all');
          return (
            <div key={aw.id} className={`aw-ovs__cell ${o ? 'is-open' : ''} ${a ? 'anim-fade' : ''}`} style={d(320 + i * 45)}>
              <Trophy kind={aw.trophy} size={56} halo={false} />
              <div className="aw-ovs__text">
                <div className="aw-ovs__name">
                  <span>{aw.name}</span>
                </div>
                <div className="aw-ovs__stat">
                  {o ? <i className="aw-chip__star" /> : <i className="aw-chip__wax" />}
                  <span className={w ? 'is-name' : ''}>{w ?? (o ? 'Revealed' : 'Sealed')}</span>
                </div>
              </div>
            </div>
          );
        })}
        {odd && (
          <div className="aw-ovs__cell aw-ovs__cell--note">
            <WaxSeal size={50} />
            <span>{open === special.length ? 'Every envelope opened on stage' : 'Envelopes opened live on stage'}</span>
          </div>
        )}
      </div>

      <OvFoot ctx={ctx} open={open} total={special.length} />
    </StoryShell>
  );
}

/* ---------------------------------------------------------------- award story */

/** The season ribbon under the title. A main award's season already leads the
 *  page in the kicker above the trophy ("SEASON 1 | MAIN AWARD 1 / 4"), so here
 *  it shows where that season sits among the four (pips) and its dates; the
 *  label only comes back when the season has no dates. A special award reads
 *  "All Four Seasons" with the full range. */
function SeasonBand({ ctx, award, rkey }: { ctx: StoryCtx; award: Award; rkey: ResultKey }) {
  const c = ctx.content;
  const all = rkey === 'all';
  const range = all ? allSeasonsRange(c) : seasonOf(c, rkey)?.range.trim() ?? '';
  const label = all ? 'All Four Seasons' : range ? '' : seasonLabel(c, rkey);
  const keys = isMainAward(award) ? resultKeys(award) : [];
  return (
    <div className={`aw-band ${all ? 'aw-band--all' : 'aw-band--season'}`}>
      <span className="aw-band__pips" aria-hidden>
        {all
          ? c.seasons.map((s) => <i key={s.id} className="is-on" />)
          : keys.map((k) => <i key={k} className={k === rkey ? 'is-on' : ''} />)}
      </span>
      {label && <span className="aw-band__label">{label}</span>}
      {range && (
        <>
          <span className="aw-band__sep" />
          <span className="aw-band__range">{range}</span>
        </>
      )}
    </div>
  );
}

function AwardHeader({ ctx, award, rkey }: { ctx: StoryCtx; award: Award; rkey: ResultKey }) {
  const g = groupInfo(ctx.content, award, rkey);
  const a = !ctx.still && ctx.revealStep === undefined;
  const nameSize = tier(award.name, [[10, 124], [14, 108], [18, 94], [22, 82], [28, 72]], 62);
  const descSize = tier(award.description, [[110, 27], [170, 25], [240, 23]], 21);
  return (
    <div className="aw-head">
      <div className={`aw-group ${g.season.length > 12 ? 'aw-group--long' : ''} ${a ? 'anim-fade' : ''}`} style={d(0)}>
        <i />
        {g.season ? (
          /* the season name in full (admin labels run to 20 characters): the size steps down, never an ellipsis */
          <span className="aw-group__season" style={{ fontSize: tier(g.season, [[10, 30], [13, 27], [16, 24]], 21) }}>
            {g.season}
          </span>
        ) : (
          <span>{g.label}</span>
        )}
        <b>{g.pos}</b>
        <i />
      </div>
      <div className={`aw-trophy ${a ? 'anim-zoom' : ''}`} style={d(120)}>
        <div className="aw-trophy__rays" />
        <div className="aw-trophy__float">
          {/* rendered height comes from the flex slot (.aw-trophy svg {height:100%}) */}
          <Trophy kind={award.trophy} size={260} />
        </div>
      </div>
      <h1 className={`aw-title display gold-text ${a ? 'anim-in' : ''}`} style={{ ...d(260), fontSize: nameSize }}>
        {award.name}
      </h1>
      {!isEmpty(award.subtitle) && (
        <div className={`aw-sub ${award.subtitle.trim().length > 26 ? 'aw-sub--long' : ''} ${a ? 'anim-in' : ''}`} style={d(360)}>
          <i />
          <span>{award.subtitle}</span>
          <i />
        </div>
      )}
      <div className={a ? 'anim-in' : ''} style={d(420)}>
        <SeasonBand ctx={ctx} award={award} rkey={rkey} />
      </div>
      {!isEmpty(award.description) && (
        <p className={`aw-desc ${a ? 'anim-fade' : ''}`} style={{ ...d(480), fontSize: descSize }}>
          {award.description}
        </p>
      )}
    </div>
  );
}

const CONFETTI: { x: number; y: number; r: number; c: string; w: number; dl: number }[] = Array.from({ length: 34 }, (_, i) => ({
  x: (i * 37) % 100,
  y: 260 + ((i * 53) % 300),
  r: ((i * 71) % 360) + 180,
  c: ['#fff4c6', '#e6c260', '#dcb04a', '#d3223f', '#f7eedc', '#a77d24'][i % 6],
  w: 8 + ((i * 7) % 9),
  dl: (i * 97) % 700,
}));

function Revealed({ ctx, place, placement, animate, delay, emptyLabel, solo }: { ctx: StoryCtx; place: Place; placement: Placement; animate: boolean; delay: number; emptyLabel: string; solo?: boolean }) {
  const player = playerOf(ctx.content, placement.playerId);
  /* an empty place gets a quiet fade, never the celebratory flash/burst */
  const fx = animate && !!player;
  const name = player?.name ?? '';
  const note = player ? placement.note.trim() : '';
  const win = place === 1;
  const nameSize = win ? tier(name, [[8, 62], [11, 54], [15, 46], [20, 40], [26, 34]], 30) : tier(name, [[9, 38], [13, 34], [18, 29], [24, 25]], 22);
  const noteSize = win ? tier(note, [[50, 25], [90, 23]], 21) : tier(note, [[40, 22], [70, 21]], 20);
  const cls = `aw-card aw-card--${place} ${player ? '' : 'is-tba'} ${fx ? 'is-anim' : animate ? 'is-quiet' : ''}`;
  return (
    <div className={cls} style={d(delay)}>
      {win && player && <div className="aw-rays" />}
      <div className="aw-por">
        <PlayerPhoto player={player} initialsSize={player ? (win ? 120 : 84) : 0} className="aw-por__img" />
        <i className="aw-por__sheen" />
      </div>
      <div className="aw-medal">
        <span>{solo ? <i className="aw-chip__star" /> : place}</span>
      </div>
      <div className={`aw-name ${win && player ? 'gold-text' : ''}`} style={{ fontSize: player ? nameSize : win ? 32 : 24 }}>
        <Ph value={name} fallback={emptyLabel} />
      </div>
      {note && (
        <p className="aw-note" style={{ fontSize: noteSize }}>
          {note}
        </p>
      )}
      {fx && (
        <>
          <i className="aw-fx-sweep" />
          <i className="aw-fx-burst" />
          {win && (
            <div className="aw-confetti">
              {CONFETTI.map((p, i) => (
                <i key={i} style={{ left: `${p.x}%`, background: p.c, width: p.w, height: p.w * 0.45, ['--fy' as string]: `${p.y}px`, ['--fr' as string]: `${p.r}deg`, ['--d' as string]: `${delay + 250 + p.dl}ms` } as CSSProperties} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function Concealed({ place, caption, solo }: { place: Place; caption?: string; solo?: boolean }) {
  return (
    <div className={`aw-card aw-card--${place} is-sealed`}>
      <div className="aw-por aw-por--sealed">
        <span className="aw-por__q">?</span>
        <div className="aw-por__seal">
          <WaxSeal size={place === 1 ? 110 : 82} />
        </div>
      </div>
      <div className="aw-medal">
        <span>{solo ? <i className="aw-chip__star" /> : place}</span>
      </div>
      <div key={caption} className={`aw-name ${caption ? 'aw-name--drum' : 'aw-name--sealed'}`} style={{ fontSize: place === 1 ? 34 : 24 }}>
        {caption ?? 'Sealed'}
      </div>
    </div>
  );
}

/** Main award, one season: 1st/2nd/3rd. Ceremony steps 0..3: 3rd → 2nd → winner. */
function Podium({ ctx, result }: { ctx: StoryCtx; result: AwardResult }) {
  const step = ctx.revealStep;
  const ceremony = step !== undefined;
  const shown = (p: Place) => !ceremony || step >= 4 - p;
  const animate = !ctx.still;
  const baseDelay: Record<Place, number> = ceremony ? { 1: 0, 2: 0, 3: 0 } : { 3: 700, 2: 1150, 1: 1700 };
  const winnerOut = shown(1);
  /* revealed result with a winner: an empty 2nd/3rd place is final, not pending */
  const emptyLabel = result.revealed && playerOf(ctx.content, result.first.playerId) ? 'Not awarded' : 'To be announced';
  const caption = !ceremony ? undefined : step <= 0 ? 'The envelopes, please…' : step === 1 ? 'And in second place…' : 'And the winner is…';
  return (
    <div className={`aw-podium ${winnerOut ? 'is-final' : 'is-waiting'}`}>
      <div className="aw-spot" />
      {([2, 1, 3] as Place[]).map((p) => {
        const meta = PLACE_META[p];
        return (
          <div key={p} className={`aw-col aw-col--${p}`}>
            {shown(p) ? (
              <Revealed key="r" ctx={ctx} place={p} placement={result[meta.key]} animate={animate} delay={baseDelay[p]} emptyLabel={emptyLabel} />
            ) : (
              <Concealed key="c" place={p} caption={p === 1 ? caption : undefined} />
            )}
            <div className="aw-step">
              <div className="aw-step__top" />
              <div className="aw-step__label">{meta.label}</div>
              {meta.sub && <div className="aw-step__sub">{meta.sub}</div>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Special award: the four-season winner only, no 2nd/3rd. Ceremony steps 0..1. */
function WinnerStage({ ctx, result }: { ctx: StoryCtx; result: AwardResult }) {
  const step = ctx.revealStep;
  const ceremony = step !== undefined;
  const shown = !ceremony || step >= 1;
  return (
    <div className={`aw-podium aw-podium--solo ${shown ? 'is-final' : 'is-waiting'}`}>
      <div className="aw-spot" />
      <div className="aw-col aw-col--1">
        {shown ? (
          <Revealed key="r" ctx={ctx} place={1} placement={result.first} animate={!ctx.still} delay={ceremony ? 0 : 900} emptyLabel="To be announced" solo />
        ) : (
          <Concealed key="c" place={1} caption="And the winner is…" solo />
        )}
        <div className="aw-step">
          <div className="aw-step__top" />
          <div className="aw-step__label">The Winner</div>
        </div>
      </div>
    </div>
  );
}

function SealedPoster({ ctx, award, rkey }: { ctx: StoryCtx; award: Award; rkey: ResultKey }) {
  const ev = ctx.content.event;
  const date = fmtDate(ev.date);
  const time = fmtTime(ev.time);
  const a = !ctx.still;
  const when = [date, time].filter(Boolean).join(' · ');
  const places: Place[] = isMainAward(award) ? [2, 1, 3] : [1];
  return (
    <>
      <AwardHeader ctx={ctx} award={award} rkey={rkey} />
      <div className={`aw-env ${a ? 'anim-zoom' : ''}`} style={d(560)}>
        <Envelope />
        <div className="aw-env__seal">
          <WaxSeal size={150} />
        </div>
      </div>
      <div className={`aw-sealed-copy ${a ? 'anim-in' : ''}`} style={d(760)}>
        <div className="aw-sealed-copy__k">{isMainAward(award) ? 'Podium revealed at' : 'Winner revealed at'}</div>
        <div className="aw-sealed-copy__t display-i">the Golden Night</div>
        <div className="aw-sealed-copy__when">
          <Ph value={when} fallback="Live at the ceremony" />
          <span className="aw-dot" />
          <span>{ev.location || 'Chicago, IL'}</span>
        </div>
      </div>
      <div className={`aw-ghosts ${places.length === 1 ? 'aw-ghosts--solo' : ''} ${a ? 'anim-fade' : ''}`} style={d(900)}>
        {places.map((p) => (
          <div key={p} className={`aw-ghost aw-ghost--${p}`}>
            <div className="aw-ghost__fig">
              <PlayerPhoto initialsSize={0} />
            </div>
            <div className="aw-ghost__step">
              <span>{places.length === 1 ? 'Winner' : PLACE_META[p].ord}</span>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function Envelope() {
  const id = 'en' + React.useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <svg viewBox="0 0 640 360" width={640} height={360} aria-hidden className="aw-env__svg">
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a0d18" />
          <stop offset="1" stopColor="#1a070c" />
        </linearGradient>
        <linearGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#521222" />
          <stop offset="1" stopColor="#2c0710" />
        </linearGradient>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8a6418" />
          <stop offset=".3" stopColor="#f1d27a" />
          <stop offset=".5" stopColor="#fff4c6" />
          <stop offset=".7" stopColor="#dcb04a" />
          <stop offset="1" stopColor="#8a6418" />
        </linearGradient>
      </defs>
      <rect x={4} y={4} width={632} height={352} rx={18} fill={`url(#${id}b)`} stroke={`url(#${id}g)`} strokeWidth={3} />
      <rect x={18} y={18} width={604} height={324} rx={10} fill="none" stroke="#e0b75a" strokeOpacity=".28" strokeWidth={1.2} />
      <path d="M6 350 L270 176 M634 350 L370 176" stroke="#e0b75a" strokeOpacity=".25" strokeWidth={1.5} />
      <path d="M6 10 L320 214 L634 10 Z" fill={`url(#${id}f)`} stroke={`url(#${id}g)`} strokeWidth={2.4} strokeLinejoin="round" />
      <path d="M40 22 L320 204 L600 22" fill="none" stroke="#e0b75a" strokeOpacity=".3" strokeWidth={1} />
      {[60, 580].map((x) => (
        <g key={x} transform={`translate(${x} 300)`} opacity=".55">
          <path d="M0 -14 L4 -4 L14 0 L4 4 L0 14 L-4 4 L-14 0 L-4 -4 Z" fill="#f6dc8a" />
        </g>
      ))}
      <text x={320} y={322} textAnchor="middle" fontFamily="Cinzel, serif" fontWeight={700} fontSize={22} letterSpacing="3" fill="#e0b75a" fillOpacity=".8">
        OFFICIAL RESULT · SEALED
      </text>
    </svg>
  );
}

function AwardStory({ ctx, awardId, rkey, fallback }: { ctx: StoryCtx; awardId: string; rkey: ResultKey; fallback: Award }) {
  const award = ctx.content.awards.find((x) => x.id === awardId) ?? fallback;
  const sealed = isSealedFor(ctx, award, rkey);
  const result = resultFor(ctx, award, rkey);
  const main = isMainAward(award);
  return (
    <StoryShell
      ctx={ctx}
      section="awards"
      background={sealed ? 'velvet' : 'carpet'}
      beams
      className={`aw-story aw-award ${sealed ? 'aw-award--sealed' : ''} aw-award--${award.group}`}
      decor={<div className="aw-award__glow" />}
    >
      {sealed ? (
        <SealedPoster ctx={ctx} award={award} rkey={rkey} />
      ) : (
        <>
          <AwardHeader ctx={ctx} award={award} rkey={rkey} />
          {main ? <Podium ctx={ctx} result={result} /> : <WinnerStage ctx={ctx} result={result} />}
        </>
      )}
      {!sealed && ctx.revealStep === undefined && <Sparkles points={[[30, 60, 0.8], [840, 130, 1], [-30, 720, 0.6], [900, 640, 0.7]]} />}
    </StoryShell>
  );
}

const storyTitle = (c: Content, a: Award, key: ResultKey) => (key === 'all' ? a.name : `${seasonLabel(c, key)} · ${a.name}`);

export function awardStories(content: Content): StoryDef[] {
  const main = content.awards.filter(isMainAward);
  const special = content.awards.filter((a) => !isMainAward(a));
  const page = (a: Award, key: ResultKey): StoryDef => ({
    id: resultStoryId(a, key),
    section: 'awards',
    title: storyTitle(content, a, key),
    revealSteps: isMainAward(a) ? 3 : 1,
    render: (ctx) => <AwardStory ctx={ctx} awardId={a.id} rkey={key} fallback={a} />,
  });
  return [
    { id: 'awards-overview', section: 'awards', title: 'The Golden Night · Main Awards', render: (ctx) => <OverviewMain ctx={ctx} /> },
    // season by season: Season 1 → all four main awards, then Season 2, …
    ...content.seasons.flatMap((season) => main.map((a) => page(a, season.id))),
    { id: 'awards-overview-special', section: 'awards', title: 'The Special Awards', render: (ctx) => <OverviewSpecial ctx={ctx} /> },
    ...special.map((a) => page(a, 'all')),
  ];
}
