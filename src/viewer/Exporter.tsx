import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import JSZip from 'jszip';
import { storySize, type StoryCtx, type StoryDef } from '../stories/types';
import { captureStory, extFor, saveBlob, shareFile, shareOrSave, shareableFile, type ImageFormat } from '../lib/export';
import { ATTEMPTED_HINT, SaveError, onSaveAvailability, saveAvailability, type SaveAvailability } from '../lib/platform';
import { alertDialog } from '../components/Dialogs';

/** Explain a failed save; a SaveError carries a message meant for the viewer. */
const reportError = (e: unknown, fallback: string) => {
  console.error(e);
  void alertDialog(e instanceof SaveError ? e.message : fallback);
};

/** Whether this view can save files: 'yes', 'no' (hide download buttons) or 'checking'. */
export function useCanSave(): SaveAvailability {
  return useSyncExternalStore(onSaveAvailability, saveAvailability);
}

/* ============================================================================
 * <ExporterProvider> renders stories off-screen at 1:1 size with animations
 * disabled (ctx.still = true) and captures them. This guarantees exports are
 * always the exact 1080×1920 final frame, whatever the on-screen scale or
 * animation state. Each item carries its orientation (ctx.orientation): the
 * capture is 1080×1920 for portrait and 1920×1080 for landscape. Exports are
 * never interactive (ctx.interactive = false): the final state is saved.
 * ========================================================================== */

export interface ExportItem {
  story: StoryDef;
  ctx: Omit<StoryCtx, 'still'>;
  /** filename without extension */
  name: string;
}

type Progress = { done: number; total: number; label: string } | null;

/* The context value only changes when `busy` flips: progress ticks stay inside
 * the provider (toast), so a ZIP export does not re-render every mounted story. */
interface ExportApi {
  busy: boolean;
  downloadOne: (item: ExportItem, format: ImageFormat) => Promise<void>;
  downloadZip: (items: ExportItem[], format: ImageFormat, zipName: string) => Promise<void>;
}

const Ctx = createContext<ExportApi | null>(null);

export function ExporterProvider({ children }: { children: React.ReactNode }) {
  const [job, setJob] = useState<ExportItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<Progress>(null);
  /** Image rendered, but the tap's activation expired before share(): ask for a second tap. */
  const [ready, setReady] = useState<{ blob: Blob; filename: string } | null>(null);
  /** A download was started inside a frame that may block it silently. */
  const [notice, setNotice] = useState<string | null>(null);
  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 7000);
    return () => window.clearTimeout(t);
  }, [notice]);
  const noteResult = useCallback((r: string) => r === 'attempted' && setNotice(ATTEMPTED_HINT), []);
  const stageRef = useRef<HTMLDivElement>(null);
  const pending = useRef<((el: HTMLElement) => void) | null>(null);

  useEffect(() => {
    if (!job || !pending.current) return;
    const el = stageRef.current?.firstElementChild as HTMLElement | null;
    const resolve = pending.current;
    pending.current = null;
    if (el) resolve(el);
  }, [job]);

  const render = useCallback(
    (item: ExportItem) =>
      new Promise<HTMLElement>((resolve) => {
        pending.current = resolve;
        setJob({ ...item });
      }),
    [],
  );

  const capture = useCallback(
    async (item: ExportItem, format: ImageFormat) => {
      const el = await render(item);
      return captureStory(el, format, item.ctx.orientation);
    },
    [render],
  );

  const downloadOne = useCallback<ExportApi['downloadOne']>(
    async (item, format) => {
      setBusy(true);
      setReady(null);
      setNotice(null);
      setProgress({ done: 0, total: 1, label: item.story.title });
      try {
        const blob = await capture(item, format);
        const filename = `${item.name}.${extFor(format)}`;
        // The image exists now; a platform save prompt may stay open for a while.
        // Stay busy (a second save would be refused) but drop the "Creating image" toast.
        setProgress(null);
        const r = await shareOrSave(blob, filename);
        if (r === 'needs-tap') setReady({ blob, filename });
        else noteResult(r);
      } catch (e) {
        reportError(e, 'Sorry, the image could not be created. Please try again.');
      } finally {
        setJob(null);
        setBusy(false);
        setProgress(null);
      }
    },
    [capture, noteResult],
  );

  const downloadZip = useCallback<ExportApi['downloadZip']>(
    async (items, format, zipName) => {
      setBusy(true);
      setReady(null);
      setNotice(null);
      try {
        const zip = new JSZip();
        for (let i = 0; i < items.length; i++) {
          setProgress({ done: i, total: items.length, label: items[i].story.title });
          const blob = await capture(items[i], format);
          // PNG/JPG are already compressed: STORE them (DEFLATE only burns CPU, mostly on phones).
          zip.file(`${items[i].name}.${extFor(format)}`, blob, { compression: 'STORE' });
        }
        setProgress({ done: items.length, total: items.length, label: 'Compressing…' });
        const out = await zip.generateAsync({ type: 'blob', streamFiles: true });
        setProgress(null);
        noteResult(await saveBlob(out, `${zipName}.zip`));
      } catch (e) {
        reportError(e, 'Sorry, the ZIP could not be created. Please try again.');
      } finally {
        setJob(null);
        setBusy(false);
        setProgress(null);
      }
    },
    [capture, noteResult],
  );

  const value = useMemo(() => ({ busy, downloadOne, downloadZip }), [busy, downloadOne, downloadZip]);

  const shareReady = async () => {
    if (!ready) return;
    const file = shareableFile(ready.blob, ready.filename);
    try {
      if (file && (await shareFile(file))) return setReady(null);
    } catch {
      /* fall through to a plain download */
    }
    const r = ready;
    setReady(null);
    await saveBlob(r.blob, r.filename).then(noteResult, (e) => reportError(e, 'The image could not be saved.'));
  };

  return (
    <Ctx.Provider value={value}>
      {children}
      <div
        aria-hidden
        style={{
          position: 'fixed',
          left: -12000,
          top: 0,
          width: storySize(job?.ctx.orientation).w,
          height: storySize(job?.ctx.orientation).h,
          overflow: 'hidden',
          pointerEvents: 'none',
        }}
      >
        <div ref={stageRef}>
          {job ? (
            <React.Fragment key={`${job.story.id}:${job.ctx.orientation}`}>{job.story.render({ ...job.ctx, still: true, interactive: false })}</React.Fragment>
          ) : null}
        </div>
      </div>
      {progress && (
        <div className="export-toast" role="status">
          <div className="export-toast__label">
            Creating image{progress.total > 1 ? 's' : ''}… <b>{progress.label}</b>
          </div>
          {progress.total > 1 && (
            <div className="export-toast__bar">
              <i style={{ width: `${(progress.done / progress.total) * 100}%` }} />
            </div>
          )}
          {progress.total > 1 && (
            <div className="export-toast__count">
              {progress.done} / {progress.total}
            </div>
          )}
        </div>
      )}
      {ready && !progress && (
        <div className="export-toast export-toast--ready" role="dialog" aria-label="Image ready">
          <div className="export-toast__label">
            Your image is ready <b>{ready.filename}</b>
          </div>
          <div className="export-toast__actions">
            <button className="btn btn--gold btn--sm" onClick={shareReady}>Save to Photos / Share</button>
            <button
              className="btn btn--ghost btn--sm"
              onClick={() => {
                const r = ready;
                setReady(null);
                saveBlob(r.blob, r.filename).then(noteResult, (e) => reportError(e, 'The image could not be saved.'));
              }}
            >
              Download file
            </button>
            <button className="export-toast__close" onClick={() => setReady(null)} aria-label="Close">×</button>
          </div>
        </div>
      )}
      {notice && !progress && !ready && (
        <div className="export-toast export-toast--note" role="status">
          <div className="export-toast__label">{notice}</div>
          <button className="export-toast__close" onClick={() => setNotice(null)} aria-label="Close">×</button>
        </div>
      )}
    </Ctx.Provider>
  );
}

export function useExporter() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useExporter outside ExporterProvider');
  return v;
}
