import React, { useEffect, useState, type CSSProperties } from 'react';
import type { Award, AwardResult, Content, Placement, Player, ResultKey, Season } from '../../types';
import { isLandscape, type StoryCtx, type StoryDef } from '../../stories/types';
import { StoryShell, PlayerPhoto, Ph, DiamondRule, Sparkles, d, isEmpty } from '../../components/story';
import { Trophy } from '../../components/trophies';
import { filledPlaces, getResult, hasRunnersUp, isMainAward, isResultPublic, mainAwards, placementFilled, placementPlayer, publicResult, resultHasPlacements, resultKeys, resultStoryId, specialAwards } from '../../lib/content';
import './awards.css';

/* ============================================================================
 * PAGE 6 — AWARDS & WINNERS · The Golden Night
 *  - awards-overview         : programme, part I: the running order, season by
 *                              season, each with its main awards
 *  - award-<id>-<seasonId>   : a main award, one season: 1st/2nd/3rd podium
 *                              (revealSteps: 3 → 3rd, 2nd, winner)
 *  - awards-overview-special : programme, part II: the special awards
 *  - award-<id>              : a special award, all four seasons combined:
 *                              the winner only (revealSteps: 1)
 *
 * Page order: season by season. Season 1 crowns its main awards in award
 * order (Sócrates Award → Johan Cruyff Trophy → Golden Boot → Men's Ballon
 * d'Or → Women's Ballon d'Or), then Season 2, … Season 4; then the special
 * awards. Only ENABLED awards exist anywhere (mainAwards / specialAwards):
 * an award the admin switches off has no page, no programme entry and is in
 * no count. Kickers read "SEASON 1 | MAIN AWARD 1 / 5", "SPECIAL AWARD | 01 / 16".
 *
 * Both orientations: portrait stacks header → podium; landscape puts the
 * header (trophy, title, description) on the left and the podium / envelope
 * on the right. The programme pages become a season × award matrix (main)
 * and a three-column grid (special) beside the title.
 *
 * CLICK TO REVEAL (only on screen: ctx.interactive and not ctx.still). When a
 * result is visible to this audience (public: isResultPublic; admin preview:
 * something entered), the podium first sits behind a sealed envelope with
 * "Tap the seal to reveal". Tapping the seal opens it (the seal breaks, the
 * flap lifts, the result card rises, a gold burst and confetti), then the
 * podium plays 3rd → 2nd → winner by itself, with a drumroll pause before the
 * winner. One tap, not three: in the viewer and on phones nobody should have
 * to hunt for three seals, and on a public slideshow the presenter keeps one
 * click per award while the sequence keeps its tension.
 * In ceremony mode (ctx.revealStep, driven by → / Space / click in the
 * presentation) the host paces each place instead: step 0 is the same sealed
 * envelope, then 3rd, 2nd, winner. Tapping the seal (or a still-sealed place)
 * there advances the presentation's own step, exactly like →, so keyboard,
 * clicker and seal never disagree and "Download as Image" saves what is shown.
 * Exports / thumbnails (interactive false) show the final state, or the
 * envelope at ceremony step 0; unrevealed public results keep the sealed poster.
 *
 * Visibility (every rule goes through src/lib/content.ts):
 *  - public audience + result not public (unrevealed, page hidden or award
 *    switched off) → sealed poster, no names/photos.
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

/** The kicker above a trophy, counted among the ENABLED awards. A main award
 *  reads season first, in the order the pages run (Season 1 → its main awards,
 *  then Season 2, …): "SEASON 1 | MAIN AWARD 1 / 5". A special award:
 *  "SPECIAL AWARD | 01 / 16". */
function groupInfo(c: Content, award: Award, key: ResultKey) {
  const list = isMainAward(award) ? mainAwards(c) : specialAwards(c);
  const i = Math.max(0, list.findIndex((a) => a.id === award.id));
  const n = Math.max(1, list.length);
  if (isMainAward(award)) return { season: seasonLabel(c, key), label: 'Main Award', pos: `Main Award ${i + 1} / ${n}` };
  return { season: '', label: 'Special Award', pos: `${pad2(i + 1)} / ${pad2(n)}` };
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
 * would see (isResultPublic: revealed, page not hidden, award enabled), in
 * every audience. In ceremony mode the programme is shown before the envelopes
 * are opened on stage: every result reads as sealed, whatever its draft flag,
 * so it never spoils a winner ahead of that award's own reveal.
 */
function programme(ctx: StoryCtx) {
  const c = ctx.content;
  const ceremony = isCeremony(ctx);
  const isOpen = (aw: Award, key: ResultKey) => !ceremony && isResultPublic(c, aw, key);
  /* On screen (and in the viewer's thumbnails) the programme comes before the
   * award pages and their tap-to-reveal envelopes: it marks a result
   * "Revealed" but never names the winner. Image exports (a recap) do. */
  const named = !ctx.interactive && !ctx.concealWinners;
  const winnerName = (aw: Award, key: ResultKey) => (named && isOpen(aw, key) ? placementPlayer(c, getResult(aw, key).first)?.name : undefined);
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
    total === 0
      ? 'Programme to be announced'
      : open === 0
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

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Programme, part I: the running order of the main awards, season by season
 *  (Season 1: its main awards, then Season 2, …), as the pages follow. */
function OverviewMain({ ctx }: { ctx: StoryCtx }) {
  const { c, isOpen, winnerName } = programme(ctx);
  const main = mainAwards(c);
  const nSpecial = specialAwards(c).length;
  const total = c.seasons.length * main.length;
  const open = c.seasons.reduce((n, s) => n + main.filter((aw) => isOpen(aw, s.id)).length, 0);
  const a = !ctx.still;
  const land = isLandscape(ctx);
  const head = (
    <OvHead
      ctx={ctx}
      kicker="The Ceremony Programme · Part I"
      the="The"
      title="Golden Night"
      lede={main.length ? `Season by season · ${plural(main.length, 'main award')} crowned in each` : 'Season by season'}
    />
  );
  const foot = (
    <OvFoot ctx={ctx} open={open} total={total} extra={nSpecial ? `Then ${plural(nSpecial, 'special award')} · one winner across all four seasons` : undefined} />
  );
  const seasonCount = (s: Season) => {
    const done = main.filter((aw) => isOpen(aw, s.id)).length;
    return { done, text: !main.length ? '' : done === main.length ? 'All revealed' : done ? `${done} / ${main.length} revealed` : 'Sealed' };
  };

  if (land) {
    /* a season × award matrix: columns are the seasons in running order, each
     * read top to bottom (No. 01 … 05 in Season 1, No. 06 … in Season 2, …) */
    const few = main.length < 4;
    return (
      <StoryShell ctx={ctx} section="awards" background="carpet" beams className="aw-story aw-ov aw-ov--main aw-ov--land" decor={<div className="aw-ov__glow" />}>
        <div className="aw-ovl">
          <aside className="aw-ovl__side">
            {head}
            {foot}
          </aside>
          <div
            className={`aw-mx ${few ? 'aw-mx--few' : ''}`}
            style={{
              gridTemplateColumns: `minmax(0, 1.2fr) repeat(${c.seasons.length}, minmax(0, 1fr))`,
              gridTemplateRows: `auto repeat(${Math.max(1, main.length)}, ${few ? '150px' : 'minmax(0, 1fr)'})`,
            }}
          >
            <div className={`aw-mx__corner ${a ? 'anim-fade' : ''}`} style={d(250)}>
              <span>Running Order</span>
              <em>{`${plural(c.seasons.length, 'season')} · ${plural(mainAwards(c).length, 'award')} each`}</em>
            </div>
            {c.seasons.map((s, si) => {
              const sc = seasonCount(s);
              return (
                <header key={s.id} className={`aw-mx__season ${a ? 'anim-in' : ''}`} style={d(300 + si * 120)}>
                  <span className="aw-band__pips" aria-hidden>
                    {c.seasons.map((x) => (
                      <i key={x.id} className={x.id === s.id ? 'is-on' : ''} />
                    ))}
                  </span>
                  <b style={{ fontSize: tier(seasonLabel(c, s.id), [[10, 26], [14, 22], [20, 19]], 18) }}>{seasonLabel(c, s.id)}</b>
                  {s.range.trim() && <small>{s.range.trim()}</small>}
                  {sc.text && <em className={sc.done ? 'is-open' : ''}>{sc.text}</em>}
                </header>
              );
            })}
            {main.map((aw, ri) => (
              <React.Fragment key={aw.id}>
                <div className={`aw-mx__award ${a ? 'anim-fade' : ''}`} style={d(420 + ri * 80)}>
                  <Trophy kind={aw.trophy} size={46} halo={false} />
                  <span style={{ fontSize: tier(aw.name, [[14, 27], [20, 24]], 22) }}>{aw.name}</span>
                </div>
                {c.seasons.map((s, si) => {
                  const o = isOpen(aw, s.id);
                  const w = winnerName(aw, s.id);
                  return (
                    <div key={s.id} className={`aw-mx__cell ${o ? 'is-open' : ''} ${a ? 'anim-fade' : ''}`} style={d(480 + si * 140 + ri * 50)}>
                      <em className="aw-mx__num">{`No. ${pad2(si * main.length + ri + 1)}`}</em>
                      {o ? <i className="aw-chip__star aw-mx__icon" /> : <WaxSeal size={38} />}
                      <span className={`aw-mx__stat ${w ? 'is-name' : ''}`}>{w ?? (o ? 'Revealed' : 'Sealed')}</span>
                    </div>
                  );
                })}
              </React.Fragment>
            ))}
            {!main.length && <div className="aw-mx__empty">Main awards to be announced</div>}
          </div>
        </div>
      </StoryShell>
    );
  }

  return (
    <StoryShell ctx={ctx} section="awards" background="carpet" beams className="aw-story aw-ov aw-ov--main" decor={<div className="aw-ov__glow" />}>
      {head}
      <div className={`aw-ov__group ${a ? 'anim-fade' : ''}`} style={d(250)}>
        <span>Running Order</span>
        <i />
        <em>{`${plural(c.seasons.length, 'season')} · ${plural(mainAwards(c).length, 'award')} each`}</em>
      </div>
      <div className="aw-ovm">
        {c.seasons.map((s, si) => {
          const sc = seasonCount(s);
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
                {sc.text && <em className={`aw-ovm__scount ${sc.done ? 'is-open' : ''}`}>{sc.text}</em>}
              </header>
              <ol className="aw-ovm__awards" style={{ gridTemplateColumns: `repeat(${Math.max(1, main.length)}, minmax(0, 1fr))` }}>
                {main.map((aw, i) => {
                  const o = isOpen(aw, s.id);
                  const w = winnerName(aw, s.id);
                  return (
                    <li key={aw.id} className={`aw-ovm__cell ${o ? 'is-open' : ''}`}>
                      <em className="aw-ovm__num">{i + 1}</em>
                      <div className="aw-ovm__trophy">
                        <Trophy kind={aw.trophy} size={40} halo={false} />
                      </div>
                      <div className="aw-ovm__name" style={{ fontSize: tier(aw.name, main.length > 4 ? [[12, 21], [16, 20]] : [[12, 24], [16, 23], [20, 22]], main.length > 4 ? 19 : 20) }}>
                        <span>{aw.name}</span>
                      </div>
                      <div className="aw-ovm__stat">
                        {o ? <i className="aw-chip__star" /> : <i className="aw-chip__wax" />}
                        <span className={w ? 'is-name' : ''}>{w ?? (o ? 'Revealed' : 'Sealed')}</span>
                      </div>
                    </li>
                  );
                })}
                {!main.length && <li className="aw-ovm__cell aw-ovm__cell--empty">Main awards to be announced</li>}
              </ol>
            </section>
          );
        })}
      </div>
      {foot}
    </StoryShell>
  );
}

/** Programme, part II: the special awards, one winner for all four seasons. */
function OverviewSpecial({ ctx }: { ctx: StoryCtx }) {
  const { c, isOpen, winnerName } = programme(ctx);
  const special = specialAwards(c);
  const open = special.filter((aw) => isOpen(aw, 'all')).length;
  const a = !ctx.still;
  const land = isLandscape(ctx);
  const range = allSeasonsRange(c);
  const cols = land ? 3 : 2;
  const rest = special.length % cols;
  const rows = Math.max(1, Math.ceil(special.length / cols));
  const head = (
    <OvHead
      ctx={ctx}
      kicker="The Ceremony Programme · Part II"
      the="The"
      title="Special Awards"
      lede={special.length ? `${plural(special.length, 'trophy', 'trophies')} · one winner each · all four seasons combined` : 'One winner each · all four seasons combined'}
    />
  );
  const cells = (
    <>
      {special.map((aw, i) => {
        const o = isOpen(aw, 'all');
        const w = winnerName(aw, 'all');
        return (
          <div key={aw.id} className={`aw-ovs__cell ${o ? 'is-open' : ''} ${a ? 'anim-fade' : ''}`} style={d(320 + i * 45)}>
            <Trophy kind={aw.trophy} size={land ? 52 : 56} halo={false} />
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
      {(rest > 0 || !special.length) && (
        <div className="aw-ovs__cell aw-ovs__cell--note" style={{ gridColumn: `span ${special.length ? cols - rest : cols}` }}>
          <WaxSeal size={50} />
          <span>{!special.length ? 'Special awards to be announced' : open === special.length ? 'Every envelope opened on stage' : 'Envelopes opened live on stage'}</span>
        </div>
      )}
    </>
  );

  if (land) {
    return (
      <StoryShell ctx={ctx} section="awards" background="carpet" beams className="aw-story aw-ov aw-ov--special aw-ov--land" decor={<div className="aw-ov__glow" />}>
        <div className="aw-ovl">
          <aside className="aw-ovl__side">
            {head}
            <div className={`aw-ov__group aw-ov__group--side ${a ? 'anim-fade' : ''}`} style={d(250)}>
              <span>All Four Seasons</span>
              {range && <em>{range}</em>}
            </div>
            <OvFoot ctx={ctx} open={open} total={special.length} />
          </aside>
          <div
            className="aw-ovs aw-ovs--land"
            style={{ gridTemplateRows: `repeat(${rows}, ${rows >= 5 ? 'minmax(0, 1fr)' : '132px'})`, alignContent: rows >= 5 ? 'stretch' : 'center' }}
          >
            {cells}
          </div>
        </div>
      </StoryShell>
    );
  }

  return (
    <StoryShell ctx={ctx} section="awards" background="carpet" beams className="aw-story aw-ov aw-ov--special" decor={<div className="aw-ov__glow" />}>
      {head}
      <div className={`aw-ov__group ${a ? 'anim-fade' : ''}`} style={d(250)}>
        <span>All Four Seasons</span>
        <i />
        {range && <em>{range}</em>}
      </div>
      <div className="aw-ovs">{cells}</div>
      <OvFoot ctx={ctx} open={open} total={special.length} />
    </StoryShell>
  );
}

/* ---------------------------------------------------------------- award story */

/** The season ribbon under the title. A main award's season already leads the
 *  page in the kicker above the trophy ("SEASON 1 | MAIN AWARD 1 / 5"), so here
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
  const land = isLandscape(ctx);
  const nameSize = land
    ? tier(award.name, [[10, 100], [14, 88], [18, 78], [22, 68], [28, 60]], 52)
    : tier(award.name, [[10, 124], [14, 108], [18, 94], [22, 82], [28, 72]], 62);
  const descSize = land ? tier(award.description, [[110, 25], [170, 23], [240, 21]], 20) : tier(award.description, [[110, 27], [170, 25], [240, 23]], 21);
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

function Confetti({ delay, className = 'aw-confetti' }: { delay: number; className?: string }) {
  return (
    <div className={className}>
      {CONFETTI.map((p, i) => (
        <i key={i} style={{ left: `${p.x}%`, background: p.c, width: p.w, height: p.w * 0.45, ['--fy' as string]: `${p.y}px`, ['--fr' as string]: `${p.r}deg`, ['--d' as string]: `${delay + p.dl}ms` } as CSSProperties} />
      ))}
    </div>
  );
}

function Revealed({ ctx, place, placement, animate, delay, emptyLabel, solo }: { ctx: StoryCtx; place: Place; placement: Placement; animate: boolean; delay: number; emptyLabel: string; solo?: boolean }) {
  /* the delay is fixed when the card appears, so a later re-render (the next
   * ceremony step) never restarts an animation that already played */
  const [delay0] = useState(delay);
  const player = placementPlayer(ctx.content, placement);
  /* an empty place gets a quiet fade, never the celebratory flash/burst */
  const fx = animate && !!player;
  const name = player?.name ?? '';
  const note = player ? placement.note.trim() : '';
  const win = place === 1;
  const land = isLandscape(ctx);
  const nameSize = win
    ? tier(name, land ? [[8, 54], [11, 48], [15, 41], [20, 35], [26, 30]] : [[8, 62], [11, 54], [15, 46], [20, 40], [26, 34]], land ? 27 : 30)
    : tier(name, land ? [[9, 34], [13, 30], [18, 26], [24, 23]] : [[9, 38], [13, 34], [18, 29], [24, 25]], land ? 20 : 22);
  const noteSize = win ? tier(note, [[50, 25], [90, 23]], 21) : tier(note, [[40, 22], [70, 21]], 20);
  const cls = `aw-card aw-card--${place} ${player ? '' : 'is-tba'} ${fx ? 'is-anim' : animate ? 'is-quiet' : ''}`;
  return (
    <div className={cls} style={d(delay0)}>
      {win && player && <div className="aw-rays" />}
      <div className="aw-por">
        <PlayerPhoto player={player} initialsSize={player ? (win ? 120 : 84) : 0} className="aw-por__img" />
        <i className="aw-por__sheen" />
      </div>
      <div className="aw-medal">
        <span>{solo ? <i className="aw-chip__star" /> : place}</span>
      </div>
      <div className={`aw-name ${win && player ? 'gold-text' : ''}`} style={{ fontSize: player ? nameSize : win ? (land ? 28 : 32) : land ? 22 : 24 }}>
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
          {win && <Confetti delay={delay0 + 250} />}
        </>
      )}
    </div>
  );
}

/** A place not revealed yet. `ghost`: a faint outline behind the sealed
 *  envelope. `onReveal`: live ceremony mode, tapping the seal advances. */
function Concealed({ place, caption, solo, ghost, onReveal, land }: { place: Place; caption?: string; solo?: boolean; ghost?: boolean; onReveal?: () => void; land?: boolean }) {
  const sealSize = land ? (place === 1 ? 92 : 68) : place === 1 ? 110 : 82;
  return (
    <div className={`aw-card aw-card--${place} is-sealed ${ghost ? 'is-ghost' : ''}`}>
      <div className="aw-por aw-por--sealed">
        <span className="aw-por__q">?</span>
        {!ghost &&
          (onReveal ? (
            <button type="button" className="aw-por__seal aw-por__seal--btn story-interactive" onClick={(e) => (e.stopPropagation(), onReveal())} aria-label="Reveal the next place">
              <WaxSeal size={sealSize} />
            </button>
          ) : (
            <div className="aw-por__seal">
              <WaxSeal size={sealSize} />
            </div>
          ))}
      </div>
      <div className="aw-medal">
        <span>{solo ? <i className="aw-chip__star" /> : place}</span>
      </div>
      <div key={caption} className={`aw-name ${caption ? 'aw-name--drum' : 'aw-name--sealed'}`} style={{ fontSize: place === 1 ? (land ? 30 : 34) : land ? 22 : 24 }}>
        {ghost ? '\u00a0' : caption ?? 'Sealed'}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- click to reveal */

/** How the podium is being revealed on this render. */
interface Reveal {
  /** the sealed envelope covers the podium (nothing shown yet) */
  covered: boolean;
  /** the envelope is opening right now (a one-shot overlay, never clickable) */
  opening: boolean;
  /** opened by a tap outside ceremony mode: play 3rd → 2nd → winner by itself */
  sequence: boolean;
  /** on screen: show the tap hint and make the seals clickable */
  live: boolean;
  /** what tapping the seal does (open locally, or the ceremony's next step) */
  onOpen?: () => void;
  /** on screen, after a local tap: put the envelope back (seal it again) */
  onReseal?: () => void;
}

/** On screen after the envelope was opened by a tap: seal it again, e.g. after a test run. */
function ResealButton({ onReseal }: { onReseal?: () => void }) {
  if (!onReseal) return null;
  return (
    <button type="button" className="aw-reseal story-interactive" onClick={(e) => (e.stopPropagation(), onReseal())} aria-label="Seal the envelope again">
      <i className="aw-chip__star" aria-hidden />
      Seal again
    </button>
  );
}

/* After a tap the envelope takes ~1.2 s to open; then the places follow, with a
 * longer drumroll pause before the winner. */
const SEQ_DELAY: Record<Place, number> = { 3: 1200, 2: 2000, 1: 3100 };
const SOLO_DELAY = 1200;
/* the plain animated render (no tap): the original cascade */
const CASCADE_DELAY: Record<Place, number> = { 3: 700, 2: 1150, 1: 1700 };
const OPENING_MS = 1900;

/** Ceremony mode: the presentation owns the reveal step (→ / Space / click).
 *  A tap on a seal asks it for the next step exactly as the → key does, so
 *  the keyboard, a clicker and the seal always agree. */
function advanceCeremony() {
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
}

function RevealEnvelope({ state, main, live, land, onOpen }: { state: 'idle' | 'opening'; main: boolean; live: boolean; land: boolean; onOpen?: () => void }) {
  const id = 'rv' + React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const clickable = state === 'idle' && live && !!onOpen;
  const hint = live ? (main ? 'Tap the seal to reveal the podium' : 'Tap the seal to reveal the winner') : 'The envelope, please…';
  const body = (
    <>
      <svg className="aw-rv__back" viewBox="0 0 640 360" preserveAspectRatio="none" aria-hidden>
        <defs>
          <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3a0d18" />
            <stop offset="1" stopColor="#1a070c" />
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
      </svg>
      <span className="aw-rv__card">
        <i className="aw-chip__star" />
        <b>Official Result</b>
        <small>{main ? 'The Podium' : 'The Winner'}</small>
      </span>
      <svg className="aw-rv__front" viewBox="0 0 640 360" preserveAspectRatio="none" aria-hidden>
        <defs>
          <linearGradient id={`${id}p`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#4a1020" />
            <stop offset="1" stopColor="#22080f" />
          </linearGradient>
        </defs>
        <path d="M5 8 L320 214 L635 8 L635 337 Q635 355 617 355 L23 355 Q5 355 5 337 Z" fill={`url(#${id}p)`} />
        <rect x={18} y={18} width={604} height={324} rx={10} fill="none" stroke="#e0b75a" strokeOpacity=".22" strokeWidth={1.2} />
        <path d="M6 350 L270 176 M634 350 L370 176" stroke="#e0b75a" strokeOpacity=".25" strokeWidth={1.5} />
        <rect x={4} y={4} width={632} height={352} rx={18} fill="none" stroke={`url(#${id}g)`} strokeWidth={3} />
        <text x={320} y={322} textAnchor="middle" fontFamily="Cinzel, serif" fontWeight={700} fontSize={22} letterSpacing="3" fill="#e0b75a" fillOpacity=".8">
          OFFICIAL RESULT · SEALED
        </text>
      </svg>
      <svg className="aw-rv__flap" viewBox="0 0 640 360" preserveAspectRatio="none" aria-hidden>
        <defs>
          <linearGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#5a1426" />
            <stop offset="1" stopColor="#2c0710" />
          </linearGradient>
        </defs>
        <path d="M6 8 L320 214 L634 8 Z" fill={`url(#${id}f)`} stroke={`url(#${id}g)`} strokeWidth={2.4} strokeLinejoin="round" />
        <path d="M40 20 L320 204 L600 20" fill="none" stroke="#e0b75a" strokeOpacity=".3" strokeWidth={1} />
      </svg>
      <span className="aw-rv__seal">
        <WaxSeal size={land ? 118 : 132} />
      </span>
    </>
  );
  return (
    <div className={`aw-rv aw-rv--${state} ${live ? 'is-live' : ''}`}>
      {state === 'opening' && (
        <>
          <div className="aw-rv__rays" />
          <i className="aw-rv__burst" />
        </>
      )}
      {clickable ? (
        <button
          type="button"
          className="aw-rv__env story-interactive"
          onClick={(e) => {
            e.stopPropagation();
            onOpen?.();
          }}
          aria-label={main ? 'Open the envelope and reveal the podium' : 'Open the envelope and reveal the winner'}
        >
          {body}
          <i className="aw-rv__ring" aria-hidden />
        </button>
      ) : (
        <div className="aw-rv__env">{body}</div>
      )}
      <p className="aw-rv__hint">
        {clickable && <i className="aw-rv__tap" aria-hidden />}
        {hint}
      </p>
      {state === 'opening' && <Confetti delay={760} className="aw-confetti aw-rv__confetti" />}
    </div>
  );
}

/** The envelope layer of a podium: sealed (waiting for the tap) or opening. */
function EnvelopeLayer({ reveal, main, land }: { reveal: Reveal; main: boolean; land: boolean }) {
  if (reveal.covered) return <RevealEnvelope state="idle" main={main} live={reveal.live} land={land} onOpen={reveal.onOpen} />;
  if (reveal.opening) return <RevealEnvelope state="opening" main={main} live={false} land={land} />;
  return null;
}

/** Main award, one season: 1st/2nd/3rd. Ceremony steps 0..3: envelope, 3rd, 2nd, winner. */
function Podium({ ctx, result, reveal }: { ctx: StoryCtx; result: AwardResult; reveal: Reveal }) {
  const step = ctx.revealStep;
  const ceremony = step !== undefined;
  const land = isLandscape(ctx);
  /* places revealed one per ceremony step, 3rd → 2nd → winner, skipping a place
   * nobody holds (e.g. a podium with no third place); with nothing entered all
   * three show as "To be announced" */
  const filled = filledPlaces(ctx.content, result);
  const hasWinner = placementFilled(ctx.content, result.first);
  const order: Place[] = hasWinner ? filled : [3, 2, 1];
  /* a winner is in: a place nobody holds is left empty (only its step stands) */
  const vacant = (p: Place) => hasWinner && !order.includes(p);
  const shown = (p: Place) => !reveal.covered && !vacant(p) && (!ceremony || step >= order.indexOf(p) + 1);
  const animate = !ctx.still;
  const delay = (p: Place) => (reveal.sequence ? SEQ_DELAY[p] : ceremony ? (reveal.opening ? SOLO_DELAY : 0) : CASCADE_DELAY[p]);
  const winnerOut = shown(1);
  const emptyLabel = 'To be announced';
  /* the drumroll cue sits under the place the next step reveals */
  const nextP: Place | undefined = !ceremony || reveal.covered || step < 1 ? undefined : order[step];
  const next: Place | undefined = nextP === 3 ? undefined : nextP;
  const caption = next === 2 ? 'And in second place…' : next === 1 ? 'And the winner is…' : undefined;
  const onNext = ceremony && reveal.live ? advanceCeremony : undefined;
  return (
    <div className={`aw-podium ${winnerOut ? 'is-final' : 'is-waiting'} ${reveal.covered ? 'is-covered' : ''}`}>
      <div className="aw-spot" />
      {([2, 1, 3] as Place[]).map((p) => {
        const meta = PLACE_META[p];
        return (
          <div key={p} className={`aw-col aw-col--${p} ${vacant(p) && !reveal.covered ? 'aw-col--vacant' : ''}`}>
            {vacant(p) && !reveal.covered ? (
              <div className="aw-card aw-card--vacant" aria-hidden />
            ) : shown(p) ? (
              <Revealed key="r" ctx={ctx} place={p} placement={result[meta.key]} animate={animate} delay={delay(p)} emptyLabel={emptyLabel} />
            ) : (
              <Concealed key={reveal.covered ? 'g' : 'c'} place={p} caption={p === next ? caption : undefined} ghost={reveal.covered} onReveal={onNext} land={land} />
            )}
            <div className="aw-step">
              <div className="aw-step__top" />
              <div className="aw-step__label">{meta.label}</div>
              {meta.sub && <div className="aw-step__sub">{meta.sub}</div>}
            </div>
          </div>
        );
      })}
      <EnvelopeLayer reveal={reveal} main land={land} />
      <ResealButton onReseal={reveal.onReseal} />
    </div>
  );
}

/** The winner alone (a special award, or a main-award season with no runner-up
 *  entered). Ceremony steps 0..1. */
function WinnerStage({ ctx, result, reveal }: { ctx: StoryCtx; result: AwardResult; reveal: Reveal }) {
  const step = ctx.revealStep;
  const ceremony = step !== undefined;
  const land = isLandscape(ctx);
  const shown = !reveal.covered && (!ceremony || step >= 1);
  const delay = reveal.sequence || (ceremony && reveal.opening) ? SOLO_DELAY : ceremony ? 0 : 900;
  return (
    <div className={`aw-podium aw-podium--solo ${shown ? 'is-final' : 'is-waiting'} ${reveal.covered ? 'is-covered' : ''}`}>
      <div className="aw-spot" />
      <div className="aw-col aw-col--1">
        {shown ? (
          <Revealed key="r" ctx={ctx} place={1} placement={result.first} animate={!ctx.still} delay={delay} emptyLabel="To be announced" solo />
        ) : (
          <Concealed key={reveal.covered ? 'g' : 'c'} place={1} caption="And the winner is…" solo ghost={reveal.covered} land={land} />
        )}
        <div className="aw-step">
          <div className="aw-step__top" />
          <div className="aw-step__label">The Winner</div>
        </div>
      </div>
      <EnvelopeLayer reveal={reveal} main={false} land={land} />
      <ResealButton onReseal={reveal.onReseal} />
    </div>
  );
}

/** Public audience, result not public yet: the sealed poster (no names, no photos). */
function SealedStage({ ctx, award }: { ctx: StoryCtx; award: Award }) {
  const ev = ctx.content.event;
  const date = fmtDate(ev.date);
  const time = fmtTime(ev.time);
  const a = !ctx.still;
  const when = [date, time].filter(Boolean).join(' · ');
  const places: Place[] = isMainAward(award) ? [2, 1, 3] : [1];
  return (
    <>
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
  const land = isLandscape(ctx);
  const hasEntries = entered(award, result);
  /* nothing entered: no envelope to open, in ceremony mode too (the page then
   * declares no reveal steps, see awardStories); show the "To be announced" podium */
  const step = hasEntries ? ctx.revealStep : undefined;
  const ceremony = step !== undefined;
  const live = !!ctx.interactive && !ctx.still;
  /* a viewer thumbnail (concealWinners, not clickable): the closed envelope, so the
   * filmstrip never shows a podium before its seal is tapped */
  const thumb = !!ctx.concealWinners && !live;

  /* local click-to-reveal state (outside ceremony mode) */
  const [opened, setOpened] = useState(false);
  /* the opening overlay: after a tap, or when the ceremony steps from 0 to 1 */
  const [opening, setOpening] = useState(false);
  const [seenStep, setSeenStep] = useState(step);
  if (seenStep !== step) {
    setSeenStep(step);
    setOpening(live && seenStep === 0 && step !== undefined && step >= 1);
  }
  useEffect(() => {
    if (!opening) return;
    const t = window.setTimeout(() => setOpening(false), OPENING_MS);
    return () => window.clearTimeout(t);
  }, [opening]);

  const covered = !sealed && (ceremony ? step <= 0 : (live || thumb) && hasEntries && !opened);
  const reveal: Reveal = {
    covered,
    opening: opening && !covered,
    sequence: !ceremony && opened,
    live,
    onOpen: ceremony
      ? advanceCeremony
      : () => {
          setOpened(true);
          setOpening(true);
        },
    onReseal:
      live && !ceremony && opened && !opening
        ? () => {
            setOpened(false);
            setOpening(false);
          }
        : undefined,
  };
  const stageCtx = step === ctx.revealStep ? ctx : { ...ctx, revealStep: step };
  const sparkles = land
    ? ([[20, 40, 0.8], [1640, 60, 1], [-20, 640, 0.6], [1660, 620, 0.7]] as [number, number, number][])
    : ([[30, 60, 0.8], [840, 130, 1], [-30, 720, 0.6], [900, 640, 0.7]] as [number, number, number][]);
  return (
    <StoryShell
      ctx={ctx}
      section="awards"
      background={sealed ? 'velvet' : 'carpet'}
      beams
      className={`aw-story aw-award ${sealed ? 'aw-award--sealed' : ''} ${covered ? 'aw-award--covered' : ''} aw-award--${award.group}`}
      decor={<div className="aw-award__glow" />}
    >
      <AwardHeader ctx={ctx} award={award} rkey={rkey} />
      <div className="aw-stage">
        {sealed ? (
          <SealedStage ctx={ctx} award={award} />
        ) : usesPodium(ctx.content, award, result) ? (
          <Podium ctx={stageCtx} result={result} reveal={reveal} />
        ) : (
          <WinnerStage ctx={stageCtx} result={result} reveal={reveal} />
        )}
      </div>
      {!sealed && !covered && step === undefined && <Sparkles points={sparkles} />}
    </StoryShell>
  );
}

/** Something to reveal: any place of a main award's podium, a special award's winner. */
const entered = (_a: Award, r: AwardResult) => resultHasPlacements(r);
/** A podium when a runner-up or third place is entered (or, for a main award,
 *  while nothing is entered yet); otherwise the winner stands alone. */
const usesPodium = (c: Content, a: Award, r: AwardResult) => hasRunnersUp(c, r) || (isMainAward(a) && !placementFilled(c, r.first));
const revealStepsOf = (c: Content, a: Award, key: ResultKey) => {
  const r = getResult(a, key);
  if (!entered(a, r)) return undefined;
  if (!usesPodium(c, a, r)) return 1;
  return placementFilled(c, r.first) ? filledPlaces(c, r).length : 3;
};
const hasEntries = (a: Award, key: ResultKey) => entered(a, getResult(a, key));

const storyTitle = (c: Content, a: Award, key: ResultKey) => (key === 'all' ? a.name : `${seasonLabel(c, key)} · ${a.name}`);

export function awardStories(content: Content): StoryDef[] {
  /* enabled awards only: a switched-off award has no page anywhere */
  const main = mainAwards(content);
  const special = specialAwards(content);
  const page = (a: Award, key: ResultKey): StoryDef => {
    const id = resultStoryId(a, key);
    return {
      id,
      section: 'awards',
      title: storyTitle(content, a, key),
      /* nothing entered → no steps: the ceremony shows the "To be announced"
       * podium at once instead of an envelope that opens on nothing */
      revealSteps: revealStepsOf(content, a, key),
      /* keyed by page: the tap-to-reveal state never carries over to the next award */
      render: (ctx) => <AwardStory key={id} ctx={ctx} awardId={a.id} rkey={key} fallback={a} />,
    };
  };
  return [
    { id: 'awards-overview', section: 'awards', title: 'The Golden Night · Main Awards', render: (ctx) => <OverviewMain ctx={ctx} /> },
    // season by season: Season 1 → its main awards (Sócrates … Women's Ballon d'Or), then Season 2, …
    ...content.seasons.flatMap((season) => main.map((a) => page(a, season.id))),
    { id: 'awards-overview-special', section: 'awards', title: 'The Special Awards', render: (ctx) => <OverviewSpecial ctx={ctx} /> },
    ...special.map((a) => page(a, 'all')),
  ];
}
