import React from 'react';
import type { Content } from '../../types';
import type { StoryCtx, StoryDef } from '../../stories/types';
import { isLandscape } from '../../stories/types';
import { StoryShell, d, isEmpty } from '../../components/story';
import { HeroTrophy } from './HeroTrophy';
import { eventMoment, useCountdown } from './countdown';
import { fitSize } from './fit';
import './home.css';

export { HeroTrophy } from './HeroTrophy';

/* ============================================================================
 * PAGE 1 — HOME. The opening poster of the ceremony.
 * Portrait 1080×1920 (canvas px): title lockup 250–560 · trophy 520–1130 on the
 * red carpet · welcome 1130–1300 · invitation ticket (date/time/location +
 * countdown) anchored to the bottom of the safe zone (y 1670).
 * Landscape 1920×1080: three columns inside the safe zone (y 150–950):
 * title lockup + welcome (x 100–660) · the trophy centre stage on the red carpet
 * (plinth floor y 840) · the invitation ticket (x 1260–1820).
 * ========================================================================== */

export function homeStories(_content: Content): StoryDef[] {
  return [
    {
      id: 'home',
      section: 'home',
      title: 'Welcome',
      render: (ctx) => <HomeStory ctx={ctx} />,
    },
  ];
}

/** "BALLON D'OR 2026" → { lead: "BALLON", hero: "D'OR", year: "2026" } */
function splitTitle(raw: string) {
  const t = (raw || '').trim() || "BALLON D'OR 2026";
  const m = /^(.*?)[\s·—-]+((?:19|20)\d{2})$/.exec(t);
  const main = (m ? m[1] : t).trim();
  const year = m ? m[2] : '';
  const words = main.split(/\s+/);
  const hero = words.length > 1 ? words[words.length - 1] : main;
  const lead = words.length > 1 ? words.slice(0, -1).join(' ') : '';
  return { lead, hero, year };
}

const tier = (len: number, steps: [number, number][], min: number) => {
  for (const [max, size] of steps) if (len <= max) return size;
  return min;
};

function HomeStory({ ctx }: { ctx: StoryCtx }) {
  const ev = ctx.content.event;
  const { lead, hero, year } = splitTitle(ev.title);
  const mo = eventMoment(ev.date, ev.time, ev.timezone);
  const cd = useCountdown(mo.target, !ctx.still);

  // hero word is nowrap: size it from its estimated width so it never leaves the 900px zone
  const heroSize = fitSize(hero, 860, year ? 172 : 184, 56);
  const leadSize = tier(lead.length, [[8, 50], [14, 42], [20, 34]], 26);
  const tagline = ev.tagline?.trim() ?? '';
  const tagParts = tagline.split(/\s*,\s*/).filter(Boolean);
  const tagSize = tier(tagline.length, [[64, 29], [90, 26], [130, 23]], 21);
  const welcome = ev.welcome?.trim() ?? '';
  const venue = ev.venue?.trim() ?? '';
  const dress = ev.dressCode?.trim() ?? '';
  const location = ev.location?.trim() ?? '';

  // ---- ticket text tiers (longer values wrap to two lines instead of being cut)
  const locSize = tier(location.length, [[13, 34], [17, 30], [22, 27]], 24);
  const noteMain =
    cd.kind === 'unset'
      ? 'Date to be announced · countdown starts soon'
      : cd.kind === 'future' && !mo.hasTime
        ? `Counting to ${mo.short} · Time TBA`
        : `${mo.short}${mo.hasTime ? ` · ${mo.timeLabel}` : ''}`;

  // ---- vertical budget of the bottom column (welcome + ticket, 1200 → 1670).
  // The welcome keeps at least 3 lines (or what it needs); the ticket may grow
  // into the rest: location → 2 lines first, then venue, then dress code on its
  // own line. Anything that does not fit stays on one line with an ellipsis.
  const LH = 1.36;
  const linesAt = (fs: number) => Math.ceil((welcome.length * fs * 0.42) / 860 + 0.12);
  const BASE = 128; // welcome height with a standard ticket
  const welNeed = welcome ? Math.min(linesAt(22), 3) * 22 * LH : 40;
  const wantLoc = location.length > 22;
  const wantVenue = venue.length > 24;
  const wantDress = !!dress && noteMain.length + dress.length + 16 > 64;
  const compact = wantLoc || wantVenue || wantDress; // shorter countdown tiles (−18px)
  let room = BASE + (compact ? 18 : 0) - welNeed;
  const take = (want: boolean, h: number) => {
    if (!want || room < h) return false;
    room -= h;
    return true;
  };
  const locLines = take(wantLoc, 30) ? 2 : 1;
  const venueLines = take(wantVenue, 24) ? 2 : 1;
  const dressOwnLine = take(wantDress, 28);
  const extra = (locLines - 1) * 30 + (venueLines - 1) * 24 + (dressOwnLine ? 28 : 0);
  const welBudget = BASE + (compact ? 18 : 0) - extra;
  const welSize = [32, 29, 26, 24, 22].find((fs) => linesAt(fs) * fs * LH <= welBudget) ?? 22;
  const welClamp = Math.max(1, Math.floor(welBudget / (welSize * LH)));

  const tiles: [string, string][] =
    cd.kind === 'future'
      ? [
          [String(cd.days).padStart(2, '0'), cd.days === 1 ? 'Day' : 'Days'],
          [String(cd.hours).padStart(2, '0'), 'Hours'],
          [String(cd.minutes).padStart(2, '0'), 'Minutes'],
          [String(cd.seconds).padStart(2, '0'), 'Seconds'],
        ]
      : [
          ['—', 'Days'],
          ['—', 'Hours'],
          ['—', 'Minutes'],
          ['—', 'Seconds'],
        ];

  const countLabel = cd.kind === 'live' ? 'The ceremony' : cd.kind === 'over' ? 'Full time' : 'Countdown to kick-off';
  const countBody =
    cd.kind === 'live' ? (
      <div className="hm-here">
        <div className="hm-here-title gold-text">The Golden Night is here</div>
        <div className="hm-here-sub">Take your seat · the envelopes are open</div>
      </div>
    ) : cd.kind === 'over' ? (
      <div className="hm-here">
        <div className="hm-here-title gold-text">Thank you for a legendary night</div>
        <div className="hm-here-sub">The final whistle has blown · see you next season</div>
      </div>
    ) : (
      <div className={`hm-count ${cd.kind === 'unset' ? 'is-unset' : ''}`}>
        {tiles.map(([n, l], i) => (
          <React.Fragment key={l}>
            {i > 0 && <span className="hm-colon">:</span>}
            <div className="hm-tile">
              <b>{n}</b>
              <small>{l}</small>
            </div>
          </React.Fragment>
        ))}
      </div>
    );
  const engraving = (lead ? `${lead} ${hero}` : hero).toUpperCase();
  const subEngraving = `AWARDS CEREMONY${year ? ` · ${year}` : ''}`;

  if (isLandscape(ctx)) {
    // ---- left column (x 100–660, 560 wide): title lockup, tagline, welcome.
    const COL = 540;
    const heroL = fitSize(hero, COL, year ? 168 : 180, 56);
    const leadL = tier(lead.length, [[8, 46], [14, 38], [20, 31]], 25);
    const stackTag = tagParts.length >= 2 && tagParts.length <= 4 && tagParts.every((p) => p.length <= 30);
    const tagL = stackTag ? 28 : tier(tagline.length, [[50, 28], [90, 25], [130, 22]], 20);
    const tagLines = tagline === '' ? 1 : stackTag ? tagParts.length : Math.min(4, Math.ceil((tagline.length * tagL * 0.45) / COL + 0.1));
    const headH = 45 + (lead ? leadL + 12 : 0) + heroL * 1.0 + (year ? 38 : 0) + 8 + tagLines * tagL * 1.3;
    const welBudgetL = Math.max(90, 800 - headH - 60);
    const linesL = (fs: number) => Math.ceil((welcome.length * fs * 0.42) / COL + 0.12);
    const welL = [30, 28, 26, 24, 22, 20].find((fs) => linesL(fs) * fs * LH <= welBudgetL && linesL(fs) <= 7) ?? 20;
    const welClampL = Math.max(1, Math.min(7, Math.floor(welBudgetL / (welL * LH))));

    return (
      <StoryShell ctx={ctx} section="home" background="carpet" beams decor={<HomeDecorMemo land />} safe={false}>
        {year && (
          <div className="hm-year hm-year--land anim-fade" style={d(500)} aria-hidden>
            {year}
          </div>
        )}

        {/* ---------- left: title lockup + welcome ---------- */}
        <div className="hm-lcol">
          <div className="hm-kicker anim-in" style={d(80)}>
            <span className="hm-kicker-line" />
            <span>Welcome to</span>
            <span className="hm-kicker-line" />
          </div>
          {lead && (
            <div className="hm-lead anim-in" style={{ ...d(180), fontSize: leadL }}>
              {lead}
            </div>
          )}
          <h1 className="hm-hero gold-text anim-zoom" style={{ ...d(260), fontSize: heroL }}>
            {hero}
          </h1>
          {year && (
            <div className="hm-yr anim-in" style={d(340)}>
              <i className="hm-yr-line" />
              <i className="hm-tag-dot" />
              <span className="gold-text">{year}</span>
              <i className="hm-tag-dot" />
              <i className="hm-yr-line hm-yr-line--r" />
            </div>
          )}
          <div className={`hm-tag anim-in ${stackTag ? 'hm-tag--stack' : ''}`} style={{ ...d(420), fontSize: tagL }}>
            {tagline === '' ? (
              <span className="ph">Tagline to be announced</span>
            ) : stackTag ? (
              tagParts.map((p, i) => <span key={i}>{p}</span>)
            ) : (
              <span>{tagline}</span>
            )}
          </div>
          <div className="hm-lrule anim-in" style={d(560)} aria-hidden>
            <i />
            <b />
            <i />
          </div>
          <div className="hm-lwelcome anim-in" style={d(700)}>
            {welcome ? (
              <p style={{ fontSize: welL, WebkitLineClamp: welClampL }}>{welcome}</p>
            ) : (
              <p className="ph" style={{ fontSize: 26 }}>
                A welcome message for all players and guests will appear here.
              </p>
            )}
          </div>
        </div>

        {/* ---------- centre stage: the trophy on the red carpet ---------- */}
        <div className="hm-trophy hm-trophy--land anim-zoom" style={d(300)}>
          <TrophyMemo width={460} engraving={engraving} subEngraving={subEngraving} />
        </div>

        {/* ---------- right: the invitation ticket ---------- */}
        <div className="hm-rcol">
          <div className="hm-ticket hm-ticket--land anim-in" style={d(850)}>
            <div className="hm-lrows">
              <div className="hm-lrow">
                <div className="hm-label">
                  <IconCalendar /> Date
                </div>
                <div className="hm-lval">
                  {mo.target !== null ? (
                    <>
                      <div className="hm-val">{mo.monthDay}</div>
                      <div className="hm-sub">
                        {mo.weekday} · {mo.year}
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="hm-val ph">Date TBA</div>
                      <div className="hm-sub ph">To be announced</div>
                    </>
                  )}
                </div>
              </div>
              <div className="hm-lrow">
                <div className="hm-label">
                  <IconClock /> Kick-off
                </div>
                <div className="hm-lval">
                  {mo.target !== null && mo.hasTime ? (
                    <>
                      <div className="hm-val">{mo.timeLabel}</div>
                      <div className="hm-sub">{mo.zoneName}</div>
                    </>
                  ) : (
                    <>
                      <div className="hm-val ph">Time TBA</div>
                      <div className="hm-sub ph">To be announced</div>
                    </>
                  )}
                </div>
              </div>
              <div className="hm-lrow">
                <div className="hm-label">
                  <IconPin /> Location
                </div>
                <div className="hm-lval">
                  <div
                    className={`hm-val hm-val--wrap ${isEmpty(location) ? 'ph' : ''}`}
                    style={{ fontSize: isEmpty(location) ? 32 : tier(location.length, [[16, 32], [22, 29], [30, 26]], 23) }}
                  >
                    {isEmpty(location) ? 'Location TBA' : location}
                  </div>
                  <div className={`hm-sub hm-sub--wrap ${venue ? '' : 'ph'}`}>{venue || 'Venue to be announced'}</div>
                </div>
              </div>
            </div>

            <div className="hm-perf">
              <i />
              <span>{countLabel}</span>
              <i />
            </div>

            {countBody}

            <div className="hm-note is-stacked">
              <span className={cd.kind === 'unset' ? 'ph' : undefined}>{noteMain}</span>
              {dress && <span className="hm-dress">Dress code · {dress}</span>}
            </div>
          </div>
        </div>
      </StoryShell>
    );
  }


  return (
    <StoryShell ctx={ctx} section="home" background="carpet" beams decor={<HomeDecorMemo />} safe={false}>
      {/* giant year watermark behind the trophy */}
      {year && (
        <div className="hm-year anim-fade" style={d(500)} aria-hidden>
          {year}
        </div>
      )}

      {/* ---------- title lockup ---------- */}
      <div className="hm-top">
        <div className="hm-kicker anim-in" style={d(80)}>
          <span className="hm-kicker-line" />
          <span>Welcome to</span>
          <span className="hm-kicker-line" />
        </div>
        {lead && (
          <div className="hm-lead anim-in" style={{ ...d(180), fontSize: leadSize }}>
            {lead}
          </div>
        )}
        <h1 className="hm-hero gold-text anim-zoom" style={{ ...d(260), fontSize: heroSize }}>
          {hero}
        </h1>
        {year && (
          <div className="hm-yr anim-in" style={d(340)}>
            <i className="hm-yr-line" />
            <i className="hm-tag-dot" />
            <span className="gold-text">{year}</span>
            <i className="hm-tag-dot" />
            <i className="hm-yr-line hm-yr-line--r" />
          </div>
        )}
        <div className="hm-tag anim-in" style={{ ...d(420), fontSize: tagSize }}>
          {tagline === '' ? (
            <span className="ph">Tagline to be announced</span>
          ) : tagParts.length >= 2 && tagParts.length <= 4 && tagline.length <= 90 ? (
            tagParts.map((p, i) => (
              <React.Fragment key={i}>
                {i > 0 && <i className="hm-tag-dot" />}
                <span>{p}</span>
              </React.Fragment>
            ))
          ) : (
            <span>{tagline}</span>
          )}
        </div>
      </div>

      {/* ---------- the trophy ---------- */}
      {/* static on purpose: the plinth must stay planted on the carpet */}
      <div className="hm-trophy anim-zoom" style={d(300)}>
        <TrophyMemo width={540} engraving={engraving} subEngraving={subEngraving} />
      </div>

      {/* ---------- welcome + ticket: one column, top fixed under the plinth ---------- */}
      <div className="hm-bottom">
      <div className="hm-welcome anim-in" style={d(700)}>
        {welcome ? (
          <p style={{ fontSize: welSize, WebkitLineClamp: welClamp }}>{welcome}</p>
        ) : (
          <p className="ph" style={{ fontSize: 28 }}>
            A welcome message for all players and guests will appear here.
          </p>
        )}
      </div>

      {/* ---------- invitation ticket ---------- */}
      <div className={`hm-ticket anim-in ${compact ? 'is-compact' : ''}`} style={d(850)}>
        <div className="hm-info">
          <div className="hm-cell">
            <div className="hm-label">
              <IconCalendar /> Date
            </div>
            {mo.target !== null ? (
              <>
                <div className="hm-val">{mo.monthDay}</div>
                <div className="hm-sub">
                  {mo.weekday} · {mo.year}
                </div>
              </>
            ) : (
              <>
                <div className="hm-val ph">Date TBA</div>
                <div className="hm-sub ph">To be announced</div>
              </>
            )}
          </div>
          <div className="hm-cell">
            <div className="hm-label">
              <IconClock /> Kick-off
            </div>
            {mo.target !== null && mo.hasTime ? (
              <>
                <div className="hm-val">{mo.timeLabel}</div>
                <div className="hm-sub">{mo.zoneName}</div>
              </>
            ) : (
              <>
                <div className="hm-val ph">Time TBA</div>
                <div className="hm-sub ph">To be announced</div>
              </>
            )}
          </div>
          <div className="hm-cell">
            <div className="hm-label">
              <IconPin /> Location
            </div>
            <div className={`hm-val ${locLines > 1 ? 'hm-val--wrap' : ''} ${isEmpty(location) ? 'ph' : ''}`} style={{ fontSize: isEmpty(location) ? 34 : locSize }}>
              {isEmpty(location) ? 'Location TBA' : location}
            </div>
            <div className={`hm-sub ${venueLines > 1 ? 'hm-sub--wrap' : ''} ${venue ? '' : 'ph'}`}>{venue || 'Venue to be announced'}</div>
          </div>
        </div>

        <div className="hm-perf">
          <i />
          <span>{countLabel}</span>
          <i />
        </div>

        {countBody}

        <div className={`hm-note ${dressOwnLine ? 'is-stacked' : ''}`}>
          <span className={cd.kind === 'unset' ? 'ph' : undefined}>{noteMain}</span>
          {dress && (
            <>
              {!dressOwnLine && <i className="hm-tag-dot" />}
              <span className="hm-dress">Dress code · {dress}</span>
            </>
          )}
        </div>
      </div>
      </div>
    </StoryShell>
  );
}

/* ---------------------------------------------------------------- icons -- */
const IconCalendar = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
    <rect x="3.5" y="5" width="17" height="15" rx="2" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
  </svg>
);
const IconClock = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </svg>
);
const IconPin = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
    <path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z" />
    <circle cx="12" cy="10" r="2.4" />
  </svg>
);

/* -------------------------------------------------------------- decor --- */
// Deterministic pseudo-random so exports and the viewer are identical.
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

type Confetti = { x: number; y: number; w: number; h: number; rot: number; o: number; gold: boolean; round: boolean };

/** Deterministic confetti over a canvas, kept out of the `clear` zones so text and the trophy stay clean. */
function makeConfetti(seed: number, count: number, area: [number, number, number, number], clear: [number, number, number, number][]): Confetti[] {
  const r = rng(seed);
  const [ax, ay, aw, ah] = area;
  const out: Confetti[] = [];
  let guard = 0;
  while (out.length < count && guard++ < 20000) {
    const x = ax + r() * aw;
    const y = ay + r() * ah;
    const c = { x, y, w: 6 + r() * 12, h: 3 + r() * 6, rot: r() * 180, o: 0.35 + r() * 0.6, gold: r() < 0.78, round: r() < 0.25 };
    if (clear.some(([x0, y0, x1, y1]) => x > x0 - 14 && x < x1 && y > y0 - 10 && y < y1)) continue;
    out.push(c);
  }
  return out;
}

/** Stage geometry per orientation. Carpet vanishes toward the plinth (cx, top). */
interface Stage {
  w: number;
  h: number;
  cx: number;
  /** carpet top (= plinth floor line) and half-widths at the top / bottom edge */
  top: number;
  topHW: number;
  botHW: number;
  /** stanchions on the left side [x, y, scale], mirrored around cx */
  posts: [number, number, number][];
  /** follow-spot polygons (left, right) */
  spots: [string, string];
  flashes: [number, number, number][];
  confetti: Confetti[];
}

const PORTRAIT_STAGE: Stage = {
  w: 1080,
  h: 1920,
  cx: 540,
  top: 1124,
  topHW: 196,
  botHW: 640,
  posts: [
    [140, 1192, 1.22],
    [252, 1156, 0.96],
    [336, 1131, 0.74],
  ],
  spots: ['-60,0 160,0 600,1150 470,1150', '920,0 1140,0 610,1150 480,1150'],
  flashes: [
    [128, 700, 1.05],
    [968, 640, 1.2],
    [214, 1000, 0.55],
    [880, 930, 0.65],
    [70, 236, 0.5],
    [1010, 1080, 0.45],
  ],
  confetti: makeConfetti(20261231, 58, [50, 200, 980, 1490], [
    [110, 236, 970, 600], // title lockup
    [280, 600, 800, 1205], // trophy
    [80, 1195, 1000, 1700], // welcome + ticket
  ]),
};

const LANDSCAPE_STAGE: Stage = {
  w: 1920,
  h: 1080,
  cx: 960,
  top: 842,
  topHW: 150,
  botHW: 430,
  posts: [
    [664, 952, 0.84],
    [744, 886, 0.64],
  ],
  spots: ['180,0 520,0 1010,860 880,860', '1400,0 1740,0 1040,860 910,860'],
  flashes: [
    [760, 250, 0.75],
    [1170, 214, 0.85],
    [52, 560, 0.5],
    [1870, 470, 0.55],
    [706, 760, 0.45],
    [1218, 720, 0.5],
  ],
  confetti: makeConfetti(20261226, 46, [40, 130, 1840, 900], [
    [90, 140, 680, 960], // title lockup + welcome
    [1240, 140, 1830, 960], // ticket
    [700, 300, 1220, 860], // trophy
  ]),
};

const TrophyMemo = React.memo(HeroTrophy);
// the countdown re-renders the story every second: keep the heavy SVG layers memoised
const HomeDecorMemo = React.memo(function HomeDecorInner({ land }: { land?: boolean }) {
  return <HomeDecor stage={land ? LANDSCAPE_STAGE : PORTRAIT_STAGE} />;
});

function HomeDecor({ stage }: { stage: Stage }) {
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const id = (n: string) => `hd${uid}${n}`;
  const url = (n: string) => `url(#${id(n)})`;
  const { w: W, h: H, cx: CX, top: CARPET_TOP, topHW: TOP_HW, botHW: BOT_HW, posts } = stage;
  return (
    <div className="hm-decor" aria-hidden>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        <defs>
          <linearGradient id={id('carpet')} x1="0" y1={CARPET_TOP} x2="0" y2={H} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#3a0612" />
            <stop offset=".12" stopColor="#7a0c22" />
            <stop offset=".45" stopColor="#5a0918" />
            <stop offset="1" stopColor="#2a040c" />
          </linearGradient>
          <radialGradient id={id('carpetLight')} gradientUnits="userSpaceOnUse" cx={CX} cy={CARPET_TOP + 40} r="520">
            <stop offset="0" stopColor="#ff6b7d" stopOpacity=".5" />
            <stop offset=".5" stopColor="#d3223f" stopOpacity=".18" />
            <stop offset="1" stopColor="#d3223f" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={id('edge')} x1="0" y1={CARPET_TOP} x2="0" y2={H} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#f6dc8a" stopOpacity=".9" />
            <stop offset="1" stopColor="#a77d24" stopOpacity=".25" />
          </linearGradient>
          <linearGradient id={id('spotL')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff4d0" stopOpacity=".09" />
            <stop offset="1" stopColor="#fff4d0" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={id('spotR')} x1="1" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff4d0" stopOpacity=".09" />
            <stop offset="1" stopColor="#fff4d0" stopOpacity="0" />
          </linearGradient>
          <radialGradient id={id('flash')}>
            <stop offset="0" stopColor="#fff" stopOpacity="1" />
            <stop offset=".12" stopColor="#fffbe8" stopOpacity=".85" />
            <stop offset=".4" stopColor="#ffe9b0" stopOpacity=".22" />
            <stop offset="1" stopColor="#ffe9b0" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={id('post')} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#5f4412" />
            <stop offset=".35" stopColor="#fff1bd" />
            <stop offset=".6" stopColor="#dcb04a" />
            <stop offset="1" stopColor="#5f4412" />
          </linearGradient>
          <linearGradient id={id('rope')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#e0405a" />
            <stop offset=".5" stopColor="#a5132d" />
            <stop offset="1" stopColor="#4a0612" />
          </linearGradient>
          <linearGradient id={id('vign')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#07050a" stopOpacity="0" />
            <stop offset="1" stopColor="#07050a" stopOpacity=".55" />
          </linearGradient>
        </defs>

        {/* follow-spots converging on the trophy */}
        <polygon points={stage.spots[0]} fill={url('spotL')} />
        <polygon points={stage.spots[1]} fill={url('spotR')} />

        {/* red carpet */}
        <path d={`M${CX - TOP_HW} ${CARPET_TOP} L${CX + TOP_HW} ${CARPET_TOP} L${CX + BOT_HW} ${H} L${CX - BOT_HW} ${H}Z`} fill={url('carpet')} />
        <path d={`M${CX - TOP_HW} ${CARPET_TOP} L${CX + TOP_HW} ${CARPET_TOP} L${CX + BOT_HW} ${H} L${CX - BOT_HW} ${H}Z`} fill={url('carpetLight')} />
        {/* velvet pile lines */}
        <g stroke="rgba(0,0,0,.22)" strokeWidth="2">
          {Array.from({ length: 13 }, (_, i) => {
            const u = -1 + (2 * (i + 1)) / 14;
            return <line key={i} x1={CX + TOP_HW * u} y1={CARPET_TOP} x2={CX + BOT_HW * u} y2={H} />;
          })}
        </g>
        {/* gold carpet borders */}
        <g stroke={url('edge')} strokeWidth="3" fill="none">
          <line x1={CX - TOP_HW + 10} y1={CARPET_TOP} x2={CX - BOT_HW + 34} y2={H} />
          <line x1={CX + TOP_HW - 10} y1={CARPET_TOP} x2={CX + BOT_HW - 34} y2={H} />
        </g>
        <rect x="0" y={CARPET_TOP} width={W} height={H - CARPET_TOP} fill={url('vign')} />

        {/* stanchions + velvet ropes along both sides of the carpet */}
        {([-1, 1] as const).map((side) => {
          const pts = posts.map(([x, y, sc]) => ({ x: side < 0 ? x : 2 * CX - x, y, s: sc }));
          return (
            <g key={side}>
              {pts.slice(0, -1).map((p, i) => {
                const q = pts[i + 1];
                const y0 = p.y - 92 * p.s;
                const y1 = q.y - 92 * q.s;
                const mx = (p.x + q.x) / 2;
                const my = Math.max(y0, y1) + 34 * (p.s + q.s) * 0.5;
                const w = 7 * (p.s + q.s) * 0.5;
                return (
                  <path key={i} d={`M${p.x} ${y0} Q${mx} ${my + 18} ${q.x} ${y1}`} stroke={url('rope')} strokeWidth={w} fill="none" strokeLinecap="round" />
                );
              })}
              {pts.map((p, i) => (
                <g key={i} transform={`translate(${p.x} ${p.y}) scale(${p.s})`}>
                  <ellipse cx="0" cy="0" rx="26" ry="6" fill="rgba(0,0,0,.5)" />
                  <path d="M-22 0 Q-22 -10 -8 -12 L8 -12 Q22 -10 22 0Z" fill={url('post')} />
                  <rect x="-4" y="-92" width="8" height="82" rx="3" fill={url('post')} />
                  <circle cx="0" cy="-98" r="9" fill={url('post')} />
                  <circle cx="-2.5" cy="-101" r="3" fill="#fff8de" opacity=".8" />
                </g>
              ))}
            </g>
          );
        })}

        {/* paparazzi flashbulbs */}
        {stage.flashes.map(([x, y, s], i) => (
          <g key={i} transform={`translate(${x} ${y}) scale(${s})`} opacity={0.75}>
            <circle r="90" fill={url('flash')} />
            <path d="M0 -120 L4 -4 L120 0 L4 4 L0 120 L-4 4 L-120 0 L-4 -4Z" fill="#fffbe8" opacity=".55" />
            <path d="M-50 -50 L2 -2 L50 50 L-2 2Z M50 -50 L2 2 L-50 50 L-2 -2Z" fill="#fffbe8" opacity=".25" />
          </g>
        ))}

        {/* gold confetti */}
        {stage.confetti.map((c, i) =>
          c.round ? (
            <circle key={i} cx={c.x} cy={c.y} r={c.h * 0.7} fill={c.gold ? '#f1d27a' : '#e0405a'} opacity={c.o} />
          ) : (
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
          ),
        )}
      </svg>
    </div>
  );
}
