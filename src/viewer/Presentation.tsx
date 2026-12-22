import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../store/store';
import { ScaledStory } from './ScaledStory';
import { useStories, type Audience } from './useStories';
import { useCanSave, useExporter } from './Exporter';
import { go } from './route';
import { Chevron, DownloadIcon } from '../components/icons';
import { buildStories } from '../stories/registry';
import { ORIENT_KEYS, ORIENT_LABEL, OrientIcon, fromInteractive, useOrientationPref } from './orientation';

/* ============================================================================
 * Full-screen presentation.
 *  - /present/:id   public presentation of published pages
 *  - /ceremony/:id  admin ceremony mode: draft content, and award pages reveal
 *                   3rd → 2nd → winner one click at a time.
 * Hidden pages are never shown on the big screen (ceremony included).
 * Controls: → / Space / click right half = next, ← / click left half = back,
 *           Esc = exit, H = hide HUD, D = download the current frame,
 *           O = switch Landscape 16:9 ⇄ Portrait 9:16 (landscape by default,
 *           remembered). Clicks, touches and Enter / Space on interactive
 *           story elements (.story-interactive, [data-interactive]) never
 *           navigate: the story handles them (e.g. click-to-reveal).
 * ========================================================================== */

export function enterFullscreen() {
  const el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void };
  try {
    if (!document.fullscreenElement) (el.requestFullscreen?.() ?? el.webkitRequestFullscreen?.())?.catch?.(() => undefined);
  } catch {
    /* not supported (iPhone): the presentation still fills the viewport */
  }
}

export function exitFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen?.().catch(() => undefined);
}

export function Presentation({ audience, storyId }: { audience: Audience; storyId?: string }) {
  const { ready } = useStore();
  const { stories, ctxFor, content, exportItem } = useStories(audience, { includeHidden: false });
  const ex = useExporter();
  const ceremony = audience === 'admin';
  const idx = useMemo(() => {
    const i = stories.findIndex((s) => s.id === storyId);
    if (i >= 0 || !storyId) return Math.max(0, i);
    // Started on a hidden page (e.g. from the admin preview): begin at the next visible one.
    const all = buildStories(content);
    const at = all.findIndex((s) => s.id === storyId);
    const nextVisible = all.slice(at + 1).find((s) => stories.some((v) => v.id === s.id));
    return Math.max(0, nextVisible ? stories.findIndex((s) => s.id === nextVisible.id) : 0);
  }, [stories, storyId, content]);
  const story = stories[idx];
  const steps = ceremony ? story?.revealSteps ?? 0 : 0;
  // Reveal step is keyed by story id so the first render of a new story can
  // never show the previous story's step (no flash of a winner).
  const [stepState, setStepState] = useState<{ id: string; step: number }>({ id: '', step: 0 });
  const [hud, setHud] = useState(true);
  const [orientation, , toggleOrientation] = useOrientationPref(ORIENT_KEYS.present, 'landscape');
  const enteredBackwards = useRef(false);
  const base = ceremony ? '/ceremony' : '/present';
  const exitTo = ceremony ? '/admin/awards' : `/view/${story?.id ?? ''}`;

  const step = stepState.id === story?.id ? stepState.step : enteredBackwards.current ? steps : 0;
  useEffect(() => {
    if (story && stepState.id !== story.id) {
      setStepState({ id: story.id, step: enteredBackwards.current ? steps : 0 });
      enteredBackwards.current = false;
    }
  }, [story?.id, steps, stepState.id]);

  const next = useCallback(() => {
    if (step < steps) return setStepState({ id: story.id, step: step + 1 });
    if (idx < stories.length - 1) go(`${base}/${stories[idx + 1].id}`);
  }, [step, steps, idx, stories, base, story?.id]);

  const prev = useCallback(() => {
    if (idx > 0) {
      enteredBackwards.current = true;
      go(`${base}/${stories[idx - 1].id}`);
    }
  }, [idx, stories, base]);

  const exit = useCallback(() => {
    exitFullscreen();
    go(exitTo);
  }, [exitTo]);

  /** Save exactly what is on screen (the current reveal step in ceremony mode). */
  const canSave = useCanSave();
  const download = useCallback(() => {
    if (!story || ex.busy || canSave === 'no') return;
    const item = exportItem(story, orientation);
    ex.downloadOne({ ...item, ctx: { ...item.ctx, revealStep: steps ? step : undefined, ceremony } }, 'png');
  }, [story, ex, exportItem, steps, step, ceremony, canSave, orientation]);

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      // Space / Enter on a focused story control activates it instead of advancing.
      if ((e.key === ' ' || e.key === 'Enter') && fromInteractive(e.target)) return;
      if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(e.key)) {
        e.preventDefault();
        next();
      } else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key)) {
        e.preventDefault();
        prev();
      } else if (e.key === 'Escape') exit();
      else if (e.key.toLowerCase() === 'h') setHud((h) => !h);
      else if (e.key.toLowerCase() === 'd') download();
      else if (e.key.toLowerCase() === 'o') toggleOrientation();
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [next, prev, exit, download, toggleOrientation]);

  // touch swipe
  const touch = useRef<number | null>(null);

  if (!ready || !story) return <div className="loading">Loading…</div>;

  return (
    <div
      className={`present present--${orientation}`}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('button,a') || fromInteractive(e.target)) return;
        e.clientX > window.innerWidth / 3 ? next() : prev();
      }}
      onTouchStart={(e) => (touch.current = fromInteractive(e.target) ? null : e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touch.current === null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        touch.current = null;
        if (Math.abs(dx) > 50) {
          e.preventDefault();
          dx < 0 ? next() : prev();
        }
      }}
    >
      <div className="present__frame">
        <div key={`${story.id}:${orientation}`} className="present__story">
          <ScaledStory story={story} ctx={ctxFor(story, { revealStep: steps ? step : undefined, ceremony, orientation, interactive: true })} />
        </div>
      </div>
      {hud && (
        <div className="present__hud">
          <button onClick={exit} className="present__btn">Exit</button>
          <span className="present__count">
            {idx + 1} / {stories.length} · {story.title}
            {steps > 0 && (
              <em>
                {' '}· reveal {step}/{steps}
              </em>
            )}
          </span>
          <span className="present__keys">← → navigate · Space next · O format · D download · H hide · Esc exit</span>
          <button
            onClick={toggleOrientation}
            className="present__btn"
            title={`Switch to ${ORIENT_LABEL[orientation === 'landscape' ? 'portrait' : 'landscape'].long} (O)`}
            aria-label={`Page format: ${ORIENT_LABEL[orientation].long}. Switch format`}
          >
            <OrientIcon o={orientation} /> {ORIENT_LABEL[orientation].short}
          </button>
          {canSave !== 'no' && (
            <button
              onClick={download}
              className="present__btn"
              disabled={ex.busy}
              title={`Download as Image (PNG, ${ORIENT_LABEL[orientation].size})`}
              aria-label="Download as Image"
            >
              <DownloadIcon /> <span className="present__dl-label">Download as Image</span>
            </button>
          )}
          <button onClick={prev} className="present__btn" aria-label="Previous"><Chevron dir="left" /></button>
          <button onClick={next} className="present__btn" aria-label="Next"><Chevron dir="right" /></button>
        </div>
      )}
    </div>
  );
}
