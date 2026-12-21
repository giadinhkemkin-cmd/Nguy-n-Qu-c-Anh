import { toBlob, toJpeg, getFontEmbedCSS } from 'html-to-image';

/* Image export helpers. A story node is captured 1:1 at 1080×1920. */

export type ImageFormat = 'png' | 'jpeg';
export const STORY_W = 1080;
export const STORY_H = 1920;

const isSafari = () => /^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent);

let fontCSSCache: Promise<string> | null = null;
/** Font CSS is identical for every story: compute once, reuse for every capture. */
function fontCSS(node: HTMLElement) {
  return (fontCSSCache ??= getFontEmbedCSS(node).catch((e) => {
    console.warn('[export] font embed failed', e);
    fontCSSCache = null;
    return '';
  }));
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

/** Capture a mounted, unscaled 1080×1920 story node. */
export async function captureStory(node: HTMLElement, format: ImageFormat): Promise<Blob> {
  await waitForAssets(node);
  const opts = {
    width: STORY_W,
    height: STORY_H,
    canvasWidth: STORY_W,
    canvasHeight: STORY_H,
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

export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** On phones, the share sheet is the way to "Save Image" to the photo library. */
export async function shareOrSave(blob: Blob, filename: string) {
  const file = new File([blob], filename, { type: blob.type });
  const coarse = window.matchMedia?.('(pointer: coarse)').matches;
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (coarse && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: filename });
      return;
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') return;
    }
  }
  saveBlob(blob, filename);
}

export const extFor = (f: ImageFormat) => (f === 'png' ? 'png' : 'jpg');
