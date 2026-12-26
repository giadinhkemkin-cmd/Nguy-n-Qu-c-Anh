import type { CSSProperties, ReactNode } from 'react';
import type { Award, Content, Season } from '../../types';
import type { StoryCtx, StoryDef } from '../../stories/types';
import { isLandscape } from '../../stories/types';
import { StoryShell, BrandMark, d } from '../../components/story';
import { Trophy } from '../../components/trophies';
import { balance2, displayEm, fitSize } from '../home/fit';
import { awardCounts, getResult, hasRunnersUp, mainAwards, resultHasPlacements, resultKeys, specialAwards } from '../../lib/content';

/** How a group announces its results, from what is entered: nothing yet → the
 *  group's usual format; some podiums → "winner · podium where awarded". */
function placesFormat(c: Content, awards: Award[], usual: 'podium' | 'winner'): 'podium' | 'mixed' | 'winner' {
  const sets = awards.flatMap((a) => resultKeys(a).map((k) => getResult(a, k))).filter(resultHasPlacements);
  if (!sets.length) return usual;
  const podiums = sets.filter((r) => hasRunnersUp(c, r)).length;
  return podiums === 0 ? 'winner' : podiums === sets.length ? 'podium' : 'mixed';
}
import './about.css';

/* ============================================================================
 * PAGE 2 — ABOUT. "What Is BALLON D'OR?"
 *   about-intro    concept + key facts (players / seasons / awards) + timeline + history
 *   about-awards   the complete list of ENABLED award categories and how each is decided:
 *                  main awards → a podium every season, in ceremony order;
 *                  special awards → one winner across all four seasons combined.
 * Both pages have a portrait (1080×1920) and a landscape (1920×1080) layout.
 * All copy comes from content (admin-editable); every count is computed from the
 * enabled awards (awardCounts / mainAwards / specialAwards); sizes adapt to text length.
 * ========================================================================== */

export function aboutStories(_content: Content): StoryDef[] {
  return [
    { id: 'about-intro', section: 'about', title: "What Is Ballon d'Or?", render: (ctx) => <AboutIntro ctx={ctx} /> },
    { id: 'about-awards', section: 'about', title: 'Award Categories', render: (ctx) => <AboutAwards ctx={ctx} /> },
  ];
}

/* ---------------------------------------------------------------- utils -- */

/** First matching size for the text length; `min` if longer than every step. */
const tier = (len: number, steps: [number, number][], min: number) => {
  for (const [max, size] of steps) if (len <= max) return size;
  return min;
};
const txt = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

/** "BALLON D'OR 2026" → "BALLON D'OR" */
function brandName(content: Content) {
  const t = txt(content.event.title) || "BALLON D'OR 2026";
  return t.replace(/[\s·—-]+(?:19|20)\d{2}$/, '').trim() || t;
}

function splitRange(range: string): [string, string] {
  const parts = txt(range).split(/\s*[–—-]\s*/);
  return [parts[0] ?? '', parts.length > 1 ? parts[parts.length - 1] : ''];
}

/** Big nowrap display title fitted to `width`; long names break onto two balanced lines. */
function fitTitle(full: string, width: number, max: number): { title: ReactNode; size: number } {
  const one = fitSize(full, width, max);
  const [l1, l2] = one < 64 ? balance2(full) : [full, ''];
  if (!l2) return { title: full, size: one };
  const size = Math.max(36, Math.min(Math.round(max * 0.82), Math.floor(width / Math.max(displayEm(l1), displayEm(l2)))));
  return {
    title: (
      <>
        {l1}
        <br />
        {l2}
      </>
    ),
    size,
  };
}

/** Shared page heading: kicker, title (+ optional italic pre-line). */
function AbHead({ kicker, pre, title, titleSize = 104, delay = 0, align = 'center' }: { kicker: string; pre?: ReactNode; title: ReactNode; titleSize?: number; delay?: number; align?: 'center' | 'left' }) {
  return (
    <header className={`ab-head ab-head--${align}`}>
      <div className="ab-kicker anim-in" style={d(delay)}>
        {align === 'center' && <i />}
        <span>{kicker}</span>
        <i />
      </div>
      {pre && (
        <div className="ab-pre anim-in" style={d(delay + 80)}>
          {pre}
        </div>
      )}
      <h1 className="ab-title gold-text anim-zoom" style={{ ...d(delay + 140), fontSize: titleSize }}>
        {title}
      </h1>
    </header>
  );
}

function SubHead({ children, style, left }: { children: ReactNode; style?: CSSProperties; left?: boolean }) {
  return (
    <div className={`ab-sub ${left ? 'ab-sub--left' : ''}`} style={style}>
      <span>{children}</span>
    </div>
  );
}

/* =========================================================== about-intro == */

function AboutIntro({ ctx }: { ctx: StoryCtx }) {
  const c = ctx.content;
  const land = isLandscape(ctx);
  const brand = brandName(c);
  const concept = txt(c.about.concept);
  const history = txt(c.about.history);
  const seasons = c.seasons ?? [];
  const counts = awardCounts(c);

  const facts: [number, string][] = [
    [c.players.length, plural(c.players.length, 'Player', 'Players')],
    [seasons.length, plural(seasons.length, 'Season', 'Seasons')],
    [counts.total, plural(counts.total, 'Award', 'Awards')],
  ];

  const conceptPh = 'The concept of the ceremony will be written here.';
  const historyPh = 'The story of how it all started will be written here.';

  if (land) {
    // landscape: text column left (title, concept, history) · career card right
    const { title, size } = fitTitle(`${brand}?`, 860, 116);
    const conceptSize = tier(concept.length, [[120, 42], [180, 40], [240, 36], [320, 32], [420, 28]], 24);
    const historySize = tier(history.length, [[160, 28], [240, 27], [320, 25], [420, 23], [540, 21]], 19);
    return (
      <StoryShell ctx={ctx} section="about" background="editorial" beams decor={<IntroDecor />}>
        <div className="ab-il">
          <div className="ab-il-text">
            <AbHead align="left" kicker="The Concept" pre="What is" title={title} titleSize={size} />
            <p className={`ab-lead ab-lead--left anim-in ${concept ? '' : 'ph'}`} style={{ ...d(380), fontSize: concept ? conceptSize : 32 }}>
              {concept || conceptPh}
            </p>
            <div className="ab-history ab-history--left anim-in" style={d(780)}>
              <SubHead left>Why it was created</SubHead>
              <p className={history ? '' : 'ph'} style={{ fontSize: history ? historySize : 24 }}>
                {history || historyPh}
              </p>
            </div>
          </div>
          <div className="ab-il-card anim-in" style={d(520)}>
            <CareerCard facts={facts} seasons={seasons} />
          </div>
        </div>
      </StoryShell>
    );
  }

  const { title, size: titleSize } = fitTitle(`${brand}?`, 900, 112);
  const conceptSize = tier(concept.length, [[120, 42], [180, 38], [240, 34], [320, 30], [420, 27]], 24);
  const historySize = tier(history.length, [[160, 32], [240, 30], [320, 28], [420, 25], [540, 23]], 21);

  return (
    <StoryShell ctx={ctx} section="about" background="editorial" beams decor={<IntroDecor />}>
      <AbHead kicker="The Concept" pre="What is" title={title} titleSize={titleSize} />

      <div className="ab-intro-body">
        <p className={`ab-lead anim-in ${concept ? '' : 'ph'}`} style={{ ...d(380), fontSize: concept ? conceptSize : 34 }}>
          {concept || conceptPh}
        </p>

        <div className="anim-in" style={d(520)}>
          <CareerCard facts={facts} seasons={seasons} />
        </div>

        <div className="ab-history anim-in" style={d(780)}>
          <SubHead>Why it was created</SubHead>
          <p className={history ? '' : 'ph'} style={{ fontSize: history ? historySize : 28 }}>
            {history || historyPh}
          </p>
        </div>
      </div>
    </StoryShell>
  );
}

/** Gold-framed card: players / seasons / awards + the four-season timeline. */
function CareerCard({ facts, seasons }: { facts: [number, string][]; seasons: Season[] }) {
  const first = seasons[0] ? splitRange(seasons[0].range)[0] : '';
  const last = seasons.length ? splitRange(seasons[seasons.length - 1].range)[1] : '';
  return (
    <div className="ab-career">
      <div className="ab-facts">
        {facts.map(([n, label], i) => (
          <div className="ab-fact" key={i}>
            <b className="gold-text">{n}</b>
            <span>{label}</span>
            {i < facts.length - 1 && <i className="ab-fact-sep" />}
          </div>
        ))}
      </div>

      <div className="ab-timeline">
        <div className="ab-tl-span">
          <Ph0 v={first} f="Start TBA" />
          <span className="ab-tl-arrow">
            <i />
          </span>
          <Ph0 v={last} f="Finale TBA" />
        </div>
        <div className="ab-tl-track">
          {seasons.length > 1 && <div className="ab-tl-line" style={{ left: `${50 / seasons.length}%`, right: `${50 / seasons.length}%` }} />}
          {seasons.map((s, i) => {
            const [a, b] = splitRange(s.range);
            return (
              <div className="ab-tl-node" key={s.id}>
                <div className="ab-tl-dot">
                  <span>S{i + 1}</span>
                </div>
                <div className="ab-tl-label">{txt(s.label) || `Season ${i + 1}`}</div>
                <div className="ab-tl-range">
                  {a || b ? (
                    <>
                      {a}
                      {b && <br />}
                      {b}
                    </>
                  ) : (
                    <span className="ph">Dates TBA</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const Ph0 = ({ v, f }: { v: string; f: string }) => <span className={v ? '' : 'ph'}>{v || f}</span>;

function IntroDecor() {
  return (
    <div className="ab-decor" aria-hidden>
      <div className="ab-glow ab-glow--tr" />
      <div className="ab-glow ab-glow--bl" />
    </div>
  );
}

/* ========================================================== about-awards == */

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const NUM_WORD = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

/** Mini podium: 2nd · 1st · 3rd bars. */
const PodiumIcon = () => (
  <svg viewBox="0 0 30 22" width="30" height="22" aria-hidden>
    <rect x="0.5" y="8" width="9" height="13.5" rx="1" fill="currentColor" opacity=".55" />
    <rect x="10.5" y="2" width="9" height="19.5" rx="1" fill="currentColor" />
    <rect x="20.5" y="12" width="9" height="9.5" rx="1" fill="currentColor" opacity=".35" />
  </svg>
);
/** A single star: one winner. */
const StarIcon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden>
    <path d="M12 2.2l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" fill="currentColor" />
  </svg>
);

/**
 * How a group of awards is decided, as one small gold pill:
 *   main    → [S1][S2][S3][S4] Every season │ ▃█▂ Podium · 1st 2nd 3rd
 *   special → [S1 – S4] All four seasons combined │ ★ Winner only
 */
type Places = 'podium' | 'mixed' | 'winner';
function AwardFormat({ kind, seasons, delay, places }: { kind: 'main' | 'special'; seasons: number; delay: number; places: Places }) {
  const n = Math.max(1, seasons);
  const word = NUM_WORD[n] ?? String(n);
  return (
    <div className={`ab-fmt ab-fmt--${kind} anim-in`} style={d(delay)}>
      <span className="ab-fmt-when">
        {kind === 'main' ? (
          <span className="ab-fmt-pips" aria-hidden>
            {Array.from({ length: n }, (_, i) => (
              <i key={i}>S{i + 1}</i>
            ))}
          </span>
        ) : (
          <span className="ab-fmt-span" aria-hidden>
            S1<b />S{n}
          </span>
        )}
        <span>{kind === 'main' ? (n === 1 ? 'The season' : 'Every season') : n === 1 ? 'The whole season' : `All ${word} seasons combined`}</span>
      </span>
      <i className="ab-fmt-sep" />
      <span className="ab-fmt-what">
        {kind === 'main' ? <PodiumIcon /> : <StarIcon />}
        <span>
          {places === 'podium' ? (
            <>
              Podium <em>·</em> 1st 2nd 3rd
            </>
          ) : places === 'mixed' ? (
            <>
              Winner <em>·</em> podium where awarded
            </>
          ) : (
            'Winner only'
          )}
        </span>
      </span>
    </div>
  );
}

/** Group heading: portrait = centred rule + pill below; landscape = label · rule · pill on one line. */
function GroupHead({ label, kind, seasons, delay, land, style, places }: { label: string; kind: 'main' | 'special'; seasons: number; delay: number; land: boolean; style?: CSSProperties; places: Places }) {
  if (land)
    return (
      <div className="ab-gh anim-in" style={{ ...d(delay), ...style }}>
        <span className="ab-gh-label">{label}</span>
        <i className="ab-gh-rule" />
        <AwardFormat kind={kind} seasons={seasons} delay={delay} places={places} />
      </div>
    );
  return (
    <>
      <SubHead style={style}>{label}</SubHead>
      <AwardFormat kind={kind} seasons={seasons} delay={delay} places={places} />
    </>
  );
}

const nameOf = (a: Award) => txt(a.name);

/**
 * The main awards in ceremony order, as a "trophy shelf".
 * Portrait: one column per award (trophy on top, name below).
 * Landscape: one horizontal card per award (trophy left, name right).
 */
function MainShelf({ main, land, delay }: { main: Award[]; land: boolean; delay: number }) {
  const MAX = 6;
  const shown = main.length > MAX ? main.slice(0, MAX - 1) : main;
  const more = main.length - shown.length;
  const n = shown.length;
  const tSize = land ? (n >= 6 ? 44 : n === 5 ? 50 : 56) : n >= 6 ? 72 : n === 5 ? 84 : n === 4 ? 96 : 108;
  const colW = land ? (1720 - (n - 1) * 18) / Math.max(1, n) - 28 : (900 - (n - 1) * 14) / Math.max(1, n) - 24;
  const base = land ? (n >= 6 ? 24 : 28) : n >= 6 ? 22 : n === 5 ? 25 : n === 4 ? 28 : 32;
  // landscape: one size for every card, fitted so the longest name stays on one line
  const longestName = shown.reduce((m, a) => Math.max(m, (nameOf(a) || 'Award TBA').length), 0);
  const landSize = Math.max(20, Math.min(base, Math.floor(colW / Math.max(1, longestName * 0.52))));
  const nameSize = (s: string) => {
    if (land) return landSize;
    // portrait columns wrap to two balanced lines: the longest word must fit on a line
    const longest = s.split(/\s+/).reduce((m, w) => Math.max(m, w.length), 0);
    const fit = Math.floor(colW / Math.max(1, longest * 0.56));
    return Math.max(18, Math.min(base, fit));
  };
  return (
    <>
      <ol
        className={`ab-shelf anim-in ${land ? 'ab-shelf--land' : ''}`}
        style={{ ...d(delay), gridTemplateColumns: `repeat(${Math.max(1, n)}, minmax(0, 1fr))` }}
      >
        {shown.map((a, i) => {
          const name = nameOf(a);
          const sub = txt(a.subtitle);
          const top = a.trophy === 'ballon' || a.trophy === 'ballonWomen';
          return (
            <li className={`ab-shelf-item ${top ? 'is-top' : ''}`} key={a.id}>
              <span className="ab-shelf-trophy">
                <Trophy kind={a.trophy} size={tSize} halo={false} />
              </span>
              <span className="ab-shelf-txt">
                <span className="ab-shelf-num">{ROMAN[i] ?? i + 1}</span>
                <span className={`ab-shelf-name ${name ? '' : 'ph'}`} style={{ fontSize: nameSize(name || 'Award TBA') }}>
                  {name || 'Award TBA'}
                </span>
                {sub && (
                  <span className="ab-shelf-sub" style={{ letterSpacing: sub.length <= 16 ? '.16em' : '.08em' }}>
                    {sub}
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ol>
      {more > 0 && <div className="ab-aw-more">+{more} more main {plural(more, 'award', 'awards')}</div>}
    </>
  );
}

/** Landscape special-award columns: at most 6 rows, fewest empty cells (then fewer columns). */
function landCols(n: number): number {
  if (n <= 4) return Math.max(1, Math.min(2, n));
  let best = 4;
  let bestEmpty = Infinity;
  for (const c of [2, 3, 4]) {
    const rows = Math.ceil(n / c);
    if (rows > 6) continue;
    const empty = rows * c - n;
    if (empty < bestEmpty) {
      best = c;
      bestEmpty = empty;
    }
  }
  return best;
}

function AboutAwards({ ctx }: { ctx: StoryCtx }) {
  const c = ctx.content;
  const land = isLandscape(ctx);
  const main = mainAwards(c);
  const special = specialAwards(c);
  const { total } = awardCounts(c);
  const seasonCount = (c.seasons ?? []).length || 4;

  // special list: portrait 2 columns / landscape 3–4 columns, tiers by row count; overflow → "+N more"
  const cols = land ? landCols(special.length) : 2;
  const MAX_SPECIAL = land ? cols * 6 : 24;
  const specialShown = special.slice(0, special.length > MAX_SPECIAL ? MAX_SPECIAL - 1 : MAX_SPECIAL);
  const specialMore = special.length - specialShown.length;
  const cells = specialShown.length + (specialMore > 0 ? 1 : 0);
  const rows = Math.max(1, Math.ceil(cells / cols));
  const sp = land
    ? rows <= 4
      ? { name: 28, sub: 18, gap: 18 }
      : rows <= 5
        ? { name: 26, sub: 17, gap: 12 }
        : { name: 24, sub: 16, gap: 7 }
    : rows <= 6
      ? { name: 30, sub: 21, gap: 22 }
      : rows <= 9
        ? { name: 27, sub: 20, gap: 10 }
        : { name: 23, sub: 20, gap: 4 };
  // special names: one line up to ~22 chars, then smaller, then two lines
  const spName = (s: string) => (s.length <= 22 ? sp.name : s.length <= 27 ? Math.round(sp.name * 0.88) : Math.round(sp.name * 0.8));
  const spTrack = (s: string) => (s.length <= 24 ? '.2em' : s.length <= 32 ? '.12em' : '.06em');
  // the brand tile fills the last empty cell of the grid
  const filler = specialMore === 0 && cells % cols !== 0;

  const kicker = `${total} ${plural(total, 'Category', 'Categories')} · One Golden Night`;

  return (
    <StoryShell
      ctx={ctx}
      section="about"
      background="spotlight"
      beams
      className={`${land ? 'ab-aw-land' : ''} ${!land && special.length > 0 && rows < 7 ? 'ab-compact' : ''}`}
    >
      <AbHead kicker={kicker} title="The Awards" titleSize={land ? 84 : 112} />

      <div className="ab-aw">
        <GroupHead label={`${main.length} Main ${plural(main.length, 'Award', 'Awards')}`} kind="main" places={placesFormat(c, main, 'podium')} seasons={seasonCount} delay={320} land={land} style={land ? undefined : { marginTop: 6 }} />

        {main.length > 0 ? (
          <MainShelf main={main} land={land} delay={380} />
        ) : (
          <div className="ph-box ab-aw-hero-ph">Main awards to be announced</div>
        )}

        <GroupHead label={`${special.length} Special ${plural(special.length, 'Award', 'Awards')}`} kind="special" places={placesFormat(c, special, 'winner')} seasons={seasonCount} delay={560} land={land} style={{ marginTop: land ? 24 : 34 }} />

        {special.length === 0 ? (
          <div className="ph-box ab-aw-sp-ph">Special awards to be announced</div>
        ) : (
          <ol
            className="ab-aw-sp anim-in"
            style={
              {
                ...d(600),
                gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                gridTemplateRows: `repeat(${rows}, ${!land && rows >= 7 ? '1fr' : 'auto'})`,
                ['--sp-name' as string]: `${sp.name}px`,
                ['--sp-sub' as string]: `${sp.sub}px`,
                ['--sp-gap' as string]: `${sp.gap}px`,
              } as CSSProperties
            }
          >
            {specialShown.map((a, i) => (
              <li className="ab-aw-item" key={a.id}>
                <span className="ab-aw-inum">{String(main.length + i + 1).padStart(2, '0')}</span>
                <span className="ab-aw-itxt">
                  <span className={`ab-aw-iname ${nameOf(a) ? '' : 'ph'}`} style={{ fontSize: spName(nameOf(a)) }}>
                    {nameOf(a) || 'Award TBA'}
                  </span>
                  {txt(a.subtitle) && (
                    <span className="ab-aw-isub" style={{ letterSpacing: spTrack(txt(a.subtitle)) }}>
                      {txt(a.subtitle)}
                    </span>
                  )}
                </span>
              </li>
            ))}
            {filler && (
              <li className="ab-aw-item ab-aw-item--end" aria-hidden>
                <BrandMark size={land ? 46 : 54} />
                <span className="ab-aw-end-txt">{txt(c.event.title) || "BALLON D'OR 2026"}</span>
              </li>
            )}
            {specialMore > 0 && (
              <li className="ab-aw-item ab-aw-item--more">
                <span className="ab-aw-inum">+{specialMore}</span>
                <span className="ab-aw-itxt">
                  <span className="ab-aw-iname">more special awards</span>
                </span>
              </li>
            )}
          </ol>
        )}
      </div>
    </StoryShell>
  );
}
