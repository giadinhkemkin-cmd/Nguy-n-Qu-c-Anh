import type { CSSProperties, ReactNode } from 'react';
import type { Award, Content, GlossaryEntry } from '../../types';
import type { StoryCtx, StoryDef } from '../../stories/types';
import { StoryShell, BrandMark, d } from '../../components/story';
import { HeroTrophy } from '../home/HeroTrophy';
import { balance2, displayEm, fitSize } from '../home/fit';
import './about.css';

/* ============================================================================
 * PAGE 2 — ABOUT. "What Is BALLON D'LOVE?"
 *   about-intro    concept + key facts (players / seasons / awards) + timeline + history
 *   about-mission  meaning + mission + the six things the night celebrates
 *   about-glossary football term → romantic meaning (0–14 entries)
 *   about-awards   the complete list of award categories (main hero tier + special list)
 * All copy comes from content (admin-editable); sizes adapt to text length.
 * ========================================================================== */

export function aboutStories(_content: Content): StoryDef[] {
  return [
    { id: 'about-intro', section: 'about', title: "What Is Ballon d'Love?", render: (ctx) => <AboutIntro ctx={ctx} /> },
    { id: 'about-mission', section: 'about', title: 'Meaning & Mission', render: (ctx) => <AboutMission ctx={ctx} /> },
    ...glossaryPages(_content).map((_, i, all): StoryDef => ({
      id: i === 0 ? 'about-glossary' : `about-glossary-${i + 1}`,
      section: 'about',
      title: all.length > 1 ? `The Language of the Game (${i + 1}/${all.length})` : 'The Language of the Game',
      render: (ctx) => <AboutGlossary ctx={ctx} page={i} />,
    })),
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

/** Shared page heading: kicker, title (+ optional italic pre-line), optional dek. */
function AbHead({ kicker, pre, title, titleSize = 104, dek, delay = 0 }: { kicker: string; pre?: ReactNode; title: ReactNode; titleSize?: number; dek?: ReactNode; delay?: number }) {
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
      {dek && (
        <div className="ab-dek anim-in" style={d(delay + 260)}>
          {dek}
        </div>
      )}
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

/* ========================================================= about-mission == */

const VALUES: { label: string; icon: ReactNode }[] = [
  {
    label: 'Relationships',
    icon: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />,
  },
  {
    label: 'Heartbreaks',
    icon: (
      <>
        <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
        <path d="M12 7.4l-1.6 3.6 2.6 1.6-1.6 3.4" />
      </>
    ),
  },
  {
    label: 'Transfers',
    icon: <path d="M4 8h13l-3.5-3.5M20 16H7l3.5 3.5" />,
  },
  {
    label: 'Loyalty',
    icon: (
      <>
        <path d="M12 3l7 3v5c0 4.6-3 8.2-7 10-4-1.8-7-5.4-7-10V6z" />
        <path d="M9 11.5l2.2 2.2L15.5 9.5" />
      </>
    ),
  },
  {
    label: 'Unexpected Stories',
    icon: (
      <>
        <path d="M12 3.5l2.4 5 5.4.7-4 3.7 1 5.4-4.8-2.6-4.8 2.6 1-5.4-4-3.7 5.4-.7z" />
      </>
    ),
  },
  {
    label: 'Personal Growth',
    icon: <path d="M4 18l5.5-5.5 3.5 3.5L20 9m0 0h-5m5 0v5" />,
  },
];

function AboutMission({ ctx }: { ctx: StoryCtx }) {
  const c = ctx.content;
  const meaning = txt(c.about.meaning);
  const mission = txt(c.about.mission);
  const meaningSize = tier(meaning.length, [[110, 46], [170, 41], [230, 37], [300, 33], [400, 29]], 25);
  const missionSize = tier(mission.length, [[120, 34], [190, 31], [260, 29], [360, 26], [480, 23]], 21);

  return (
    <StoryShell ctx={ctx} section="about" background="velvet" beams>
      <AbHead kicker="Why It Matters" pre="The meaning &" title="The Mission" titleSize={112} />

      <div className="ab-mission-body">
        <figure className="ab-quote anim-in" style={d(380)}>
          <SubHead>The meaning</SubHead>
          <blockquote className={meaning ? '' : 'ph'} style={{ fontSize: meaning ? meaningSize : 34 }}>
            {meaning ? (
              <>
                <span className="ab-q gold-text">“</span>
                {meaning}
                <span className="ab-q gold-text">”</span>
              </>
            ) : (
              'What the golden ball stands for will be written here.'
            )}
          </blockquote>
        </figure>

        <div className="ab-emblem anim-zoom" style={d(520)}>
          <i className="ab-emblem-rule" />
          <HeroTrophy width={150} rays={false} reflection={false} sparkles={false} />
          <i className="ab-emblem-rule ab-emblem-rule--r" />
        </div>

        <div className="ab-mission anim-in" style={d(640)}>
          <SubHead>The mission</SubHead>
          <p className={mission ? '' : 'ph'} style={{ fontSize: mission ? missionSize : 30 }}>
            {mission || 'The mission of the ceremony will be written here.'}
          </p>
        </div>

        <div className="ab-values anim-in" style={d(780)}>
          <div className="ab-values-cap">Tonight we celebrate</div>
          <div className="ab-values-grid">
            {VALUES.map((v) => (
              <div className="ab-value" key={v.label}>
                <svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  {v.icon}
                </svg>
                <span>{v.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </StoryShell>
  );
}

/* ======================================================== about-glossary == */

/** Up to 14 entries per story; longer glossaries continue on balanced extra pages (max 3). */
const GL_PER_PAGE = 14;
const GL_MAX_PAGES = 3;
function glossaryEntries(content: Content): GlossaryEntry[] {
  return (content.about.glossary ?? []).filter((g) => g && (txt(g.term) || txt(g.meaning)));
}
function glossaryPages(content: Content): { start: number; entries: GlossaryEntry[]; more: number }[] {
  const all = glossaryEntries(content);
  const pages = Math.max(1, Math.min(GL_MAX_PAGES, Math.ceil(all.length / GL_PER_PAGE)));
  const shown = Math.min(all.length, pages * GL_PER_PAGE);
  const out: { start: number; entries: GlossaryEntry[]; more: number }[] = [];
  let start = 0;
  for (let p = 0; p < pages; p++) {
    const n = Math.ceil((shown - start) / (pages - p));
    out.push({ start, entries: all.slice(start, start + n), more: 0 });
    start += n;
  }
  // more than 3 full pages: the last row of the last page becomes "+N more terms"
  const extra = all.length - shown;
  if (extra > 0) {
    const last = out[out.length - 1];
    last.entries = last.entries.slice(0, -1);
    last.more = extra + 1;
  }
  return out;
}

function AboutGlossary({ ctx, page = 0 }: { ctx: StoryCtx; page?: number }) {
  const pages = glossaryPages(ctx.content);
  const pg = pages[page] ?? { start: 0, entries: [], more: 0 };
  const entries = pg.entries;
  const more = pg.more;
  const n = entries.length + (more > 0 ? 1 : 0);
  const cont = page > 0;

  // size tiers by entry count, then fit the longest term into its column
  const base =
    n <= 4 ? { term: 40, mean: 33, clamp: 3 } : n <= 6 ? { term: 36, mean: 30, clamp: 3 } : n <= 8 ? { term: 32, mean: 28, clamp: 2 } : n <= 11 ? { term: 28, mean: 26, clamp: 2 } : { term: 24, mean: 23, clamp: 2 };
  const longestWord = Math.max(4, ...entries.flatMap((e) => txt(e.term).split(/\s+/).map((w) => w.length)));
  const termSize = Math.max(18, Math.min(base.term, Math.floor(296 / (longestWord * 0.86))));

  return (
    <StoryShell ctx={ctx} section="about" background="editorial" beams className={n <= 6 ? 'ab-compact' : undefined}>
      <AbHead
        kicker="The Glossary"
        pre={cont ? 'The language of the game' : 'The language of'}
        title={cont ? 'Continued' : 'The Game'}
        titleSize={cont ? 104 : 112}
        dek={cont ? `Part ${page + 1} of ${pages.length} · every term has a second meaning.` : 'Every football term has a second meaning tonight.'}
      />

      {entries.length === 0 ? (
        <div className="ab-gl-empty anim-in" style={d(380)}>
          <div className="ab-gl-cols">
            <span>On the pitch</span>
            <span>Off the pitch</span>
          </div>
          {[0, 1, 2, 3, 4].map((i) => (
            <div className="ab-gl-ghost" key={i}>
              <i />
              <b />
              <em />
            </div>
          ))}
          <div className="ph-box ab-gl-ph">The glossary will be published soon</div>
        </div>
      ) : (
        <div className={`ab-gl anim-in ${n <= 6 ? 'is-few' : ''}`} style={{ ...d(380), ['--gl-term' as string]: `${termSize}px`, ['--gl-mean' as string]: `${base.mean}px`, ['--gl-clamp' as string]: base.clamp } as CSSProperties}>
          <div className="ab-gl-cols">
            <span>On the pitch</span>
            <span>Off the pitch</span>
          </div>
          <ol className="ab-gl-list">
            {entries.map((g, i) => (
              <li className="ab-gl-row" key={i}>
                <span className="ab-gl-num">{String(pg.start + i + 1).padStart(2, '0')}</span>
                <span className={`ab-gl-term ${txt(g.term) ? '' : 'ph'}`}>{txt(g.term) || 'Term TBA'}</span>
                <span className="ab-gl-arrow" aria-hidden>
                  <svg viewBox="0 0 40 16" width="40" height="16">
                    <path d="M0 8h31" stroke="currentColor" strokeWidth="1.6" />
                    <path d="M28 2.5c2.2-2.6 6.5-1.5 6.5 1.8 0 2.6-3.2 4.9-6.5 7.2-3.3-2.3-6.5-4.6-6.5-7.2 0-3.3 4.3-4.4 6.5-1.8z" transform="translate(4 1.5) scale(.82)" fill="currentColor" />
                  </svg>
                </span>
                <span className={`ab-gl-mean ${txt(g.meaning) ? '' : 'ph'}`}>{txt(g.meaning) || 'Meaning to be written'}</span>
              </li>
            ))}
            {more > 0 && (
              <li className="ab-gl-row ab-gl-more">
                <span className="ab-gl-num">+{more}</span>
                <span className="ab-gl-mean">more terms</span>
              </li>
            )}
          </ol>
        </div>
      )}
    </StoryShell>
  );
}

/* ========================================================== about-awards == */

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

function AboutAwards({ ctx }: { ctx: StoryCtx }) {
  const awards = ctx.content.awards ?? [];
  const main = awards.filter((a) => a.group === 'main');
  const special = awards.filter((a) => a.group !== 'main');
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

        <SubHead style={{ marginTop: 40 }}>Special awards</SubHead>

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

