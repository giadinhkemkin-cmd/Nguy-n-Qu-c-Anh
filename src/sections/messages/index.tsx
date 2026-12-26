import React, { type CSSProperties } from 'react';
import type { Content, Message, Player } from '../../types';
import type { StoryCtx, StoryDef } from '../../stories/types';
import { isLandscape } from '../../stories/types';
import { StoryShell, PlayerPhoto, Ph, BrandMark, Sparkles, isEmpty, d } from '../../components/story';
import './messages.css';

/* ============================================================================
 * PAGE 7 — MESSAGES TO FANS · "A Message from the Players"
 *  - messages-intro      editorial magazine cover with a mosaic of portraits
 *  - message-<playerId>  one personal letter per player
 * Every value comes from the admin. Empty values render as placeholders.
 * ========================================================================== */

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
const roman = (n: number) => ROMAN[n - 1] ?? String(n);
const pad2 = (n: number) => String(n).padStart(2, '0');
const useUid = () => React.useId().replace(/:/g, '');

/** "Chicago, IL" → "Chicago" */
function city(content: Content) {
  const loc = (content.event.location || '').split(',')[0].trim();
  return loc || 'Chicago';
}

/** Year of the event date, or 2026. */
function year(content: Content) {
  const m = /^(\d{4})-/.exec(content.event.date || '');
  return m ? m[1] : '2026';
}

/** Season of the event date (Chicago, northern hemisphere), or '' when no valid date is set. */
function season(content: Content) {
  const m = /^\d{4}-(\d{2})-/.exec(content.event.date || '');
  const mo = m ? Number(m[1]) : 0;
  if (mo < 1 || mo > 12) return '';
  return mo === 12 || mo <= 2 ? 'Winter' : mo <= 5 ? 'Spring' : mo <= 8 ? 'Summer' : 'Autumn';
}

/* ---------------------------------------------------------------------------
 * Ornaments
 * ------------------------------------------------------------------------- */

/* Match-ball emblem geometry (100×100 seal, centred at 50,50). */
const BALL_R = 22;
const ballAng = (k: number) => ((-90 + k * 72) * Math.PI) / 180;
const ballPt = (cx: number, cy: number, r: number, a: number) => `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
const pentagon = (cx: number, cy: number, r: number, rot: number) => `M${[0, 1, 2, 3, 4].map((k) => ballPt(cx, cy, r, rot + ballAng(k))).join(' L')} Z`;
const BALL_CORE = pentagon(50, 50, 7.6, 0);
const BALL_EDGE = [0, 1, 2, 3, 4].map((k) => pentagon(50 + (BALL_R + 2.4) * Math.cos(ballAng(k)), 50 + (BALL_R + 2.4) * Math.sin(ballAng(k)), 7.6, Math.PI)).join(' ');
const BALL_SEAMS = [0, 1, 2, 3, 4].map((k) => `M${ballPt(50, 50, 7.6, ballAng(k))} L${ballPt(50, 50, BALL_R + 2.4 - 7.6, ballAng(k))}`).join(' ');

/** Crimson wax seal pressed with a golden match ball. */
function WaxSeal({ size = 150, className, style }: { size?: number; className?: string; style?: CSSProperties }) {
  const id = useUid();
  // irregular blob edge
  const pts: string[] = [];
  const n = 28;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = 46 + (i % 2 ? 2.6 : -1.2) + ((i * 7) % 5) * 0.5;
    pts.push(`${(50 + Math.cos(a) * r).toFixed(2)},${(50 + Math.sin(a) * r).toFixed(2)}`);
  }
  return (
    <svg className={className} style={style} width={size} height={size} viewBox="0 0 100 100" aria-hidden>
      <defs>
        <radialGradient id={`ws${id}`} cx="38%" cy="32%" r="75%">
          <stop offset="0" stopColor="#e0475d" />
          <stop offset=".45" stopColor="#a5132d" />
          <stop offset="1" stopColor="#4a0613" />
        </radialGradient>
        <radialGradient id={`wg${id}`} cx="35%" cy="30%" r="80%">
          <stop offset="0" stopColor="#fff6d4" />
          <stop offset=".5" stopColor="#e2b84a" />
          <stop offset="1" stopColor="#7a5514" />
        </radialGradient>
      </defs>
      <polygon points={pts.join(' ')} fill={`url(#ws${id})`} />
      <circle cx="50" cy="50" r="35" fill="none" stroke="#3c0510" strokeOpacity=".55" strokeWidth="2.4" />
      <circle cx="50" cy="50" r="31.5" fill="none" stroke={`url(#wg${id})`} strokeOpacity=".7" strokeWidth="1" />
      {/* the emblem: a gold match ball (central pentagon, seams, outer pentagons cut by the rim) */}
      <clipPath id={`wb${id}`}>
        <circle cx="50" cy="50" r={BALL_R} />
      </clipPath>
      <circle cx="50" cy="50" r={BALL_R} fill={`url(#wg${id})`} />
      <g clipPath={`url(#wb${id})`} fill="#4a0613" stroke="#4a0613" strokeWidth="0.9" strokeLinejoin="round">
        <path d={BALL_CORE} />
        <path d={BALL_EDGE} />
        <path d={BALL_SEAMS} fill="none" />
      </g>
      <circle cx="50" cy="50" r={BALL_R} fill="none" stroke="#3c0510" strokeOpacity=".8" strokeWidth="1.3" />
      <ellipse cx="36" cy="30" rx="10" ry="5" fill="#fff" opacity=".18" transform="rotate(-30 36 30)" />
    </svg>
  );
}

/** Gold paper clip. */
function PaperClip({ className }: { className?: string }) {
  const id = useUid();
  return (
    <svg className={className} viewBox="0 0 40 120" width="40" height="120" aria-hidden>
      <defs>
        <linearGradient id={`pc${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff4c6" />
          <stop offset=".35" stopColor="#dcb04a" />
          <stop offset=".7" stopColor="#8f6a1c" />
          <stop offset="1" stopColor="#f1d27a" />
        </linearGradient>
      </defs>
      <path
        d="M27 34 V96 a7 7 0 0 1 -14 0 V18 a11 11 0 0 1 22 0 V100 a15 15 0 0 1 -30 0 V40"
        fill="none"
        stroke={`url(#pc${id})`}
        strokeWidth="3.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Large decorative quotation mark (SVG so it renders identically everywhere). */
function QuoteMark({ className, close }: { className?: string; close?: boolean }) {
  const id = useUid();
  return (
    <svg className={className} viewBox="0 0 120 90" aria-hidden style={close ? { transform: 'rotate(180deg)' } : undefined}>
      <defs>
        <linearGradient id={`qm${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c8233f" />
          <stop offset="1" stopColor="#6d0b1d" />
        </linearGradient>
      </defs>
      <path
        fill={`url(#qm${id})`}
        d="M48 8 C24 14 6 32 6 58 c0 17 11 28 25 28 c13 0 22-9 22-21 c0-12-9-20-20-20 c-3 0-5 0-7 1 c2-14 11-24 25-30z M110 8 C86 14 68 32 68 58 c0 17 11 28 25 28 c13 0 22-9 22-21 c0-12-9-20-20-20 c-3 0-5 0-7 1 c2-14 11-24 25-30z"
      />
    </svg>
  );
}

/* ---------------------------------------------------------------------------
 * Intro: magazine cover
 * ------------------------------------------------------------------------- */

function splitColumns<T>(items: T[]): [T[], T[], T[]] {
  const n = items.length;
  const b = Math.floor(n / 3);
  const r = n % 3;
  // 7 → 2·3·2, 8 → 3·2·3: the extra tiles go to the middle (r=1) or the outer columns (r=2)
  const sizes = r === 1 ? [b, b + 1, b] : r === 2 ? [b + 1, b, b + 1] : [b, b, b];
  return [items.slice(0, sizes[0]), items.slice(sizes[0], sizes[0] + sizes[1]), items.slice(sizes[0] + sizes[1])];
}

function CoverTile({ player, n, delay }: { player: Player; n: number; delay: number }) {
  const name = player.name || 'Player';
  return (
    <figure className="msg-tile anim-zoom" style={d(delay)}>
      <PlayerPhoto player={player} className="msg-tile__photo" initialsSize={92} />
      <span className="msg-tile__no">{roman(n)}</span>
      <figcaption className="msg-tile__cap">
        <span className={`msg-tile__name ${name.length > 14 ? 'is-long' : ''}`}>{name}</span>
        <span className="msg-tile__nick">{isEmpty(player.nickname) ? `Letter Nº ${pad2(n)}` : player.nickname}</span>
      </figcaption>
    </figure>
  );
}

function IntroStory({ ctx }: { ctx: StoryCtx }) {
  const { content } = ctx;
  /* a hidden letter page (e.g. a player with no message) leaves the cover too;
   * every letter keeps its own number */
  const numbered = content.players.map((p, i) => ({ p, n: i + 1 })).filter(({ p }) => !content.pages[`message-${p.id}`]?.hidden);
  const players = numbered.map(({ p }) => p);
  const cols = splitColumns(numbered);
  const written = players.filter((p) => !isEmpty(content.messages[p.id]?.body)).length;
  const writtenWord = WORDS[written] ?? String(written);
  const seasonWord = season(content);
  const land = isLandscape(ctx);

  const mast = (
    <div className="msg-cover__mast anim-fade" style={d(0)}>
      <span>Special Issue</span>
      <i />
      <span>
        Nº 07 · {seasonWord ? `${seasonWord} ` : ''}
        {year(content)}
      </span>
    </div>
  );

  const title = (
    <div className="msg-cover__title">
      <div className="msg-cover__a anim-in" style={d(120)}>
        <span className="gold-text">A Message</span>
      </div>
      <div className="msg-cover__from anim-in" style={d(260)}>
        <span className="msg-cover__line" />
        <span>from the Players</span>
        <span className="msg-cover__line" />
      </div>
    </div>
  );

  const mosaic = (
    <div className="msg-mosaic">
      {cols.map((col, ci) => (
        <div key={ci} className={`msg-mosaic__col msg-mosaic__col--${ci}`}>
          {col.map(({ p, n }) => (
            <CoverTile key={p.id} player={p} n={n} delay={380 + n * 90} />
          ))}
          {col.length === 0 && <div className="msg-tile ph-box">Portraits to be announced</div>}
        </div>
      ))}
      <div className="msg-cover__badge anim-fade" style={d(900)}>
        <b>Exclusive</b>
        <span>In their own words</span>
      </div>
      <div className="msg-cover__seal">
        <div className="anim-zoom" style={d(1200)}>
          <WaxSeal size={150} />
        </div>
      </div>
    </div>
  );

  const sub = (
    <div className="msg-cover__sub anim-in" style={d(1100)}>
      <div className="msg-cover__subline">
        {written > 0 ? (
          <>
            <em>
              {writtenWord} {written === 1 ? 'letter' : 'letters'}
            </em>{' '}
            to the fans
          </>
        ) : (
          <>
            <em>Messages</em> to the fans
          </>
        )}
      </div>
      <div className="msg-cover__tags">
        <span>Portrait</span>
        <b />
        <span>Name</span>
        <b />
        <span>Message</span>
      </div>
      <div className="msg-cover__count">
        {written > 0 ? (
          <>
            {written} of {players.length} messages published
          </>
        ) : (
          <>Messages to be announced</>
        )}
      </div>
    </div>
  );

  return (
    <StoryShell
      ctx={ctx}
      section="messages"
      background="carpet"
      beams
      className="msg-story msg-cover"
      decor={
        <div className="msg-cover__decor">
          <div className="msg-cover__glow" />
          <Sparkles
            points={
              land
                ? [
                    [150, 196, 0.8],
                    [720, 222, 1.1],
                    [1850, 950, 0.7],
                    [62, 900, 0.8],
                    [700, 930, 0.6],
                  ]
                : [
                    [132, 330, 0.8],
                    [940, 300, 1.1],
                    [1004, 1610, 0.7],
                    [62, 1560, 0.8],
                    [560, 1700, 0.6],
                  ]
            }
          />
        </div>
      }
    >
      {land ? (
        <div className="msg-cover__land">
          <div className="msg-cover__side">
            {mast}
            {title}
            {sub}
          </div>
          {mosaic}
        </div>
      ) : (
        <>
          {mast}
          {title}
          {mosaic}
          {sub}
        </>
      )}
    </StoryShell>
  );
}

/* ---------------------------------------------------------------------------
 * Letter page
 * ------------------------------------------------------------------------- */

interface Tier {
  key: string;
  size: number;
  lh: number;
  /** italic pull-quote treatment (centered, big quote marks) */
  italic: boolean;
  /** longest message (characters) allowed in this tier */
  max: number;
}

/* Length-based size tiers. A short message is set like a pull-quote, a long
 * one like a letter. The tier is chosen by MEASURING the rendered text in the
 * DOM (see MessageFlow): the largest tier allowed by the message length whose
 * text actually fits the letter wins; if even the smallest tier does not fit,
 * the text is clamped (binary search on the number of characters) and ends
 * with an ellipsis. All of this happens in layout effects, before paint and
 * before an export clones the node. */
const TIERS: Tier[] = [
  { key: 't1', size: 70, lh: 1.16, italic: true, max: 130 },
  { key: 't2', size: 58, lh: 1.2, italic: true, max: 230 },
  { key: 't3', size: 47, lh: 1.26, italic: true, max: 380 },
  { key: 't4', size: 39, lh: 1.38, italic: false, max: 560 },
  { key: 't5', size: 34, lh: 1.42, italic: false, max: 760 },
  { key: 't6', size: 30, lh: 1.44, italic: false, max: 980 },
  { key: 't7', size: 27, lh: 1.44, italic: false, max: 1200 },
  { key: 't8', size: 25, lh: 1.42, italic: false, max: Infinity },
];

/** Text area of the letter (see .msg-flow): 1080 − 2·90 − 2·58 wide, ≈780 tall. */
const FLOW_W = 784;
const FLOW_H = 760;
/** Landscape letter text area (see .story--landscape .msg-paper): 1120 − 2·58 wide, ≈510 tall. */
const FLOW_W_LAND = 1004;
const FLOW_H_LAND = 510;

function headlineSize(h: string) {
  const caps = h.replace(/[^A-Z]/g, '').length > h.length * 0.5;
  const n = h.length * (caps ? 1.35 : 1);
  if (n <= 26) return 54;
  if (n <= 44) return 46;
  if (n <= 70) return 40;
  return 34;
}
const headlinePx = (h: string, short: boolean) => (short ? Math.min(headlineSize(h), 46) : headlineSize(h));

/** Per-character advance of Playfair Display in em (approximate, slightly pessimistic). */
function textEm(s: string) {
  let w = 0;
  for (const ch of s) {
    if (ch === ' ') w += 0.26;
    else if (/[A-ZÀ-ÝĐ0-9MW@&%]/.test(ch)) w += 0.7;
    else if (/[a-zà-ỹđ]/.test(ch)) w += 0.47;
    else if (/[.,;:'’!|()\-–]/.test(ch)) w += 0.3;
    else if (ch.codePointAt(0)! > 0x2000)
      w += 1.1; // emoji / symbols
    else w += 0.55;
  }
  return w;
}

/** Fallback estimate, used only when the story is not laid out (e.g. hidden). */
function estimateHeight(paras: string[], headline: string, t: Tier, drop: boolean, compact: boolean, flowW = FLOW_W) {
  const em = t.size * (t.italic ? 0.95 : 1);
  const width = flowW - (t.italic ? 20 : 0);
  let lines = 0;
  paras.forEach((p, i) => {
    const w = textEm(p) * em + (drop && i === 0 ? t.size * 4 * 3 : 0);
    lines += Math.max(1, Math.ceil(w / width));
  });
  const gap = t.italic ? (compact ? 0.2 : 0.4) : compact ? 0.3 : 0.62;
  let h = lines * t.size * t.lh + Math.max(0, paras.length - 1) * t.size * gap;
  if (t.italic) h += 40 + (72 + 18) * 2; // padding + open/close quote marks
  if (headline) {
    const hs = headlinePx(headline, t.italic);
    const hl = Math.min(2, Math.ceil((textEm(headline) * hs * 0.95) / flowW));
    h += hl * hs * 1.12 + 26 + 24;
  }
  return h;
}

function trimEnd(s: string) {
  return s.replace(/[\s,.;:!?—–-]+$/, '');
}

function clampText(s: string, max: number): string {
  if (s.length <= max) return s;
  let t = s.slice(0, Math.max(0, max));
  const sp = t.lastIndexOf(' ');
  if (sp > max - 40) t = t.slice(0, sp);
  return trimEnd(t) + '…';
}

/** Keep the first `budget` characters of the message, ending with an ellipsis. */
function clampParas(paras: string[], budget: number): string[] {
  const out: string[] = [];
  let left = budget;
  for (const p of paras) {
    if (p.length <= left) {
      out.push(p);
      left -= p.length;
      continue;
    }
    if (left >= 24 || out.length === 0) out.push(clampText(p, Math.max(left, 12)));
    else out[out.length - 1] = trimEnd(out[out.length - 1]) + ' …';
    break;
  }
  return out;
}

function splitParas(body: string) {
  return body
    .replace(/\r\n/g, '\n')
    .trim()
    .split(/\n\s*\n/)
    .map((p) =>
      p
        .replace(/\s*\n\s*/g, ' ')
        .replace(/\s+/g, ' ')
        .trim(),
    )
    .filter(Boolean);
}

/** Drop cap only for letter tiers, when the first paragraph is long enough to wrap around it (3+ lines). */
const hasDrop = (first: string, t: Tier, flowW = FLOW_W) => !t.italic && /^[A-Za-zÀ-ỹ]/.test(first) && textEm(first) * t.size > flowW * 3.4;

interface FlowState {
  /** tier index */
  idx: number;
  /** character budget (Infinity = full message) */
  budget: number;
  /** binary-search bounds for the clamp (lo always fits, hi never does) */
  lo: number;
  hi: number;
  stage: 'tier' | 'clamp' | 'done';
  /** many short paragraphs that do not fit: set them run-in, separated by an ornament */
  runin: boolean;
}

function MessageFlow({ body, headline, land }: { body: string; headline: string; land?: boolean }) {
  const flowW = land ? FLOW_W_LAND : FLOW_W;
  const flowH = land ? FLOW_H_LAND : FLOW_H;
  const paras0 = React.useMemo(() => splitParas(body), [body]);
  const chars = paras0.join(' ').length;
  const compact = paras0.length > 5;
  const firstIdx = Math.max(
    0,
    TIERS.findIndex((t) => chars <= t.max),
  );
  const start = (): FlowState => ({
    idx: firstIdx,
    budget: Infinity,
    lo: 0,
    hi: chars,
    stage: 'tier',
    runin: false,
  });
  const [st, setSt] = React.useState<FlowState>(start);
  const flowRef = React.useRef<HTMLDivElement>(null);
  const innerRef = React.useRef<HTMLDivElement>(null);

  const tier = TIERS[st.idx];
  const short = tier.italic;
  const paras = st.budget >= chars ? paras0 : clampParas(paras0, st.budget);
  const first = paras[0] ?? '';
  const drop = hasDrop(first, tier, flowW);

  // Measure → step down the tiers → clamp. Each step is a synchronous re-render
  // inside the layout phase, so only the final layout is ever painted/exported.
  React.useLayoutEffect(() => {
    if (st.stage === 'done') return;
    const flow = flowRef.current;
    const inner = innerRef.current;
    if (!flow || !inner) return;
    const avail = flow.clientHeight;
    if (avail < 100) {
      // not laid out (hidden): fall back to the estimate
      let idx = TIERS.findIndex((t, i) => i >= firstIdx && estimateHeight(paras0, headline, t, hasDrop(paras0[0] ?? '', t, flowW), compact, flowW) <= flowH);
      if (idx < 0) idx = TIERS.length - 1;
      setSt({ ...st, idx, stage: 'done' });
      return;
    }
    const fits = inner.offsetHeight <= avail;
    if (st.stage === 'tier') {
      if (fits) setSt({ ...st, stage: 'done' });
      else if (st.idx < TIERS.length - 1) setSt({ ...st, idx: st.idx + 1 });
      // Before dropping any words, run short paragraphs together (from the first letter tier).
      else if (!st.runin && paras0.length > 2) setSt({ ...st, runin: true, idx: Math.max(firstIdx, 3) });
      else
        setSt({
          ...st,
          stage: 'clamp',
          lo: 0,
          hi: chars,
          budget: Math.floor(chars * 0.8),
        });
      return;
    }
    // clamp: binary search on the character budget
    const lo = fits ? st.budget : st.lo;
    const hi = fits ? st.hi : st.budget;
    if (hi - lo <= 6) {
      if (st.budget === lo) setSt({ ...st, lo, hi, stage: 'done' });
      else setSt({ ...st, lo, hi: lo + 1, budget: lo }); // render the known-good budget, then done
    } else setSt({ ...st, lo, hi, budget: (lo + hi) >> 1 });
  });

  // Webfonts can finish loading after the first measurement: measure again.
  React.useEffect(() => {
    const fonts = document.fonts;
    let alive = true;
    const again = () => alive && setSt(start());
    if (fonts) {
      if (fonts.status !== 'loaded') fonts.ready.then(again);
      fonts.addEventListener?.('loadingdone', again);
    }
    const flow = flowRef.current;
    let lastH = flow?.clientHeight ?? 0;
    const ro =
      flow && typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            const h = flow.clientHeight;
            if (Math.abs(h - lastH) > 1) {
              lastH = h;
              again();
            }
          })
        : null;
    if (ro && flow) ro.observe(flow);
    return () => {
      alive = false;
      fonts?.removeEventListener?.('loadingdone', again);
      ro?.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={flowRef}
      className={`msg-flow msg-flow--${tier.key} ${short ? 'is-short' : 'is-long'} ${compact ? 'is-compact' : ''} ${st.runin ? 'is-runin' : ''}`}
      data-tier={tier.key}
      data-clamped={st.budget < chars ? '1' : undefined}
    >
      <div ref={innerRef} className="msg-flow__in">
        {headline && (
          <div className="msg-headline">
            <h3 style={{ fontSize: headlinePx(headline, short) }}>{headline}</h3>
            <span className="msg-headline__rule">
              <i />
            </span>
          </div>
        )}
        <div className="msg-body" style={{ fontSize: tier.size, lineHeight: tier.lh }}>
          {short && <QuoteMark className="msg-body__q is-big" />}
          {st.runin ? (
            <p>
              {paras.map((p, i) => (
                <React.Fragment key={i}>
                  {i > 0 && <span className="msg-sep"> ◆ </span>}
                  {i === 0 && drop ? (
                    <>
                      <span
                        className="msg-drop"
                        style={{
                          fontSize: Math.round(tier.size * tier.lh * 2.75),
                        }}
                      >
                        {p[0]}
                      </span>
                      {p.slice(1)}
                    </>
                  ) : (
                    p
                  )}
                </React.Fragment>
              ))}
            </p>
          ) : (
            paras.map((p, i) =>
              i === 0 && drop ? (
                <p key={i}>
                  <span className="msg-drop" style={{ fontSize: Math.round(tier.size * tier.lh * 2.75) }}>
                    {p[0]}
                  </span>
                  {p.slice(1)}
                </p>
              ) : (
                <p key={i}>{p}</p>
              ),
            )
          )}
          {short && <QuoteMark className="msg-body__q is-big is-close" close />}
        </div>
      </div>
    </div>
  );
}

function signatureSize(s: string) {
  if (s.length <= 12) return 84;
  if (s.length <= 18) return 70;
  if (s.length <= 26) return 56;
  return 46;
}

/** Name split for the stacked editorial treatment: "Nghia" / "Pham".
 *  Long names (4+ words) are split so both lines carry a similar width. */
function nameLines(name: string): [string, string] {
  const w = name.trim().split(/\s+/).filter(Boolean);
  if (w.length <= 1) return ['', w[0] ?? ''];
  if (w.length <= 3) return [w.slice(0, -1).join(' '), w[w.length - 1]];
  let best = 1;
  let bestW = Infinity;
  for (let k = 1; k < w.length; k++) {
    const need = Math.max(w.slice(0, k).join(' ').length * 0.5, w.slice(k).join(' ').length * 0.62);
    if (need < bestW) {
      bestW = need;
      best = k;
    }
  }
  return [w.slice(0, best).join(' '), w.slice(best).join(' ')];
}

/** Font size of the name block (width budget ~520px; Playfair 900 ≈ .62em, italic 400 ≈ .5em).
 *  If a line cannot fit at ≥ 60px it may wrap to two lines (at spaces / hyphens),
 *  sized from its longest word instead of being truncated. */
function nameSize(lines: [string, string]): { size: number; wrap: boolean } {
  const need = Math.max(lines[0].length * 0.5, lines[1].length * 0.62, 1);
  const size = Math.floor(520 / need);
  if (size >= 60) return { size: Math.min(92, size), wrap: false };
  const seg = (s: string) => Math.max(0, ...s.split(/[\s]+|(?<=-)/).map((x) => x.length));
  const needW = Math.max(seg(lines[0]) * 0.5, seg(lines[1]) * 0.62, 1);
  return {
    size: Math.max(44, Math.min(60, Math.floor(520 / needW))),
    wrap: true,
  };
}

function LetterStory({ ctx, player, n }: { ctx: StoryCtx; player: Player; n: number }) {
  const { content } = ctx;
  const msg: Message = content.messages[player.id] ?? {
    headline: '',
    body: '',
    signature: '',
  };
  const headline0 = (msg.headline || '').trim();
  const headline = headline0.length > 96 ? clampText(headline0, 96) : headline0;
  const body = msg.body || '';
  const hasBody = !isEmpty(body) && splitParas(body).length > 0;
  const short =
    hasBody &&
    TIERS[
      Math.max(
        0,
        TIERS.findIndex((t) => splitParas(body).join(' ').length <= t.max),
      )
    ].italic;
  const flip = n % 2 === 0; // portrait on the right for even letters
  const pname = player.name || 'Player';
  const lines = nameLines(pname);
  const nm = nameSize(lines);
  const sig = (msg.signature || '').trim();
  const caption = [player.number ? `Nº ${player.number}` : '', player.position].filter((s) => !isEmpty(s)).join(' · ');
  const land = isLandscape(ctx);

  return (
    <StoryShell
      ctx={ctx}
      section="messages"
      background="velvet"
      className={`msg-story msg-letter ${flip ? 'msg-letter--flip' : ''}`}
      decor={
        <div className="msg-letter__decor">
          <div className="msg-letter__glow" />
          <QuoteMark className="msg-letter__ghostq" />
        </div>
      }
    >
      {/* ---- Name block ---- */}
      <div className="msg-id">
        <div className="msg-id__kicker anim-fade" style={d(0)}>
          <i />
          <span className="msg-id__no">Letter {roman(n)}</span>
          <b />
          <span>To the fans</span>
        </div>
        <h2 className={`msg-id__name anim-in ${nm.wrap ? 'is-wrap' : ''}`} style={{ ...d(120), fontSize: nm.size }}>
          {lines[0] && <span className="msg-id__first gold-text">{lines[0]}</span>}
          <span className="msg-id__last">{lines[1]}</span>
        </h2>
        <div className={`msg-id__nick anim-in ${(player.nickname || '').length > 22 ? 'is-long' : ''}`} style={d(240)}>
          {isEmpty(player.nickname) ? (
            <span className="ph">Nickname to be revealed</span>
          ) : (
            <>
              <span className="msg-id__q">“</span>
              {player.nickname}
              <span className="msg-id__q">”</span>
            </>
          )}
        </div>
      </div>

      {/* ---- Portrait print, clipped to the letter ---- */}
      <div className="msg-print">
        <div className="anim-zoom" style={d(200)}>
          <div className="msg-print__inner">
            <PlayerPhoto player={player} className="msg-print__photo" initialsSize={110} />
            <div className="msg-print__cap">{caption || `Ballon d'Or ${year(content)}`}</div>
          </div>
          <PaperClip className="msg-print__clip" />
        </div>
      </div>

      {/* ---- The letter ---- */}
      <article className="msg-paper anim-in" style={d(320)}>
        <div className="msg-paper__tex" />
        <div className="msg-paper__frame" />
        {!short && <QuoteMark className="msg-paper__wm" />}
        <header className="msg-paper__head">
          <BrandMark size={40} />
          <div>
            <b>Ballon d'Or</b>
            <small>Official correspondence · Nº {pad2(n)}</small>
          </div>
        </header>

        {hasBody ? (
          <MessageFlow key={`${headline}\u0000${body}\u0000${land ? 'l' : 'p'}`} body={body} headline={headline} land={land} />
        ) : (
          <div className="msg-flow is-empty">
            <div className="msg-empty">
              <div className="msg-empty__lines" />
              <div className="msg-empty__card">
                <WaxSeal size={128} />
                <div className="msg-empty__k">Personal message</div>
                <div className="msg-empty__t">
                  Message
                  <br />
                  to be announced
                </div>
                <div className="msg-empty__s">
                  {headline ? headline : `A message from ${(player.name || 'the player').replace(/ /g, '\u00a0')} will appear here once it is added.`}
                </div>
              </div>
            </div>
          </div>
        )}

        <footer className="msg-sign">
          <div className="msg-sign__date">
            <span>{city(content)}</span>
            <i />
            <span>{year(content)}</span>
          </div>
          <div className="msg-sign__who">
            {sig ? (
              <div className="msg-sign__script" style={{ fontSize: signatureSize(sig) }}>
                {sig}
              </div>
            ) : (
              <div className="msg-sign__blank" />
            )}
            <div className="msg-sign__rule" />
            <div className={`msg-sign__name ${pname.length > 22 ? 'is-long' : ''}`}>
              <Ph value={player.name} fallback="Player" />
            </div>
          </div>
        </footer>
      </article>
    </StoryShell>
  );
}

export function messageStories(content: Content): StoryDef[] {
  return [
    {
      id: 'messages-intro',
      section: 'messages',
      title: 'Messages to the Fans',
      render: (ctx) => <IntroStory ctx={ctx} />,
    },
    ...content.players.map(
      (p, i): StoryDef => ({
        id: `message-${p.id}`,
        section: 'messages',
        title: `Message from ${p.name}`,
        render: (ctx) => {
          const player = ctx.content.players.find((x) => x.id === p.id) ?? p;
          return <LetterStory ctx={ctx} player={player} n={i + 1} />;
        },
      }),
    ),
  ];
}
