import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import type { StoryCtx, StoryDef } from '../stories/types';
import { captureStory, extFor, saveBlob, shareOrSave, type ImageFormat } from '../lib/export';

/* ============================================================================
 * <ExporterProvider> renders stories off-screen at 1:1 size with animations
 * disabled (ctx.still = true) and captures them. This guarantees exports are
 * always the exact 1080×1920 final frame, whatever the on-screen scale or
 * animation state.
 * ========================================================================== */

export interface ExportItem {
  story: StoryDef;
  ctx: Omit<StoryCtx, 'still'>;
  /** filename without extension */
  name: string;
}

interface ExportApi {
  busy: boolean;
  progress: { done: number; total: number; label: string } | null;
  downloadOne: (item: ExportItem, format: ImageFormat) => Promise<void>;
  downloadZip: (items: ExportItem[], format: ImageFormat, zipName: string) => Promise<void>;
}

const Ctx = createContext<ExportApi | null>(null);

export function ExporterProvider({ children }: { children: React.ReactNode }) {
  const [job, setJob] = useState<ExportItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<ExportApi['progress']>(null);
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
      return captureStory(el, format);
    },
    [render],
  );

  const downloadOne = useCallback<ExportApi['downloadOne']>(
    async (item, format) => {
      setBusy(true);
      setProgress({ done: 0, total: 1, label: item.story.title });
      try {
        const blob = await capture(item, format);
        await shareOrSave(blob, `${item.name}.${extFor(format)}`);
      } catch (e) {
        console.error(e);
        alert('Sorry, the image could not be created. Please try again.');
      } finally {
        setJob(null);
        setBusy(false);
        setProgress(null);
      }
    },
    [capture],
  );

  const downloadZip = useCallback<ExportApi['downloadZip']>(
    async (items, format, zipName) => {
      setBusy(true);
      try {
        const zip = new JSZip();
        for (let i = 0; i < items.length; i++) {
          setProgress({ done: i, total: items.length, label: items[i].story.title });
          const blob = await capture(items[i], format);
          zip.file(`${items[i].name}.${extFor(format)}`, blob);
        }
        setProgress({ done: items.length, total: items.length, label: 'Compressing…' });
        const out = await zip.generateAsync({ type: 'blob' });
        saveBlob(out, `${zipName}.zip`);
      } catch (e) {
        console.error(e);
        alert('Sorry, the ZIP could not be created. Please try again.');
      } finally {
        setJob(null);
        setBusy(false);
        setProgress(null);
      }
    },
    [capture],
  );

  return (
    <Ctx.Provider value={{ busy, progress, downloadOne, downloadZip }}>
      {children}
      <div
        aria-hidden
        style={{ position: 'fixed', left: -12000, top: 0, width: 1080, height: 1920, overflow: 'hidden', pointerEvents: 'none' }}
      >
        <div ref={stageRef}>{job ? <React.Fragment key={job.story.id}>{job.story.render({ ...job.ctx, still: true })}</React.Fragment> : null}</div>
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
    </Ctx.Provider>
  );
}

export function useExporter() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useExporter outside ExporterProvider');
  return v;
}
