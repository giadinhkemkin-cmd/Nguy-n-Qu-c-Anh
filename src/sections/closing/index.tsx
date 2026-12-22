import React from 'react';
import type { Award, Content, Player, ResultKey, Season } from '../../types';
import type { StoryCtx, StoryDef } from '../../stories/types';
import { StoryShell, PlayerPhoto, DiamondRule, Sparkles, d } from '../../components/story';
import { Trophy } from '../../components/trophies';
import { HeroTrophy } from '../home/HeroTrophy';
import { fitSize } from '../home/fit';
import { getResult, isMainAward, isPageHidden, isResultPublic, playerById, resultStoryId } from '../../lib/content';
import './closing.css';

/* ============================================================================
 * PAGE 8 — FULL TIME · Until Next Season
 *  - closing-honours         : Roll of Honour, season by season: each of the
 *                              4 seasons with its 4 main-award winners
 *  - closing-honours-special : the special awards' four-season winners
 *  - closing-finale          : the final whistle / curtain call
 *
 * Visibility:
 *  - public audience: a winner is named only when that result is public
 *    (isResultPublic: revealed and its page not hidden). Otherwise a sealed
 *    marker. The published data has no names for those results anyway.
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
  const player = playerById(c, getResult(a, key).first.playerId);
  return player ? { state: 'winner', player } : { state: 'tba' };
}

/** Pick a font size by text length: tiers = [[maxLen, px], ...] */
function tier(text: string, tiers: [number, number][], min: number): number {
  const n = text.trim().length;
  for (const [max, px] of tiers) if (n <= max) return px;
  return min;
}

/** "Sep 2022 – Aug 2023" → "2022–23"; anything else is shown as entered. */
function seasonYears(s: Season): string {
  const years = [...new Set((s.range ?? '').match(/\b(?:19|20)\d{2}\b/g) ?? [])];
  if (years.length === 2) return `${years[0]}–${years[1].slice(2)}`;
  return s.range?.trim() ?? '';
}

const NUM_WORDS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty'];
const word = (n: number) => NUM_WORDS[n] ?? String(n);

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

/* ---------------------------------------------------------------- roll of honour (main) */

/* Season by season, in the ceremony's running order: each season block holds
 * that season's four main-award winners (Ballon d'Or, Golden Boot, …). */
function HonoursMain({ ctx }: { ctx: StoryCtx }) {
  const c = ctx.content;
  const main = c.awards.filter(isMainAward);
  const seasons = c.seasons;
  const a = !ctx.still;
  const crowns = seasons.map((s) => main.map((aw) => crownOf(ctx, aw, s.id)));
  const total = main.length * seasons.length;
  const named = crowns.flat().filter((x) => x.state === 'winner').length;
  const sealed = crowns.flat().filter((x) => x.state === 'sealed').length;
  return (
    <StoryShell ctx={ctx} section="closing" background="carpet" beams className="cl-story cl-roll" decor={<div className="cl-glow" />}>
      <RecordsHead ctx={ctx} title="Roll of Honour" lede={`Season by season · the ${word(main.length).toLowerCase()} main awards`} />
      <div className="cl-roll__list">
        {seasons.map((s, i) => {
          const years = seasonYears(s);
          const label = s.label?.trim() || `Season ${i + 1}`;
          return (
            <section key={s.id} className={`cl-season ${a ? 'anim-in' : ''}`} style={d(200 + i * 140)}>
              <header className="cl-season__head">
                <span className="cl-season__num" aria-hidden>
                  {i + 1}
                </span>
                <h2 style={{ fontSize: tier(label, [[12, 38], [18, 34]], 30) }}>{label}</h2>
                {years && <span className="cl-season__years">{years}</span>}
                <i className="cl-season__rule" />
              </header>
              <div className="cl-season__awards">
                {main.map((aw, j) => (
                  <AwardCell key={aw.id} award={aw} crown={crowns[i][j]} />
                ))}
              </div>
            </section>
          );
        })}
      </div>
      <HonoursFoot
        ctx={ctx}
        shown={named}
        total={total}
        allLine={`${word(seasons.length)} seasons · ${total} crowns · every name engraved`}
        someLine={sealed ? '{n} of {t} crowns engraved · the rest revealed live' : '{n} of {t} crowns engraved'}
        noneLine={sealed ? 'Every crown sealed · revealed live at the ceremony' : 'Winners to be announced'}
      />
      <Sparkles points={[[20, 40, 0.7], [860, 20, 0.9], [-20, 1340, 0.6]]} />
    </StoryShell>
  );
}

function AwardCell({ award, crown }: { award: Award; crown: Crown }) {
  const name = crown.state === 'winner' ? crown.player.name : '';
  return (
    <div className={`cl-cell cl-cell--${crown.state}`}>
      <div className="cl-cell__award">
        <Trophy kind={award.trophy} size={30} halo={false} />
        <b style={{ fontSize: tier(award.name, [[14, 17], [18, 16]], 14) }}>{award.name}</b>
      </div>
      <div className="cl-cell__por">
        {crown.state === 'winner' ? (
          <PlayerPhoto player={crown.player} initialsSize={38} className="cl-cell__img" />
        ) : crown.state === 'sealed' ? (
          <div className="cl-cell__sealed">
            <span>?</span>
            <WaxDot size={28} />
          </div>
        ) : (
          <div className="cl-cell__empty">
            <Star size={22} />
          </div>
        )}
      </div>
      <div className="cl-cell__name" style={name ? { fontSize: tier(name, [[11, 27], [15, 24], [20, 21]], 19) } : undefined}>
        {crown.state === 'winner' ? <span className="gold-text">{name}</span> : crown.state === 'sealed' ? <span className="cl-sealed-label">Sealed</span> : <span className="ph">To be announced</span>}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- special honours */

function HonoursSpecial({ ctx }: { ctx: StoryCtx }) {
  const c = ctx.content;
  const special = c.awards.filter((aw) => !isMainAward(aw));
  const a = !ctx.still;
  const crowns = special.map((aw) => crownOf(ctx, aw, 'all'));
  const named = crowns.filter((x) => x.state === 'winner').length;
  const sealed = crowns.filter((x) => x.state === 'sealed').length;
  const span = special.length % 2;
  return (
    <StoryShell ctx={ctx} section="closing" background="carpet" beams className="cl-story cl-spec" decor={<div className="cl-glow" />}>
      <RecordsHead ctx={ctx} title="Special Honours" lede={`${word(special.length)} special awards · one winner across all ${word(c.seasons.length).toLowerCase()} seasons`} />
      <div className="cl-spec__grid">
        {special.map((aw, i) => {
          const cr = crowns[i];
          return (
            <div key={aw.id} className={`cl-spec__cell cl-spec__cell--${cr.state} ${a ? 'anim-fade' : ''}`} style={d(200 + i * 40)}>
              <div className="cl-spec__trophy">
                <Trophy kind={aw.trophy} size={56} halo={false} />
              </div>
              <div className="cl-spec__text">
                <div className="cl-spec__name" style={{ fontSize: tier(aw.name, [[24, 25], [28, 23]], 21) }}>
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
        {span === 1 && (
          <div className="cl-spec__cell cl-spec__note">
            <Star size={20} />
            <span>One winner · four seasons combined</span>
          </div>
        )}
      </div>
      <HonoursFoot
        ctx={ctx}
        shown={named}
        total={special.length}
        allLine="Every special award handed out · the cabinet is full"
        someLine={sealed ? '{n} of {t} special awards revealed · the rest live' : '{n} of {t} special awards engraved'}
        noneLine={sealed ? 'Every envelope sealed · revealed live at the ceremony' : 'Winners to be announced'}
      />
      <Sparkles points={[[30, 30, 0.7], [850, 10, 0.9], [940, 1330, 0.6]]} />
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
  const a = !ctx.still;
  const headline = cl.headline?.trim() || 'Full Time';
  const message = cl.message?.trim() ?? '';
  const signoff = cl.signoff?.trim() ?? '';
  const title = ev.title?.trim() || "BALLON D'OR 2026";
  const date = fmtDate(ev.date);
  const location = ev.location?.trim() ?? '';
  const venue = ev.venue?.trim() ?? '';
  const names = c.players.map((p) => p.name?.trim()).filter(Boolean) as string[];

  const headSize = fitSize(headline, 880, 150, 64);
  const msgSize = tier(message, [[160, 34], [240, 31], [330, 28], [440, 25]], 23);
  const signSize = tier(signoff, [[22, 76], [32, 62], [44, 50]], 42);
  // the trophy takes what the message leaves: a longer message → a smaller trophy
  const msgLines = message ? message.split('\n').reduce((n, para) => n + Math.max(1, Math.ceil((para.length * msgSize * 0.47) / 880)), 0) : 2;
  const trophyW = Math.max(250, Math.min(380, 380 - Math.max(0, msgLines - 4) * 45));
  const stats = [`${word(c.seasons.length)} Seasons`, `${word(c.players.length)} Players`, `${c.awards.length} Awards`];

  return (
    <StoryShell ctx={ctx} section="closing" background="carpet" beams className="cl-story cl-fin" decor={<FinaleDecor />}>
      <div className={`cl-fin__whistle ${a ? 'anim-in' : ''}`} style={d(0)}>
        <i />
        <Whistle />
        <span>The Final Whistle</span>
        <i />
      </div>
      <h1 className={`cl-fin__headline display gold-text ${a ? 'anim-zoom' : ''}`} style={{ ...d(120), fontSize: headSize }}>
        {headline}
      </h1>
      <div className={`cl-fin__score ${a ? 'anim-in' : ''}`} style={d(240)}>
        <b>FT</b>
        {stats.map((s, i) => (
          <React.Fragment key={s}>
            {i > 0 && <i className="cl-dot" />}
            <span>{s}</span>
          </React.Fragment>
        ))}
      </div>

      <div className={`cl-fin__trophy ${a ? 'anim-zoom' : ''}`} style={d(320)}>
        <div className="cl-fin__rays" />
        <HeroTrophy width={trophyW} engraving={title.toUpperCase()} subEngraving="UNTIL NEXT SEASON" reflection={false} />
      </div>

      <div className={`cl-fin__msg ${a ? 'anim-in' : ''}`} style={d(520)}>
        {message ? (
          <p style={{ fontSize: msgSize }}>{message}</p>
        ) : (
          <p className="ph" style={{ fontSize: 30 }}>
            A closing message for all players and guests will appear here.
          </p>
        )}
      </div>

      <div className={`cl-fin__call ${a ? 'anim-fade' : ''}`} style={d(680)}>
        <div className="cl-fin__call-k">
          <i />
          <span>Curtain Call</span>
          <i />
        </div>
        <div className="cl-fin__names">
          {names.length ? (
            names.map((n, i) => (
              <React.Fragment key={i}>
                {i > 0 && <i className="cl-dot" />}
                <span>{n}</span>
              </React.Fragment>
            ))
          ) : (
            <span className="ph">The squad</span>
          )}
        </div>
      </div>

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

      <div className={`cl-fin__event ${a ? 'anim-fade' : ''}`} style={d(960)}>
        <span className="cl-fin__event-title">{title}</span>
        <span className="cl-fin__event-row">
          <span className={date ? '' : 'ph'}>{date || 'Date TBA'}</span>
          <i className="cl-dot" />
          <span className={location || venue ? '' : 'ph'}>{[venue, location].filter(Boolean).join(', ') || 'Location TBA'}</span>
        </span>
      </div>
    </StoryShell>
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
const CONFETTI = (() => {
  const r = rng(20261220);
  const out: { x: number; y: number; w: number; h: number; rot: number; o: number; gold: boolean }[] = [];
  while (out.length < 70) {
    const x = 40 + r() * 1000;
    const y = 180 + r() * 1560;
    const c = { x, y, w: 7 + r() * 12, h: 3 + r() * 6, rot: r() * 180, o: 0.3 + r() * 0.55, gold: r() < 0.8 };
    // keep the text column clear: confetti only in the side gutters and the top band
    if (x > 70 && x < 1000 && y > 250 && y < 1700) continue;
    out.push(c);
  }
  return out;
})();

const FinaleDecor = React.memo(function FinaleDecor() {
  return (
    <>
      <div className="cl-glow cl-glow--fin" />
      <svg className="cl-confetti" width="1080" height="1920" viewBox="0 0 1080 1920" aria-hidden>
        {CONFETTI.map((c, i) => (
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
      <Sparkles points={[[150, 420, 0.9], [910, 360, 1.1], [180, 700, 0.6], [880, 820, 0.7]] as [number, number, number][]} />
    </>
  );
});

