import React, { type CSSProperties } from 'react';
import type { Award, Content, Placement, Player } from '../../types';
import type { StoryCtx, StoryDef } from '../../stories/types';
import { StoryShell, PlayerPhoto, Ph, DiamondRule, Sparkles, d, isEmpty } from '../../components/story';
import { Trophy } from '../../components/trophies';
import './awards.css';

/* ============================================================================
 * PAGE 6 — AWARDS & WINNERS · The Golden Night
 *  - awards-overview : the ceremony programme (4 main + 17 special awards)
 *  - award-<id>      : one winner announcement per award (revealSteps: 3)
 *
 * Visibility:
 *  - public audience + award not revealed → sealed poster (no names/photos;
 *    the published data has no results for it anyway).
 *  - otherwise the entered placements; empty ones read "To be announced".
 *  - ceremony mode (revealStep 0..3): 3rd → 2nd → winner, one click at a time.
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

function groupInfo(c: Content, award: Award) {
  const list = c.awards.filter((a) => a.group === award.group);
  const pad = (n: number) => String(n).padStart(2, '0');
  return { label: award.group === 'main' ? 'Main Award' : 'Special Award', pos: `${pad(list.indexOf(award) + 1)} / ${pad(list.length)}` };
}

/* ---------------------------------------------------------------- shared bits */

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
          <stop offset="0" stopColor="#ff8c9c" />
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
      <circle cx={50} cy={50} r={33} fill="none" stroke="#ff9aa8" strokeOpacity=".35" strokeWidth={1} transform="translate(-.8 -.8)" />
      {label ? (
        <text x={50} y={62} textAnchor="middle" fontFamily="Cinzel, serif" fontWeight={900} fontSize={34} fill={`url(#${id}g)`}>
          {label}
        </text>
      ) : (
        <path d="M50 68 C36 58 30 50 30 42 a10 10 0 0 1 20 -3 a10 10 0 0 1 20 3 c0 8 -6 16 -20 26z" fill={`url(#${id}g)`} stroke="#5a0717" strokeWidth={1} />
      )}
      <ellipse cx={34} cy={28} rx={12} ry={6} transform="rotate(-35 34 28)" fill="#fff" opacity=".22" />
    </svg>
  );
}

function StatusChip({ revealed }: { revealed: boolean }) {
  return revealed ? (
    <span className="aw-chip aw-chip--open">
      <i className="aw-chip__star" /> Revealed
    </span>
  ) : (
    <span className="aw-chip aw-chip--sealed">
      <i className="aw-chip__wax" /> Sealed
    </span>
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

function Overview({ ctx }: { ctx: StoryCtx }) {
  const c = ctx.content;
  const main = c.awards.filter((a) => a.group === 'main');
  const special = c.awards.filter((a) => a.group === 'special');
  /* In ceremony mode the programme is shown before the envelopes are opened on
   * stage: every award reads as sealed, whatever its draft "Revealed" flag, so
   * the overview never spoils a winner ahead of that award's 3rd → 2nd → 1st. */
  const ceremony = isCeremony(ctx);
  const isOpen = (aw: Award) => !ceremony && aw.revealed;
  const revealedCount = c.awards.filter(isOpen).length;
  const a = !ctx.still;
  const allRevealed = c.awards.length > 0 && revealedCount === c.awards.length;
  const winnerName = (aw: Award) => (isOpen(aw) ? playerOf(c, aw.first.playerId)?.name : undefined);
  return (
    <StoryShell ctx={ctx} section="awards" background="carpet" beams className="aw-story aw-ov" decor={<div className="aw-ov__glow" />}>
      <div className={`aw-ov__head ${a ? 'anim-in' : ''}`} style={d(0)}>
        <div className="kicker">The Ceremony Programme</div>
        <h1 className="aw-ov__title">
          <span className="aw-ov__the display-i">The</span>
          <span className="display gold-text">Golden Night</span>
        </h1>
        <p className="aw-ov__lede">
          {allRevealed
            ? `${c.awards.length} trophies · seven players · every envelope opened`
            : `${c.awards.length} trophies · seven players · one sealed envelope per category`}
        </p>
      </div>

      <div className={`aw-ov__group ${a ? 'anim-fade' : ''}`} style={d(250)}>
        <span>Main Awards</span>
        <i />
        <em>{String(main.length).padStart(2, '0')}</em>
      </div>
      <div className="aw-ov__main">
        {main.map((aw, i) => {
          const w = winnerName(aw);
          return (
            <div key={aw.id} className={`aw-ov__mcard ${a ? 'anim-in' : ''}`} style={d(320 + i * 110)}>
              <div className="aw-ov__mtrophy">
                <Trophy kind={aw.trophy} size={124} />
              </div>
              <div className="aw-ov__mname" style={{ fontSize: tier(aw.name, [[22, 26], [30, 23], [38, 20]], 18) }}>
                <span>{aw.name}</span>
              </div>
              <div className="aw-ov__msub">
                <span>{aw.subtitle}</span>
              </div>
              <div className="aw-ov__mwin">{w ?? ''}</div>
              <StatusChip revealed={isOpen(aw)} />
            </div>
          );
        })}
      </div>

      <div className={`aw-ov__group ${a ? 'anim-fade' : ''}`} style={d(700)}>
        <span>Special Awards</span>
        <i />
        <em>{String(special.length).padStart(2, '0')}</em>
      </div>
      <div className="aw-ov__grid">
        {special.map((aw, i) => {
          const w = winnerName(aw);
          return (
            <div key={aw.id} className={`aw-ov__scell ${isOpen(aw) ? 'is-open' : ''} ${a ? 'anim-fade' : ''}`} style={d(760 + i * 45)}>
              <Trophy kind={aw.trophy} size={50} halo={false} />
              <div className="aw-ov__stext">
                <div className="aw-ov__sname">
                  <span>{aw.name}</span>
                </div>
                <div className="aw-ov__sstat">
                  {isOpen(aw) ? <i className="aw-chip__star" /> : <i className="aw-chip__wax" />}
                  <span>{w ?? (isOpen(aw) ? 'Revealed' : 'Sealed')}</span>
                </div>
              </div>
            </div>
          );
        })}
        {special.length % 3 !== 0 && (
          <div className="aw-ov__scell aw-ov__scell--note" style={{ gridColumn: `span ${3 - (special.length % 3)}` }}>
            <WaxSeal size={46} />
            <span>{allRevealed ? 'Every envelope opened on stage' : 'Envelopes opened live on stage'}</span>
          </div>
        )}
      </div>

      <div className={`aw-ov__foot ${a ? 'anim-fade' : ''}`} style={d(1500)}>
        <DiamondRule />
        <p>
          {revealedCount === 0
            ? 'All results sealed · revealed live at the ceremony'
            : allRevealed
              ? 'All results revealed · thank you for a golden night'
              : `${revealedCount} of ${c.awards.length} revealed · the rest live at the ceremony`}
        </p>
      </div>
    </StoryShell>
  );
}

/* ---------------------------------------------------------------- award story */

function AwardHeader({ ctx, award }: { ctx: StoryCtx; award: Award }) {
  const g = groupInfo(ctx.content, award);
  const a = !ctx.still && ctx.revealStep === undefined;
  const nameSize = tier(award.name, [[10, 124], [14, 108], [18, 94], [22, 82], [28, 72]], 62);
  const descSize = tier(award.description, [[110, 28], [170, 26], [240, 24]], 22);
  return (
    <div className="aw-head">
      <div className={`aw-group ${a ? 'anim-fade' : ''}`} style={d(0)}>
        <i />
        <span>{g.label}</span>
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
      {!isEmpty(award.description) && (
        <p className={`aw-desc ${a ? 'anim-fade' : ''}`} style={{ ...d(460), fontSize: descSize }}>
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

function Revealed({ ctx, place, placement, animate, delay, emptyLabel }: { ctx: StoryCtx; place: Place; placement: Placement; animate: boolean; delay: number; emptyLabel: string }) {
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
        <span>{place}</span>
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

function Concealed({ place, caption }: { place: Place; caption?: string }) {
  return (
    <div className={`aw-card aw-card--${place} is-sealed`}>
      <div className="aw-por aw-por--sealed">
        <span className="aw-por__q">?</span>
        <div className="aw-por__seal">
          <WaxSeal size={place === 1 ? 110 : 82} />
        </div>
      </div>
      <div className="aw-medal">
        <span>{place}</span>
      </div>
      <div key={caption} className={`aw-name ${caption ? 'aw-name--drum' : 'aw-name--sealed'}`} style={{ fontSize: place === 1 ? 34 : 24 }}>
        {caption ?? 'Sealed'}
      </div>
    </div>
  );
}

function Podium({ ctx, award }: { ctx: StoryCtx; award: Award }) {
  const step = ctx.revealStep;
  const ceremony = step !== undefined;
  const shown = (p: Place) => !ceremony || step >= 4 - p;
  const animate = !ctx.still;
  const baseDelay: Record<Place, number> = ceremony ? { 1: 0, 2: 0, 3: 0 } : { 3: 700, 2: 1150, 1: 1700 };
  const winnerOut = shown(1);
  /* revealed award with a winner: an empty 2nd/3rd place is final, not pending */
  const emptyLabel = award.revealed && playerOf(ctx.content, award.first.playerId) ? 'Not awarded' : 'To be announced';
  const caption = !ceremony ? undefined : step <= 0 ? 'The envelopes, please…' : step === 1 ? 'And in second place…' : 'And the winner is…';
  return (
    <div className={`aw-podium ${winnerOut ? 'is-final' : 'is-waiting'}`}>
      <div className="aw-spot" />
      {([2, 1, 3] as Place[]).map((p) => {
        const meta = PLACE_META[p];
        return (
          <div key={p} className={`aw-col aw-col--${p}`}>
            {shown(p) ? (
              <Revealed key="r" ctx={ctx} place={p} placement={award[meta.key]} animate={animate} delay={baseDelay[p]} emptyLabel={emptyLabel} />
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

function SealedPoster({ ctx, award }: { ctx: StoryCtx; award: Award }) {
  const ev = ctx.content.event;
  const date = fmtDate(ev.date);
  const time = fmtTime(ev.time);
  const a = !ctx.still;
  const when = [date, time].filter(Boolean).join(' · ');
  return (
    <>
      <AwardHeader ctx={ctx} award={award} />
      <div className={`aw-env ${a ? 'anim-zoom' : ''}`} style={d(560)}>
        <Envelope />
        <div className="aw-env__seal">
          <WaxSeal size={150} />
        </div>
      </div>
      <div className={`aw-sealed-copy ${a ? 'anim-in' : ''}`} style={d(760)}>
        <div className="aw-sealed-copy__k">Winner revealed at</div>
        <div className="aw-sealed-copy__t display-i">the Golden Night</div>
        <div className="aw-sealed-copy__when">
          <Ph value={when} fallback="Live at the ceremony" />
          <span className="aw-dot" />
          <span>{ev.location || 'Chicago, IL'}</span>
        </div>
      </div>
      <div className={`aw-ghosts ${a ? 'anim-fade' : ''}`} style={d(900)}>
        {([2, 1, 3] as Place[]).map((p) => (
          <div key={p} className={`aw-ghost aw-ghost--${p}`}>
            <div className="aw-ghost__fig">
              <PlayerPhoto initialsSize={0} />
            </div>
            <div className="aw-ghost__step">
              <span>{PLACE_META[p].ord}</span>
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

function AwardStory({ ctx, awardId, fallback }: { ctx: StoryCtx; awardId: string; fallback: Award }) {
  const award = ctx.content.awards.find((x) => x.id === awardId) ?? fallback;
  const sealed = ctx.audience === 'public' && !award.revealed;
  return (
    <StoryShell
      ctx={ctx}
      section="awards"
      background={sealed ? 'velvet' : 'carpet'}
      beams
      className={`aw-story aw-award ${sealed ? 'aw-award--sealed' : ''} aw-award--${award.group}`}
      decor={<div className="aw-award__glow" />}
      footRight={`${award.group === 'main' ? 'Main' : 'Special'} · ${groupInfo(ctx.content, award).pos}`}
    >
      {sealed ? (
        <SealedPoster ctx={ctx} award={award} />
      ) : (
        <>
          <AwardHeader ctx={ctx} award={award} />
          <Podium ctx={ctx} award={award} />
        </>
      )}
      {!sealed && ctx.revealStep === undefined && <Sparkles points={[[30, 60, 0.8], [840, 130, 1], [-30, 720, 0.6], [900, 640, 0.7]]} />}
    </StoryShell>
  );
}

export function awardStories(content: Content): StoryDef[] {
  const stories: StoryDef[] = [
    { id: 'awards-overview', section: 'awards', title: 'The Golden Night', render: (ctx) => <Overview ctx={ctx} /> },
    ...content.awards.map(
      (a): StoryDef => ({
        id: `award-${a.id}`,
        section: 'awards',
        title: a.name,
        revealSteps: 3,
        render: (ctx) => <AwardStory ctx={ctx} awardId={a.id} fallback={a} />,
      }),
    ),
  ];
  return stories;
}
