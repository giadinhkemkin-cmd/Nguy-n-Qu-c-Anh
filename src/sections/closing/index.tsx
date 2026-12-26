import React from 'react';
import type { Award, Content, Player, ResultKey, Season } from '../../types';
import { isLandscape, type StoryCtx, type StoryDef } from '../../stories/types';
import { StoryShell, PlayerPhoto, DiamondRule, Sparkles, d } from '../../components/story';
import { Trophy } from '../../components/trophies';
import { HeroTrophy } from '../home/HeroTrophy';
import { fitSize } from '../home/fit';
import { awardCounts, getResult, isPageHidden, isResultPublic, mainAwards, placementPlayer, resultStoryId, specialAwards } from '../../lib/content';
import './closing.css';

/* ============================================================================
 * PAGE 8 — FULL TIME · Until Next Season
 *  - closing-honours         : Roll of Honour, season by season: each of the
 *                              4 seasons with its main-award winners (enabled
 *                              awards only, in crowning order: Sócrates →
 *                              Johan Cruyff → Golden Boot → Men's Ballon d'Or →
 *                              Women's Ballon d'Or)
 *  - closing-honours-special : the enabled special awards' four-season winners
 *  - closing-finale          : the final whistle / curtain call
 * Every page has a portrait (1080×1920) and a real landscape (1920×1080) layout.
 * Every count shown is computed from the enabled awards (awardCounts).
 *
 * Visibility:
 *  - public audience: a winner is named only when that result is public
 *    (isResultPublic: enabled, revealed and its page not hidden). Otherwise a
 *    sealed marker. The published data has no names for those results anyway.
 *  - admin audience (preview, exports, live ceremony): a result whose award
 *    page is hidden stays sealed, for every audience. Hidden pages are skipped
 *    on the big screen, so that winner is never announced on stage and must
 *    not surface here either. Every other entered winner is named: in the
 *    ceremony run the closing section comes after every award page, so each
 *    of those winners has just been revealed live.
 *  - nothing entered: "To be announced".
 * ========================================================================== */

export function closingStories(_c: Content): StoryDef[] {
  return [
    { id: 'closing-honours', section: 'closing', title: 'Roll of Honour', render: (ctx) => <HonoursMain ctx={ctx} /> },
    { id: 'closing-honours-special', section: 'closing', title: 'Special Honours', render: (ctx) => <HonoursSpecial ctx={ctx} /> },
    { id: 'closing-finale', section: 'closing', title: 'Full Time', render: (ctx) => <Finale ctx={ctx} /> },
  ];
}

/* ---------------------------------------------------------------- shared */

type Crown = { state: 'winner'; player: Player } | { state: 'sealed' } | { state: 'tba' };

function crownOf(ctx: StoryCtx, a: Award, key: ResultKey): Crown {
  const c = ctx.content;
  if (ctx.audience === 'public' && !isResultPublic(c, a, key)) return { state: 'sealed' };
  if (isPageHidden(c, resultStoryId(a, key))) return { state: 'sealed' };
  const player = placementPlayer(c, getResult(a, key).first);
  return player ? { state: 'winner', player } : { state: 'tba' };
}

/** Pick a font size by text length: tiers = [[maxLen, px], ...] */
function tier(text: string, tiers: [number, number][], min: number): number {
  const n = text.trim().length;
  for (const [max, px] of tiers) if (n <= max) return px;
  return min;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** "Sep 2022 – Aug 2023" → "2022–23"; anything else is shown as entered. */
function seasonYears(s: Season): string {
  const years = [...new Set((s.range ?? '').match(/\b(?:19|20)\d{2}\b/g) ?? [])];
  if (years.length === 2) return `${years[0]}–${years[1].slice(2)}`;
  return s.range?.trim() ?? '';
}

const NUM_WORDS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty'];
const word = (n: number) => NUM_WORDS[n] ?? String(n);
const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

function WaxDot({ size = 16 }: { size?: number }) {
  return <i className="cl-wax" style={{ width: size, height: size }} aria-hidden />;
}

function Star({ size = 16 }: { size?: number }) {
  return <i className="cl-star" style={{ width: size, height: size }} aria-hidden />;
}

function RecordsHead({ ctx, title, lede }: { ctx: StoryCtx; title: string; lede: string }) {
  const a = !ctx.still;
  return (
    <div className={`cl-head ${a ? 'anim-in' : ''}`} style={d(0)}>
      <div className="kicker kicker--ruled">Full Time · The Records</div>
      <h1 className="cl-head__title display gold-text">{title}</h1>
      <p className="cl-head__lede">{lede}</p>
    </div>
  );
}

function HonoursFoot({ ctx, shown, total, allLine, someLine, noneLine }: { ctx: StoryCtx; shown: number; total: number; allLine: string; someLine: string; noneLine: string }) {
  const a = !ctx.still;
  return (
    <div className={`cl-foot ${a ? 'anim-fade' : ''}`} style={d(1300)}>
      <DiamondRule />
      <p>{total > 0 && shown === total ? allLine : shown === 0 ? noneLine : someLine.replace('{n}', String(shown)).replace('{t}', String(total))}</p>
    </div>
  );
}

function EmptyNote({ text }: { text: string }) {
  return (
    <div className="cl-empty">
      <Star size={22} />
      <span>{text}</span>
    </div>
  );
}

/* ---------------------------------------------------------------- roll of honour (main) */

/* Season by season, in the ceremony's running order: each season block holds
 * that season's main-award winners, in crowning order (enabled awards only).
 *  portrait : the four seasons stacked, one row of award cells per season
 *  landscape: the four seasons side by side, one column of award rows each */
function HonoursMain({ ctx }: { ctx: StoryCtx }) {
  const c = ctx.content;
  const land = isLandscape(ctx);
  const main = mainAwards(c);
  const seasons = c.seasons;
  const a = !ctx.still;
  const crowns = seasons.map((s) => main.map((aw) => crownOf(ctx, aw, s.id)));
  const total = main.length * seasons.length;
  const named = crowns.flat().filter((x) => x.state === 'winner').length;
  const sealed = crowns.flat().filter((x) => x.state === 'sealed').length;
  const n = main.length;
  const lede = n
    ? `Season by season · the ${word(n).toLowerCase()} main ${plural(n, 'award', 'awards')}`
    : 'Season by season · the main awards';
  // landscape: the award rows share the column height (≈ 500px below the season heading)
  const rowH = clamp(Math.floor((500 - (n - 1) * 8) / Math.max(1, n)), 80, 150);
  return (
    <StoryShell ctx={ctx} section="closing" background="carpet" beams className="cl-story cl-roll" decor={<div className="cl-glow" />}>
      <RecordsHead ctx={ctx} title="Roll of Honour" lede={lede} />
      {n === 0 ? (
        <EmptyNote text="The main awards will be listed here" />
      ) : (
        <div className="cl-roll__list" style={{ ['--cols' as any]: n }}>
          {seasons.map((s, i) => {
            const years = seasonYears(s);
            const label = s.label?.trim() || `Season ${i + 1}`;
            return (
              <section key={s.id} className={`cl-season ${a ? 'anim-in' : ''}`} style={d(200 + i * 140)}>
                <header className="cl-season__head">
                  <span className="cl-season__num" aria-hidden>
                    {i + 1}
                  </span>
                  <h2 style={{ fontSize: land ? tier(label, [[10, 32], [14, 28]], 24) : tier(label, [[12, 38], [18, 34]], 30) }}>{label}</h2>
                  {years && <span className="cl-season__years">{years}</span>}
                  <i className="cl-season__rule" />
                </header>
                <div className="cl-season__awards">
                  {main.map((aw, j) =>
                    land ? <AwardRow key={aw.id} award={aw} crown={crowns[i][j]} height={rowH} /> : <AwardCell key={aw.id} award={aw} crown={crowns[i][j]} cols={n} />,
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}
      <HonoursFoot
        ctx={ctx}
        shown={named}
        total={total}
        allLine={`${word(seasons.length)} seasons · ${total} ${plural(total, 'crown', 'crowns')} · every name engraved`}
        someLine={sealed ? '{n} of {t} crowns engraved · the rest revealed live' : '{n} of {t} crowns engraved'}
        noneLine={total === 0 ? 'To be announced' : sealed ? 'Every crown sealed · revealed live at the ceremony' : 'Winners to be announced'}
      />
      <Sparkles points={land ? [[10, 20, 0.7], [1690, 10, 0.9], [1700, 740, 0.6]] : [[20, 40, 0.7], [860, 20, 0.9], [-20, 1340, 0.6]]} />
    </StoryShell>
  );
}

/** Portrait: one award of one season, as a card (award · portrait · winner). */
function AwardCell({ award, crown, cols }: { award: Award; crown: Crown; cols: number }) {
  const name = crown.state === 'winner' ? crown.player.name : '';
  const narrow = cols >= 5;
  return (
    <div className={`cl-cell cl-cell--${crown.state}`}>
      <div className="cl-cell__award">
        <Trophy kind={award.trophy} size={narrow ? 26 : 30} halo={false} />
        <b style={{ fontSize: narrow ? tier(award.name, [[12, 16], [16, 15]], 14) : tier(award.name, [[14, 17], [18, 16]], 14) }}>{award.name}</b>
      </div>
      <div className="cl-cell__por">
        <Portrait crown={crown} initials={36} wax={26} />
      </div>
      <div
        className="cl-cell__name"
        style={name ? { fontSize: narrow ? tier(name, [[9, 25], [13, 22], [18, 19]], 17) : tier(name, [[11, 27], [15, 24], [20, 21]], 19) } : undefined}
      >
        <CrownName crown={crown} />
      </div>
    </div>
  );
}

/** Landscape: one award of one season, as a row (portrait · award / winner). */
function AwardRow({ award, crown, height }: { award: Award; crown: Crown; height: number }) {
  const name = crown.state === 'winner' ? crown.player.name : '';
  const por = clamp(height - 24, 56, 100);
  return (
    <div className={`cl-row cl-row--${crown.state}`} style={{ height }}>
      <div className="cl-row__por" style={{ width: por, height: por }}>
        <Portrait crown={crown} initials={Math.round(por * 0.38)} wax={Math.round(por * 0.3)} />
      </div>
      <div className="cl-row__text">
        <div className="cl-row__award">
          <Trophy kind={award.trophy} size={24} halo={false} />
          <b>{award.name}</b>
        </div>
        <div className="cl-row__name" style={name ? { fontSize: tier(name, [[12, 28], [16, 25], [20, 22]], 20) } : undefined}>
          <CrownName crown={crown} />
        </div>
      </div>
    </div>
  );
}

function Portrait({ crown, initials, wax }: { crown: Crown; initials: number; wax: number }) {
  if (crown.state === 'winner') return <PlayerPhoto player={crown.player} initialsSize={initials} className="cl-img" />;
  if (crown.state === 'sealed')
    return (
      <div className="cl-sealed">
        <span>?</span>
        <WaxDot size={wax} />
      </div>
    );
  return (
    <div className="cl-tba">
      <Star size={Math.round(wax * 0.8)} />
    </div>
  );
}

function CrownName({ crown }: { crown: Crown }) {
  if (crown.state === 'winner') return <span className="gold-text">{crown.player.name}</span>;
  if (crown.state === 'sealed') return <span className="cl-sealed-label">Sealed</span>;
  return <span className="ph">To be announced</span>;
}

/* ---------------------------------------------------------------- special honours */

function HonoursSpecial({ ctx }: { ctx: StoryCtx }) {
  const c = ctx.content;
  const land = isLandscape(ctx);
  const special = specialAwards(c);
  const n = special.length;
  const a = !ctx.still;
  const crowns = special.map((aw) => crownOf(ctx, aw, 'all'));
  const named = crowns.filter((x) => x.state === 'winner').length;
  const sealed = crowns.filter((x) => x.state === 'sealed').length;
  const seasonsWord = word(c.seasons.length).toLowerCase();
  // grid: portrait 2 columns; landscape 2–4 columns by count. Rows share the height.
  const cols = land ? (n <= 4 ? 2 : n <= 9 ? 3 : 4) : 2;
  const rows = Math.max(1, Math.ceil(n / cols));
  const gap = land ? 10 : 9;
  const cellH = land ? clamp(Math.floor((560 - (rows - 1) * gap) / rows), 92, 150) : clamp(Math.floor((1120 - (rows - 1) * gap) / rows), 100, 150);
  const spare = rows * cols - n; // empty slots in the last row → the note fills them
  const big = cellH >= 130;
  return (
    <StoryShell ctx={ctx} section="closing" background="carpet" beams className="cl-story cl-spec" decor={<div className="cl-glow" />}>
      <RecordsHead
        ctx={ctx}
        title="Special Honours"
        lede={n ? `${word(n)} special ${plural(n, 'award', 'awards')} · one winner across all ${seasonsWord} seasons` : `One winner across all ${seasonsWord} seasons`}
      />
      {n === 0 ? (
        <EmptyNote text="The special awards will be listed here" />
      ) : (
        <div className="cl-spec__grid" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gridAutoRows: cellH, gap: `${gap}px ${land ? 14 : 12}px` }}>
          {special.map((aw, i) => {
            const cr = crowns[i];
            return (
              <div key={aw.id} className={`cl-spec__cell cl-spec__cell--${cr.state} ${a ? 'anim-fade' : ''}`} style={d(200 + i * 40)}>
                <div className="cl-spec__trophy">
                  <Trophy kind={aw.trophy} size={big ? 66 : 56} halo={false} />
                </div>
                <div className="cl-spec__text">
                  <div className="cl-spec__name" style={{ fontSize: tier(aw.name, [[20, big ? 28 : 25], [24, big ? 26 : 24], [28, 23]], 21) }}>
                    <span>{aw.name}</span>
                  </div>
                  <div className="cl-spec__win">
                    {cr.state === 'winner' ? (
                      <>
                        <Star size={16} />
                        <span className="cl-spec__who">{cr.player.name}</span>
                      </>
                    ) : cr.state === 'sealed' ? (
                      <>
                        <WaxDot size={14} />
                        <span className="cl-sealed-label">Sealed</span>
                      </>
                    ) : (
                      <span className="ph">To be announced</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          {spare > 0 && (
            <div className="cl-spec__cell cl-spec__note" style={{ gridColumn: `span ${spare}` }}>
              <Star size={20} />
              <span>One winner · {seasonsWord} seasons combined</span>
            </div>
          )}
        </div>
      )}
      <HonoursFoot
        ctx={ctx}
        shown={named}
        total={n}
        allLine="Every special award handed out · the cabinet is full"
        someLine={sealed ? '{n} of {t} special awards revealed · the rest live' : '{n} of {t} special awards engraved'}
        noneLine={n === 0 ? 'To be announced' : sealed ? 'Every envelope sealed · revealed live at the ceremony' : 'Winners to be announced'}
      />
      <Sparkles points={land ? [[20, 20, 0.7], [1690, 0, 0.9], [1700, 750, 0.6]] : [[30, 30, 0.7], [850, 10, 0.9], [940, 1330, 0.6]]} />
    </StoryShell>
  );
}

/* ---------------------------------------------------------------- finale */

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function fmtDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((iso ?? '').trim());
  if (!m) return '';
  const month = MONTHS[Number(m[2]) - 1];
  return month ? `${Number(m[3])} ${month} ${m[1]}` : '';
}

function Finale({ ctx }: { ctx: StoryCtx }) {
  const c = ctx.content;
  const ev = c.event;
  const cl = c.closing;
  const land = isLandscape(ctx);
  const a = !ctx.still;
  const headline = cl.headline?.trim() || 'Full Time';
  const message = cl.message?.trim() ?? '';
  const signoff = cl.signoff?.trim() ?? '';
  const title = ev.title?.trim() || "BALLON D'OR 2026";
  const date = fmtDate(ev.date);
  const location = ev.location?.trim() ?? '';
  const venue = ev.venue?.trim() ?? '';
  const names = c.players.map((p) => p.name?.trim()).filter(Boolean) as string[];
  const awards = awardCounts(c).total;

  // portrait: one centred column (900px); landscape: trophy left, words right (≈ 1040px)
  const textW = land ? 1040 : 880;
  const headSize = fitSize(headline, textW, land ? 136 : 150, 64);
  const msgSize = land ? tier(message, [[160, 30], [240, 28], [330, 26], [440, 24]], 22) : tier(message, [[160, 34], [240, 31], [330, 28], [440, 25]], 23);
  const signSize = land ? tier(signoff, [[22, 66], [32, 56], [44, 46]], 40) : tier(signoff, [[22, 76], [32, 62], [44, 50]], 42);
  // portrait: the trophy takes what the message leaves: a longer message → a smaller trophy
  const msgLines = message ? message.split('\n').reduce((n, para) => n + Math.max(1, Math.ceil((para.length * msgSize * 0.47) / textW)), 0) : 2;
  const trophyW = land ? 500 : Math.max(250, Math.min(380, 380 - Math.max(0, msgLines - 4) * 45));
  const stats = [
    `${word(c.seasons.length)} ${plural(c.seasons.length, 'Season', 'Seasons')}`,
    `${word(c.players.length)} ${plural(c.players.length, 'Player', 'Players')}`,
    ...(awards ? [`${awards} ${plural(awards, 'Award', 'Awards')}`] : []), // enabled award categories only
  ];

  const whistle = (
    <div className={`cl-fin__whistle ${a ? 'anim-in' : ''}`} style={d(0)}>
      <i />
      <Whistle />
      <span>The Final Whistle</span>
      <i />
    </div>
  );
  const head = (
    <h1 className={`cl-fin__headline display gold-text ${a ? 'anim-zoom' : ''}`} style={{ ...d(120), fontSize: headSize }}>
      {headline}
    </h1>
  );
  const score = (
    <div className={`cl-fin__score ${a ? 'anim-in' : ''}`} style={d(240)}>
      <b>FT</b>
      {stats.map((s, i) => (
        <React.Fragment key={s}>
          {i > 0 && <i className="cl-dot" />}
          <span>{s}</span>
        </React.Fragment>
      ))}
    </div>
  );
  const trophy = (
    <div className={`cl-fin__trophy ${a ? 'anim-zoom' : ''}`} style={d(320)}>
      <div className="cl-fin__rays" />
      <HeroTrophy width={trophyW} engraving={title.toUpperCase()} subEngraving="UNTIL NEXT SEASON" reflection={false} />
    </div>
  );
  const msg = (
    <div className={`cl-fin__msg ${a ? 'anim-in' : ''}`} style={d(520)}>
      {message ? (
        <p style={{ fontSize: msgSize }}>{message}</p>
      ) : (
        <p className="ph" style={{ fontSize: land ? 28 : 30 }}>
          A closing message for all players and guests will appear here.
        </p>
      )}
    </div>
  );
  const call = (
    <div className={`cl-fin__call ${a ? 'anim-fade' : ''}`} style={d(680)}>
      <div className="cl-fin__call-k">
        <i />
        <span>Curtain Call</span>
        <i />
      </div>
      {names.length ? <CurtainNames names={names} /> : <div className="cl-fin__names"><span className="ph">The squad</span></div>}
    </div>
  );
  const sign = (
    <div className={`cl-fin__sign ${a ? 'anim-in' : ''}`} style={d(820)}>
      {signoff ? (
        <span className="script gold-text" style={{ fontSize: signSize }}>
          {signoff}
        </span>
      ) : (
        <span className="ph" style={{ fontSize: 30 }}>
          Sign-off to be announced
        </span>
      )}
    </div>
  );
  const event = (
    <div className={`cl-fin__event ${a ? 'anim-fade' : ''}`} style={d(960)}>
      <span className="cl-fin__event-title">{title}</span>
      <span className="cl-fin__event-row">
        <span className={date ? '' : 'ph'}>{date || 'Date TBA'}</span>
        <i className="cl-dot" />
        <span className={location || venue ? '' : 'ph'}>{[venue, location].filter(Boolean).join(', ') || 'Location TBA'}</span>
      </span>
    </div>
  );

  return (
    <StoryShell ctx={ctx} section="closing" background="carpet" beams className="cl-story cl-fin" decor={<FinaleDecor landscape={land} />}>
      {land ? (
        <div className="cl-fin__land">
          {trophy}
          <div className="cl-fin__col">
            {whistle}
            {head}
            {score}
            {msg}
            {call}
            {sign}
            {event}
          </div>
        </div>
      ) : (
        <>
          {whistle}
          {head}
          {score}
          {trophy}
          {msg}
          {call}
          {sign}
          {event}
        </>
      )}
    </StoryShell>
  );
}

/** The curtain-call names, a gold diamond between them. Each diamond belongs
 *  to the name after it (one unbreakable item), and a diamond whose name starts
 *  a new line is dropped, so no line begins or ends with a separator. Measured
 *  before paint (offsetTop ignores the entrance transforms), again once the web
 *  fonts have loaded. Dropping a diamond only shortens a line, so a few passes
 *  always settle. */
function CurtainNames({ names }: { names: string[] }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [fontsTick, setFontsTick] = React.useState(0);
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const items = Array.from(el.children) as HTMLElement[];
    items.forEach((it) => it.classList.remove('is-linestart'));
    for (let pass = 0; pass < 6; pass++) {
      let changed = false;
      for (let i = 1; i < items.length; i++) {
        const start = items[i].offsetTop > items[i - 1].offsetTop + 2;
        if (start !== items[i].classList.contains('is-linestart')) {
          items[i].classList.toggle('is-linestart', start);
          changed = true;
        }
      }
      if (!changed) break;
    }
  }, [names, fontsTick]);
  React.useEffect(() => {
    const fonts = typeof document !== 'undefined' ? document.fonts : undefined;
    if (!fonts || fonts.status === 'loaded') return;
    let alive = true;
    fonts.ready.then(() => alive && setFontsTick((t) => t + 1));
    return () => {
      alive = false;
    };
  }, []);
  return (
    <div className="cl-fin__names" ref={ref}>
      {names.map((n, i) => (
        <span key={i} className="cl-fin__name">
          {i > 0 && <i className="cl-dot" />}
          {n}
        </span>
      ))}
    </div>
  );
}

function Whistle() {
  const id = 'wh' + React.useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <svg viewBox="0 0 64 40" width={54} height={34} aria-hidden className="cl-whistle">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff4c6" />
          <stop offset=".5" stopColor="#dcb04a" />
          <stop offset="1" stopColor="#8f6a1c" />
        </linearGradient>
      </defs>
      <path d="M4 10 h26 a14 14 0 1 1 -12.6 20.2 L4 22 z" fill={`url(#${id})`} stroke="#5f4412" strokeWidth={1.2} strokeLinejoin="round" />
      <circle cx={30} cy={24} r={6} fill="#2c0710" opacity=".55" />
      <rect x={4} y={6} width={10} height={4} rx={1.5} fill={`url(#${id})`} />
      <path d="M48 4 l6 -3 M51 11 l8 -1 M48 18 l7 3" stroke="#f6dc8a" strokeWidth={2.2} strokeLinecap="round" />
    </svg>
  );
}

/* deterministic confetti + streamers: identical in the viewer and exports */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
type Bit = { x: number; y: number; w: number; h: number; rot: number; o: number; gold: boolean };
type Box = [number, number, number, number]; // x0, y0, x1, y1
/** Confetti scattered inside `area`, skipping every rectangle in `keepClear`. */
function confetti(seed: number, count: number, area: Box, keepClear: Box[]): Bit[] {
  const r = rng(seed);
  const out: Bit[] = [];
  while (out.length < count) {
    const x = area[0] + r() * (area[2] - area[0]);
    const y = area[1] + r() * (area[3] - area[1]);
    const c = { x, y, w: 7 + r() * 12, h: 3 + r() * 6, rot: r() * 180, o: 0.3 + r() * 0.55, gold: r() < 0.8 };
    if (keepClear.some(([x0, y0, x1, y1]) => x > x0 && x < x1 && y > y0 && y < y1)) continue;
    out.push(c);
  }
  return out;
}
// portrait: the text column stays clear: confetti only in the side gutters and the top band
const CONFETTI_P = confetti(20261220, 70, [40, 180, 1040, 1740], [[70, 250, 1000, 1700]]);
// landscape: between the header and the footer, clear of the word column and the trophy itself
const CONFETTI_L = confetti(20261226, 64, [40, 135, 1880, 945], [[700, 140, 1840, 950], [200, 230, 640, 900]]);

const FinaleDecor = React.memo(function FinaleDecor({ landscape }: { landscape: boolean }) {
  const [w, h] = landscape ? [1920, 1080] : [1080, 1920];
  const bits = landscape ? CONFETTI_L : CONFETTI_P;
  return (
    <>
      <div className="cl-glow cl-glow--fin" />
      <svg className="cl-confetti" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden>
        {bits.map((c, i) => (
          <rect
            key={i}
            x={c.x}
            y={c.y}
            width={c.w}
            height={c.h}
            rx="1"
            fill={c.gold ? '#f1d27a' : '#e0405a'}
            opacity={c.o}
            transform={`rotate(${c.rot} ${c.x + c.w / 2} ${c.y + c.h / 2})`}
          />
        ))}
      </svg>
      <Sparkles
        points={
          (landscape
            ? [[170, 260, 0.9], [600, 220, 1.1], [150, 760, 0.6], [640, 820, 0.7]]
            : [[150, 420, 0.9], [910, 360, 1.1], [180, 700, 0.6], [880, 820, 0.7]]) as [number, number, number][]
        }
      />
    </>
  );
});
