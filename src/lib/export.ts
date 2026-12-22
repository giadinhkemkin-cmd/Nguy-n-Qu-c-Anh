import { toBlob, toJpeg, getFontEmbedCSS } from 'html-to-image';
import { framed, saveFile } from './platform';
import { storySize, type Orientation } from '../stories/types';

/* Image export helpers. A story node is captured 1:1 at its real size:
 * 1080×1920 (portrait) or 1920×1080 (landscape). */

export type ImageFormat = 'png' | 'jpeg';
export { storySize, STORY_SIZES, type Orientation } from '../stories/types';
/** Portrait size (legacy constants). Use storySize(orientation) for both. */
export const STORY_W = 1080;
export const STORY_H = 1920;

/** File-name suffix for an orientation: '' for portrait, '-landscape' for 16:9. */
export const orientationSuffix = (o: Orientation | undefined) => (o === 'landscape' ? '-landscape' : '');

const isSafari = () => /^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent);

/** Font families (computed font-family stacks) used anywhere inside `node`. */
function usedFontFamilies(node: HTMLElement): string {
  const set = new Set<string>();
  const add = (el: Element) => set.add(getComputedStyle(el).fontFamily);
  add(node);
  node.querySelectorAll('*').forEach(add);
  return [...set].sort().join('|');
}

/* html-to-image only embeds the @font-face rules of the families used inside
 * the node it is given, so the embed CSS of one story is NOT valid for another
 * (e.g. only the message letters use the script font). Cache it per set of
 * families: most stories share one set, so it is still computed only a few
 * times per session. */
const fontCSSCache = new Map<string, Promise<string>>();
function fontCSS(node: HTMLElement) {
  const key = usedFontFamilies(node);
  let css = fontCSSCache.get(key);
  if (!css) {
    css = getFontEmbedCSS(node).catch((e) => {
      console.warn('[export] font embed failed', e);
      fontCSSCache.delete(key);
      return '';
    });
    fontCSSCache.set(key, css);
  }
  return css;
}

async function waitForAssets(node: HTMLElement) {
  if (document.fonts?.ready) await document.fonts.ready;
  const imgs = Array.from(node.querySelectorAll('img'));
  await Promise.all(
    imgs.map((img) => (img.complete && img.naturalWidth ? Promise.resolve() : img.decode?.().catch(() => undefined) ?? Promise.resolve())),
  );
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [head, b64] = dataUrl.split(',');
  const mime = /data:([^;]+)/.exec(head)?.[1] ?? 'image/png';
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

/** Capture a mounted, unscaled story node (1080×1920 or 1920×1080). */
export async function captureStory(node: HTMLElement, format: ImageFormat, orientation: Orientation = 'portrait'): Promise<Blob> {
  await waitForAssets(node);
  const { w, h } = storySize(orientation);
  const opts = {
    width: w,
    height: h,
    canvasWidth: w,
    canvasHeight: h,
    pixelRatio: 1,
    backgroundColor: '#07050a',
    fontEmbedCSS: await fontCSS(node),
    style: { transform: 'none', margin: '0' },
  };
  const run = async () => {
    if (format === 'png') {
      const b = await toBlob(node, opts);
      if (!b) throw new Error('Capture failed');
      return b;
    }
    return dataUrlToBlob(await toJpeg(node, { ...opts, quality: 0.95 }));
  };
  // Safari sometimes paints images/fonts only on the second pass.
  if (isSafari()) await run().catch(() => undefined);
  return run();
}

/** Save a file: platform downloads in a sandboxed frame, <a download> elsewhere.
 *  Throws SaveError when this view cannot save files. */
export function saveBlob(blob: Blob, filename: string): Promise<'saved' | 'declined' | 'attempted'> {
  return saveFile(blob, filename);
}

type ShareNav = Navigator & { canShare?: (d: ShareData) => boolean; userActivation?: { isActive: boolean } };

/** A file the phone's share sheet can take (that is how "Save Image" to Photos works), or null. */
export function shareableFile(blob: Blob, filename: string): File | null {
  if (framed()) return null; // sandboxed frames refuse the Web Share sheet
  const nav = navigator as ShareNav;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches;
  const file = new File([blob], filename, { type: blob.type });
  return coarse && typeof nav.share === 'function' && nav.canShare?.({ files: [file] }) ? file : null;
}

/** Open the share sheet. Must run inside a tap (user activation), otherwise the
 *  browser refuses with NotAllowedError. Returns false when it was refused. */
export async function shareFile(file: File): Promise<boolean> {
  try {
    await navigator.share({ files: [file], title: file.name });
    return true;
  } catch (e) {
    const name = (e as Error)?.name;
    if (name === 'AbortError') return true; // the user closed the sheet
    if (name === 'NotAllowedError') return false;
    throw e;
  }
}

/**
 * On phones, the share sheet is the way to "Save Image" to the photo library.
 * Rendering a story can take longer than the tap's user activation lasts; then
 * share() would be refused, so this returns 'needs-tap' and the caller asks for
 * a second tap (which calls shareFile with fresh activation).
 */
export async function shareOrSave(blob: Blob, filename: string): Promise<'done' | 'needs-tap' | 'attempted'> {
  const file = shareableFile(blob, filename);
  if (file) {
    const act = (navigator as ShareNav).userActivation;
    if (act && !act.isActive) return 'needs-tap';
    try {
      return (await shareFile(file)) ? 'done' : 'needs-tap';
    } catch {
      /* share failed for another reason: fall back to a normal download */
    }
  }
  return (await saveBlob(blob, filename)) === 'attempted' ? 'attempted' : 'done';
}

export const extFor = (f: ImageFormat) => (f === 'png' ? 'png' : 'jpg');
