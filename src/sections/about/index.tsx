import type { CSSProperties, ReactNode } from 'react';
import type { Award, Content } from '../../types';
import type { StoryCtx, StoryDef } from '../../stories/types';
import { StoryShell, BrandMark, d } from '../../components/story';
import { HeroTrophy } from '../home/HeroTrophy';
import { balance2, displayEm, fitSize } from '../home/fit';
import { isMainAward } from '../../lib/content';
import './about.css';

/* ============================================================================
 * PAGE 2 — ABOUT. "What Is BALLON D'LOVE?"
 *   about-intro    concept + key facts (players / seasons / awards) + timeline + history
 *   about-awards   the complete list of award categories and how each is decided:
 *                  main awards → a podium every season; special awards → one winner
 *                  across all four seasons combined.
 * All copy comes from content (admin-editable); sizes adapt to text length.
 * ========================================================================== */

export function aboutStories(_content: Content): StoryDef[] {
  return [
    { id: 'about-intro', section: 'about', title: "What Is Ballon d'Love?", render: (ctx) => <AboutIntro ctx={ctx} /> },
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

/** "BALLON D'LOVE 2026" → "BALLON D'LOVE" */
function brandName(content: Content) {
  const t = txt(content.event.title) || "BALLON D'LOVE 2026";
  return t.replace(/[\s·—-]+(?:19|20)\d{2}$/, '').trim() || t;
}

function splitRange(range: string): [string, string] {
  const parts = txt(range).split(/\s*[–—-]\s*/);
  return [parts[0] ?? '', parts.length > 1 ? parts[parts.length - 1] : ''];
}

/** Shared page heading: kicker, title (+ optional italic pre-line). */
function AbHead({ kicker, pre, title, titleSize = 104, delay = 0 }: { kicker: string; pre?: ReactNode; title: ReactNode; titleSize?: number; delay?: number }) {
  return (
    <header className="ab-head">
      <div className="ab-kicker anim-in" style={d(delay)}>
        <i />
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

function SubHead({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <div className="ab-sub" style={style}>
      <span>{children}</span>
    </div>
  );
}

/* =========================================================== about-intro == */

function AboutIntro({ ctx }: { ctx: StoryCtx }) {
  const c = ctx.content;
  const brand = brandName(c);
  const concept = txt(c.about.concept);
  const history = txt(c.about.history);
  const seasons = c.seasons ?? [];
  const first = seasons[0] ? splitRange(seasons[0].range)[0] : '';
  const last = seasons.length ? splitRange(seasons[seasons.length - 1].range)[1] : '';

  // the title is nowrap: size it from its estimated width; long names break onto two balanced lines
  const full = `${brand}?`;
  const one = fitSize(full, 900, 112);
  const [l1, l2] = one < 64 ? balance2(full) : [full, ''];
  const titleSize = l2 ? Math.max(36, Math.min(92, Math.floor(900 / Math.max(displayEm(l1), displayEm(l2))))) : one;
  const title = l2 ? (
    <>
      {l1}
      <br />
      {l2}
    </>
  ) : (
    full
  );
  const conceptSize = tier(concept.length, [[120, 42], [180, 38], [240, 34], [320, 30], [420, 27]], 24);
  const historySize = tier(history.length, [[160, 32], [240, 30], [320, 28], [420, 25], [540, 23]], 21);

  const facts: [number, string][] = [
    [c.players.length, c.players.length === 1 ? 'Player' : 'Players'],
    [seasons.length, seasons.length === 1 ? 'Season' : 'Seasons'],
    [c.awards.length, c.awards.length === 1 ? 'Award' : 'Awards'],
  ];

  return (
    <StoryShell ctx={ctx} section="about" background="editorial" beams decor={<IntroDecor />}>
      <AbHead kicker="The Concept" pre="What is" title={title} titleSize={titleSize} />

      <div className="ab-intro-body">
        <p className={`ab-lead anim-in ${concept ? '' : 'ph'}`} style={{ ...d(380), fontSize: concept ? conceptSize : 34 }}>
          {concept || 'The concept of the ceremony will be written here.'}
        </p>

        <div className="ab-career anim-in" style={d(520)}>
        <div className="ab-facts">
          {facts.map(([n, label], i) => (
            <div className="ab-fact" key={label}>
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
            <div className="ab-tl-line" />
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

        <div className="ab-history anim-in" style={d(780)}>
          <SubHead>Why it was created</SubHead>
          <p className={history ? '' : 'ph'} style={{ fontSize: history ? historySize : 28 }}>
            {history || 'The story of how it all started will be written here.'}
          </p>
        </div>
      </div>
    </StoryShell>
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

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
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
function AwardFormat({ kind, seasons, delay }: { kind: 'main' | 'special'; seasons: number; delay: number }) {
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
          {kind === 'main' ? (
            <>
              Podium <em>·</em> 1st 2nd 3rd
            </>
          ) : (
            'Winner only'
          )}
        </span>
      </span>
    </div>
  );
}

function AboutAwards({ ctx }: { ctx: StoryCtx }) {
  const awards = ctx.content.awards ?? [];
  const main = awards.filter(isMainAward);
  const special = awards.filter((a) => !isMainAward(a));
  const seasonCount = (ctx.content.seasons ?? []).length || 4;
  const [hero, ...rest] = main;
  const restShown = rest.slice(0, 3);
  const restMore = rest.length - restShown.length;

  // special list: two columns, tiers by row count; overflow → "+N more"
  const MAX_SPECIAL = 24;
  const specialShown = special.slice(0, special.length > MAX_SPECIAL ? MAX_SPECIAL - 1 : MAX_SPECIAL);
  const specialMore = special.length - specialShown.length;
  const rows = Math.ceil((specialShown.length + (specialMore > 0 ? 1 : 0)) / 2);
  const sp = rows <= 6 ? { name: 30, sub: 21, gap: 22 } : rows <= 9 ? { name: 27, sub: 20, gap: 10 } : { name: 23, sub: 20, gap: 4 };
  // special names: one line up to ~22 chars, then smaller, then two lines
  const spName = (s: string) => (s.length <= 22 ? sp.name : s.length <= 27 ? Math.round(sp.name * 0.88) : Math.round(sp.name * 0.8));
  const spTrack = (s: string) => (s.length <= 24 ? '.2em' : s.length <= 32 ? '.12em' : '.06em');

  const nameOf = (a: Award) => txt(a.name);
  const sizeFor = (s: string, base: number) => (s.length > 26 ? Math.round(base * 0.8) : s.length > 20 ? Math.round(base * 0.9) : base);

  return (
    <StoryShell ctx={ctx} section="about" background="spotlight" beams className={special.length > 0 && rows < 7 ? 'ab-compact' : undefined}>
      <AbHead kicker={`${awards.length} Categories · One Golden Night`} title="The Awards" titleSize={112} />

      <div className="ab-aw">
        <SubHead style={{ marginTop: 6 }}>Main awards</SubHead>
        <AwardFormat kind="main" seasons={seasonCount} delay={320} />

        {hero ? (
          <div className="ab-aw-hero anim-in" style={d(380)}>
            <div className="ab-aw-hero-trophy">
              <HeroTrophy width={118} rays={false} reflection={false} sparkles={false} />
            </div>
            <div className="ab-aw-hero-txt">
              <span className="ab-aw-num">{ROMAN[0]}</span>
              <div className={`ab-aw-hero-name ${nameOf(hero) ? 'gold-text' : 'ph'}`} style={{ fontSize: sizeFor(nameOf(hero), 54) }}>
                {nameOf(hero) || 'Award TBA'}
              </div>
              {txt(hero.subtitle) && (
                <div className="ab-aw-hero-sub" style={{ letterSpacing: txt(hero.subtitle).length <= 30 ? '.3em' : '.12em' }}>
                  {txt(hero.subtitle)}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="ph-box ab-aw-hero-ph">Main awards to be announced</div>
        )}

        {restShown.length > 0 && (
          <div className="ab-aw-main anim-in" style={{ ...d(480), gridTemplateColumns: `repeat(${restShown.length}, 1fr)` }}>
            {restShown.map((a, i) => (
              <div className="ab-aw-card" key={a.id}>
                <span className="ab-aw-num">{ROMAN[i + 1]}</span>
                <div className={`ab-aw-card-name ${nameOf(a) ? '' : 'ph'}`} style={{ fontSize: sizeFor(nameOf(a), 30) }}>
                  {nameOf(a) || 'Award TBA'}
                </div>
                {txt(a.subtitle) && (
                  <div className="ab-aw-card-sub" style={{ letterSpacing: txt(a.subtitle).length <= 20 ? '.16em' : '.08em' }}>
                    {txt(a.subtitle)}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
        {restMore > 0 && <div className="ab-aw-more">+{restMore} more main awards</div>}

        <SubHead style={{ marginTop: 34 }}>Special awards</SubHead>
        <AwardFormat kind="special" seasons={seasonCount} delay={560} />

        {special.length === 0 ? (
          <div className="ph-box ab-aw-sp-ph">Special awards to be announced</div>
        ) : (
          <ol
            className="ab-aw-sp anim-in"
            style={{ ...d(600), gridTemplateRows: `repeat(${rows}, ${rows >= 7 ? '1fr' : 'auto'})`, ['--sp-name' as string]: `${sp.name}px`, ['--sp-sub' as string]: `${sp.sub}px`, ['--sp-gap' as string]: `${sp.gap}px` } as CSSProperties}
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
            {specialMore === 0 && specialShown.length % 2 === 1 && (
              <li className="ab-aw-item ab-aw-item--end" aria-hidden>
                <BrandMark size={54} />
                <span className="ab-aw-end-txt">{txt(ctx.content.event.title) || "BALLON D'LOVE 2026"}</span>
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

