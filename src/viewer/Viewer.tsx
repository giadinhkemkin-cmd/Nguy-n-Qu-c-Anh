import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SECTIONS, type Orientation, type StoryDef } from '../stories/types';
import type { SectionId } from '../types';
import { ScaledStory } from './ScaledStory';
import { useCanSave, useExporter } from './Exporter';
import { useStories, type Audience } from './useStories';
import { currentHash, go, onRouteChange, replace } from './route';
import { BrandMark } from '../components/story';
import { useStore } from '../store/store';
import type { ImageFormat } from '../lib/export';
import { enterFullscreen } from './Presentation';
import { Chevron, DownloadIcon, Gear } from '../components/icons';
import { ORIENT_KEYS, ORIENT_LABEL, OrientationToggle, useOrientationPref } from './orientation';

/* ============================================================================
 * Main viewer.
 *  - Desktop/tablet (≥ 900px): one story centred like a digital magazine, with
 *    prev/next, section tabs, filmstrip and download menu.
 *  - Mobile: a vertical feed of full-width stories with a download button
 *    under each one.
 * Both show every page in the chosen orientation (Portrait 9:16 / Landscape
 * 16:9, remembered in localStorage, portrait by default); downloads and ZIPs
 * use that orientation. On screen, stories are interactive (ctx.interactive).
 * ========================================================================== */

const decodeURIComponentSafe = (v: string) => {
  try {
    return decodeURIComponent(v);
  } catch {
    return v;
  }
};

const useIsMobile = () => {
  const q = '(max-width: 899px)';
  const [m, setM] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setM(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return m;
};

export function Viewer({ audience, storyId }: { audience: Audience; storyId?: string }) {
  const { ready } = useStore();
  const data = useStories(audience);
  const mobile = useIsMobile();
  const base = audience === 'admin' ? '/preview' : '/view';
  const [orientation, setOrientation] = useOrientationPref(ORIENT_KEYS.viewer, 'portrait');

  if (!ready) return <div className="loading"><BrandMark size={64} /><span>Rolling out the red carpet…</span></div>;
  if (!data.stories.length)
    return (
      <div className="loading">
        <BrandMark size={64} />
        <span>No pages are published yet.</span>
      </div>
    );
  const o = { orientation, setOrientation };
  return mobile ? <MobileFeed audience={audience} storyId={storyId} base={base} data={data} {...o} /> : <DesktopViewer audience={audience} storyId={storyId} base={base} data={data} {...o} />;
}

interface OrientProps {
  orientation: Orientation;
  setOrientation: (o: Orientation) => void;
}

type Data = ReturnType<typeof useStories>;

/* ------------------------------------------------------------------ desktop */

function DesktopViewer({ audience, storyId, base, data, orientation, setOrientation }: { audience: Audience; storyId?: string; base: string; data: Data } & OrientProps) {
  const { stories, ctxFor, content } = data;
  const idx = Math.max(0, stories.findIndex((s) => s.id === storyId));
  const story = stories[idx];
  const [dir, setDir] = useState<1 | -1>(1);
  const prevIdx = useRef(idx);
  useEffect(() => {
    setDir(idx >= prevIdx.current ? 1 : -1);
    prevIdx.current = idx;
  }, [idx]);

  const goTo = useCallback((i: number) => {
    const s = stories[(i + stories.length) % stories.length];
    go(`${base}/${s.id}`);
  }, [stories, base]);

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input,textarea,select,[contenteditable]')) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') goTo(idx + 1);
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') goTo(idx - 1);
      else if (e.key.toLowerCase() === 'f') startPresentation();
      else if (e.key.toLowerCase() === 'o' && !e.metaKey && !e.ctrlKey && !e.altKey) setOrientation(orientation === 'landscape' ? 'portrait' : 'landscape');
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  });

  const startPresentation = () => {
    enterFullscreen();
    go(`${audience === 'admin' ? '/ceremony' : '/present'}/${story.id}`);
  };

  const sectionStories = stories.filter((s) => s.section === story.section);
  const hidden = !!content.pages[story.id]?.hidden;

  return (
    <div className={`viewer viewer--${orientation} ${audience === 'admin' ? 'viewer--preview' : ''}`}>
      <TopBar audience={audience} current={story.section} stories={stories} base={base} onPresent={startPresentation} data={data} story={story} orientation={orientation} />
      {audience === 'admin' && (
        <div className="preview-banner">
          <b>Preview</b> Draft content, including hidden pages and unrevealed results. The public site shows only what you publish.
          <a href="#/admin">Back to admin</a>
        </div>
      )}
      <main className="stage">
        <button className="stage__nav stage__nav--prev" onClick={() => goTo(idx - 1)} aria-label="Previous page">
          <Chevron dir="left" />
        </button>
        <div className="stage__frame">
          <div key={`${story.id}:${orientation}`} className={`stage__story stage__story--${dir > 0 ? 'next' : 'prev'}`}>
            <ScaledStory story={story} ctx={ctxFor(story, { orientation, interactive: true })} />
          </div>
          {hidden && <div className="hidden-badge">Hidden page: not visible on the public site</div>}
        </div>
        <button className="stage__nav stage__nav--next" onClick={() => goTo(idx + 1)} aria-label="Next page">
          <Chevron dir="right" />
        </button>
        <aside className="stage__side">
          <div className="stage__count">
            <span>{String(idx + 1).padStart(2, '0')}</span> / {String(stories.length).padStart(2, '0')}
          </div>
          <div className="stage__title">{story.title}</div>
          <div className="stage__orient">
            <span>Page format</span>
            <OrientationToggle value={orientation} onChange={setOrientation} />
          </div>
          <DownloadButtons story={story} data={data} orientation={orientation} />
        </aside>
      </main>
      <Filmstrip stories={sectionStories} current={story.id} base={base} data={data} orientation={orientation} />
    </div>
  );
}

function TopBar({ audience, current, stories, base, onPresent, data, story, orientation }: { audience: Audience; current: SectionId; stories: StoryDef[]; base: string; onPresent: () => void; data: Data; story: StoryDef; orientation: Orientation }) {
  const firstOf = (sec: SectionId) => stories.find((s) => s.section === sec);
  return (
    <header className="topbar">
      <a className="topbar__brand" href={`#${base}/${stories[0].id}`}>
        <BrandMark size={34} />
        <span>
          BALLON D'OR <em>2026</em>
        </span>
      </a>
      <nav className="topbar__nav" aria-label="Sections">
        {SECTIONS.map((s) => {
          const first = firstOf(s.id);
          if (!first) return null;
          return (
            <a key={s.id} href={`#${base}/${first.id}`} className={s.id === current ? 'is-active' : ''}>
              <small>{s.num}</small>
              {s.label}
            </a>
          );
        })}
      </nav>
      <div className="topbar__actions">
        <ZipMenu data={data} story={story} orientation={orientation} />
        <button className="btn btn--gold" onClick={onPresent} title="Full-screen presentation (F)">
          {audience === 'admin' ? 'Ceremony mode' : 'Present'}
        </button>
        {audience === 'public' && (
          <a className="btn btn--icon" href="#/admin" title="Admin dashboard" aria-label="Admin dashboard">
            <Gear />
          </a>
        )}
      </div>
    </header>
  );
}

const NoSaveNote = () => <p className="dl__hint dl__hint--off">Image downloads aren't available in this view. Open the site directly to save images.</p>;

function DownloadButtons({ story, data, orientation }: { story: StoryDef; data: Data; orientation: Orientation }) {
  const ex = useExporter();
  const canSave = useCanSave();
  const dl = (f: ImageFormat) => ex.downloadOne(data.exportItem(story, orientation), f);
  if (canSave === 'no') return <NoSaveNote />;
  return (
    <div className="dl">
      <button className="btn btn--gold btn--block" disabled={ex.busy} onClick={() => dl('png')}>
        <DownloadIcon /> Download as Image
      </button>
      <div className="dl__row">
        <button className="btn btn--ghost" disabled={ex.busy} onClick={() => dl('png')}>PNG</button>
        <button className="btn btn--ghost" disabled={ex.busy} onClick={() => dl('jpeg')}>JPG</button>
      </div>
      <p className="dl__hint">
        {orientation === 'landscape' ? '1920 × 1080 px · 16:9 slideshow ready' : '1080 × 1920 px · Instagram Story ready'}
      </p>
    </div>
  );
}

function ZipMenu({ data, story, orientation }: { data: Data; story: StoryDef; orientation: Orientation }) {
  const canSave = useCanSave();
  if (canSave === 'no') return null;
  return <ZipMenuInner data={data} story={story} orientation={orientation} />;
}

type ZipOrient = Orientation | 'both';

/** Export items for stories in one orientation, or both (portrait then landscape per page). */
const zipItems = (data: Data, items: StoryDef[], o: ZipOrient) =>
  o === 'both' ? items.flatMap((s) => [data.exportItem(s, 'portrait'), data.exportItem(s, 'landscape')]) : items.map((s) => data.exportItem(s, o));
const zipSuffix = (o: ZipOrient) => (o === 'both' ? '-both' : o === 'landscape' ? '-landscape' : '');

function ZipMenuInner({ data, story, orientation }: { data: Data; story: StoryDef; orientation: Orientation }) {
  const ex = useExporter();
  const [open, setOpen] = useState(false);
  const [fmt, setFmt] = useState<ImageFormat>('png');
  const [zo, setZo] = useState<ZipOrient>(orientation);
  useEffect(() => setZo(orientation), [orientation]);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const on = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', on);
    return () => document.removeEventListener('mousedown', on);
  }, [open]);
  const sec = SECTIONS.find((s) => s.id === story.section)!;
  const secStories = data.stories.filter((s) => s.section === story.section);
  const zip = (items: StoryDef[], name: string) => {
    setOpen(false);
    ex.downloadZip(zipItems(data, items, zo), fmt, name + zipSuffix(zo));
  };
  const mult = zo === 'both' ? 2 : 1;
  return (
    <div className="menu" ref={ref}>
      <button className="btn btn--ghost" onClick={() => setOpen((o) => !o)} disabled={ex.busy} aria-expanded={open}>
        <DownloadIcon /> Download ZIP
      </button>
      {open && (
        <div className="menu__pop" role="menu">
          <div className="menu__fmt">
            Format
            <button className={fmt === 'png' ? 'is-on' : ''} onClick={() => setFmt('png')}>PNG</button>
            <button className={fmt === 'jpeg' ? 'is-on' : ''} onClick={() => setFmt('jpeg')}>JPG</button>
          </div>
          <div className="menu__fmt">
            Pages
            {(['portrait', 'landscape', 'both'] as const).map((o) => (
              <button key={o} className={zo === o ? 'is-on' : ''} onClick={() => setZo(o)} title={o === 'both' ? 'Every page in 9:16 and 16:9' : ORIENT_LABEL[o].size}>
                {o === 'both' ? 'Both' : ORIENT_LABEL[o].short}
              </button>
            ))}
          </div>
          <button role="menuitem" onClick={() => zip(secStories, `ballon-dor-2026-${sec.num}-${sec.id}`)}>
            This section <small>{sec.label} · {secStories.length * mult} image{secStories.length * mult > 1 ? 's' : ''}</small>
          </button>
          <button role="menuitem" onClick={() => zip(data.stories, 'ballon-dor-2026-all-pages')}>
            All pages <small>{data.stories.length * mult} images</small>
          </button>
        </div>
      )}
    </div>
  );
}

function Filmstrip({ stories, current, base, data, orientation }: { stories: StoryDef[]; current: string; base: string; data: Data; orientation: Orientation }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector('.is-current')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }, [current]);
  if (stories.length < 2) return <div className="filmstrip filmstrip--empty" />;
  return (
    <div className="filmstrip" ref={ref}>
      {stories.map((s) => (
        <a key={s.id} href={`#${base}/${s.id}`} className={`filmstrip__item ${s.id === current ? 'is-current' : ''}`} title={s.title}>
          <ScaledStory story={s} ctx={data.ctxFor(s, { still: true, orientation, concealWinners: true })} fit={orientation === 'landscape' ? 128 : 54} lazy />
        </a>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ mobile */

/** Image format for the mobile feed. JPG by default: a full ZIP of PNGs is
 *  ~110 MB, far too heavy for a phone; JPG at 95% is ~16 MB and looks the same. */
const FMT_KEY = 'bdl-feed-format';
function useFeedFormat() {
  const [fmt, setFmt] = useState<ImageFormat>(() => {
    try {
      return localStorage.getItem(FMT_KEY) === 'png' ? 'png' : 'jpeg';
    } catch {
      return 'jpeg';
    }
  });
  const set = useCallback((f: ImageFormat) => {
    setFmt(f);
    try {
      localStorage.setItem(FMT_KEY, f);
    } catch {
      /* private mode: keep it for this visit */
    }
  }, []);
  return [fmt, set] as const;
}

function FormatToggle({ fmt, setFmt, className }: { fmt: ImageFormat; setFmt: (f: ImageFormat) => void; className?: string }) {
  return (
    <div className={`fmt-toggle ${className ?? ''}`} role="radiogroup" aria-label="Image format">
      {(['jpeg', 'png'] as const).map((f) => (
        <button key={f} role="radio" aria-checked={fmt === f} className={fmt === f ? 'is-on' : ''} onClick={() => setFmt(f)}>
          {f === 'png' ? 'PNG' : 'JPG'}
        </button>
      ))}
    </div>
  );
}

function MobileFeed({ audience, storyId, base, data, orientation, setOrientation }: { audience: Audience; storyId?: string; base: string; data: Data } & OrientProps) {
  const { stories, ctxFor } = data;
  const tagline = data.content.event.tagline?.trim() ?? '';
  const [menu, setMenu] = useState(false);
  const [active, setActive] = useState<string>(storyId ?? stories[0].id);
  const [width, setWidth] = useState(() => Math.min(window.innerWidth, 560));
  const [fmt, setFmt] = useFeedFormat();
  const ex = useExporter();
  const canSave = useCanSave();
  const feed = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const on = () => setWidth(Math.min(window.innerWidth, 560));
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);

  const scrollToStory = useCallback((id: string | undefined) => {
    if (id) document.getElementById(`feed-${id}`)?.scrollIntoView({ block: 'start' });
  }, []);

  // Jump to the story named in the URL: on load (deep links) and on every
  // navigation. While scrolling, the URL is rewritten with replaceState (no
  // hashchange), so the route's storyId can be stale: listen to hashchange
  // itself, and links also scroll on click (same hash = no hashchange).
  useEffect(() => scrollToStory(storyId), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(
    () =>
      onRouteChange(() => {
        const m = /^#\/(?:view|preview)\/([^/]+)/.exec(currentHash());
        if (m) scrollToStory(decodeURIComponentSafe(m[1]));
      }),
    [scrollToStory],
  );

  // Switching orientation changes every page's height: keep the current page in view.
  const firstOrient = useRef(true);
  useEffect(() => {
    if (firstOrient.current) {
      firstOrient.current = false;
      return;
    }
    scrollToStory(active);
  }, [orientation]); // eslint-disable-line react-hooks/exhaustive-deps

  // Track which story is on screen
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (vis) {
          const id = (vis.target as HTMLElement).dataset.id!;
          setActive(id);
          replace(`${base}/${id}`);
        }
      },
      { threshold: [0.5] },
    );
    feed.current?.querySelectorAll('[data-id]').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [stories, base]);

  const activeStory = stories.find((s) => s.id === active) ?? stories[0];
  const activeSection = SECTIONS.find((s) => s.id === activeStory.section)!;

  return (
    <div className={`feed feed--${orientation} ${audience === 'admin' ? 'viewer--preview' : ''}`}>
      <header className="feed__bar">
        <a className="topbar__brand" href={`#${base}/${stories[0].id}`} onClick={() => scrollToStory(stories[0].id)}>
          <BrandMark size={28} />
          <span>
            BALLON D'OR <em>2026</em>
          </span>
        </a>
        <OrientationToggle value={orientation} onChange={setOrientation} compact className="feed__orient" />
        <button className="feed__menu-btn" onClick={() => setMenu(true)} aria-label="Open sections menu">
          <small>{activeSection.num}</small>
          <span>{activeSection.label}</span>
          <Chevron dir="down" />
        </button>
      </header>
      {audience === 'admin' && (
        <div className="preview-banner">
          <b>Preview</b> Draft content. <a href="#/admin">Back to admin</a>
        </div>
      )}
      <div className="feed__list" ref={feed}>
        {stories.map((s, i) => {
          const showHead = i === 0 || stories[i - 1].section !== s.section;
          const sec = SECTIONS.find((x) => x.id === s.section)!;
          return (
            <React.Fragment key={s.id}>
              {showHead && (
                <div className="feed__section">
                  <small>{sec.num}</small> {sec.label}
                  <span>{sec.title}</span>
                </div>
              )}
              <article className="feed__item" id={`feed-${s.id}`} data-id={s.id}>
                {/* phones: only the story on screen and its neighbours are mounted (memory) */}
                {/* entrance animations are skipped on phones (each animated element costs iPhone memory);
                    award pages keep them for the tap-to-reveal envelope */}
                <ScaledStory story={s} ctx={ctxFor(s, { orientation, interactive: true, still: !s.revealSteps })} fit={width} lazy lazyMargin="500px 0px" zoom />
                <div className="feed__actions">
                  <span className="feed__title">{s.title}</span>
                  {canSave !== 'no' && (
                    <>
                      <FormatToggle fmt={fmt} setFmt={setFmt} />
                      <button className="btn btn--gold btn--sm" disabled={ex.busy} onClick={() => ex.downloadOne(data.exportItem(s, orientation), fmt)}>
                        <DownloadIcon /> Download as Image
                      </button>
                    </>
                  )}
                </div>
              </article>
            </React.Fragment>
          );
        })}
        <footer className="feed__end">
          <BrandMark size={40} />
          {tagline && <p>{tagline}</p>}
          {canSave === 'no' ? (
            <NoSaveNote />
          ) : (
            <>
              <FormatToggle fmt={fmt} setFmt={setFmt} className="fmt-toggle--lg" />
              <OrientationToggle value={orientation} onChange={setOrientation} className="orient-toggle--lg" />
              <button
                className="btn btn--ghost"
                disabled={ex.busy}
                onClick={() => ex.downloadZip(zipItems(data, stories, orientation), fmt, `ballon-dor-2026-all-pages${zipSuffix(orientation)}`)}
              >
                <DownloadIcon /> Download all {stories.length} pages ({ORIENT_LABEL[orientation].short} · {fmt === 'png' ? 'PNG' : 'JPG'} · ZIP)
              </button>
            </>
          )}
          {audience === 'public' && <a href="#/admin" className="feed__admin">Admin</a>}
        </footer>
      </div>
      {menu && (
        <div className="sheet" onClick={(e) => e.target === e.currentTarget && setMenu(false)}>
          <nav className="sheet__panel" aria-label="Sections">
            <div className="sheet__head">
              Sections <button onClick={() => setMenu(false)} aria-label="Close">×</button>
            </div>
            {SECTIONS.map((s) => {
              const first = stories.find((x) => x.section === s.id);
              if (!first) return null;
              return (
                <a
                  key={s.id}
                  href={`#${base}/${first.id}`}
                  className={s.id === activeSection.id ? 'is-active' : ''}
                  onClick={() => {
                    setMenu(false);
                    scrollToStory(first.id);
                  }}
                >
                  <small>{s.num}</small>
                  <b>{s.label}</b>
                  <span>{s.title}</span>
                </a>
              );
            })}
            <div className="sheet__fmt">
              Image format <FormatToggle fmt={fmt} setFmt={setFmt} className="fmt-toggle--lg" />
            </div>
            <div className="sheet__fmt">
              Page format <OrientationToggle value={orientation} onChange={setOrientation} compact className="orient-toggle--lg" />
            </div>
            <button
              className="btn btn--gold btn--block"
              onClick={() => {
                setMenu(false);
                enterFullscreen();
                go(`${audience === 'admin' ? '/ceremony' : '/present'}/${activeStory.id}`);
              }}
            >
              Full-screen presentation
            </button>
          </nav>
        </div>
      )}
    </div>
  );
}

