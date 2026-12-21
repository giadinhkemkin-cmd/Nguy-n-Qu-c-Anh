/* ============================================================================
 * Platform adapter.
 * The site runs on any static host, and also inside a sandboxed frame (for
 * example as a claude.ai artifact). In a frame some browser features are
 * refused: <a download>, alert/confirm, the Web Share sheet, and deep hash
 * links do not reach the address bar. This module hides those differences:
 *   - saveFile():   platform "downloads" capability when present, else <a download>
 *   - framed():     true inside an iframe / artifact runtime
 *   - canSaveFiles: whether this view can save files at all
 * ========================================================================== */

type DownloadsApi = { save: (req: { filename: string; data: Blob | string | ArrayBuffer }) => Promise<{ status: string }> };
type ClaudeRuntime = { use: (name: string) => Promise<unknown> };

const runtime = (): ClaudeRuntime | null => {
  const c = (window as unknown as { claude?: ClaudeRuntime }).claude;
  return c && typeof c.use === 'function' ? c : null;
};

let framedCache: boolean | null = null;
/** Running inside an iframe (artifact viewer, embed) or with the Claude artifact runtime. */
export function framed(): boolean {
  if (framedCache !== null) return framedCache;
  let inFrame = false;
  try {
    inFrame = window.self !== window.top;
  } catch {
    inFrame = true; // cross-origin parent
  }
  framedCache = inFrame || !!runtime();
  return framedCache;
}

/* ---------------------------------------------------------------- downloads */

export type SaveAvailability = 'yes' | 'no' | 'checking';

let downloadsPromise: Promise<DownloadsApi | null> | null = null;
let availability: SaveAvailability = 'checking';
const listeners = new Set<(a: SaveAvailability) => void>();

function setAvailability(a: SaveAvailability) {
  availability = a;
  listeners.forEach((l) => l(a));
}

/** The platform downloads namespace, or null. Resolves within ~8 s (the runtime
 *  itself can take a minute to answer null; a late answer still updates state). */
function downloadsApi(): Promise<DownloadsApi | null> {
  if (downloadsPromise) return downloadsPromise;
  const rt = runtime();
  if (!rt) {
    downloadsPromise = Promise.resolve(null);
    setAvailability(framed() ? 'no' : 'yes');
    return downloadsPromise;
  }
  const real = rt
    .use('downloads')
    .then((d) => (d && typeof (d as DownloadsApi).save === 'function' ? (d as DownloadsApi) : null))
    .catch(() => null);
  real.then((d) => setAvailability(d ? 'yes' : 'no'));
  downloadsPromise = Promise.race([real, new Promise<null>((r) => setTimeout(() => r(null), 8000))]).then((d) => {
    if (!d) {
      // keep listening for a late answer
      downloadsPromise = real;
      if (availability === 'checking') setAvailability('no');
    }
    return d;
  });
  return downloadsPromise;
}

/** Start resolving the downloads capability early (called once at boot). */
export function initPlatform() {
  if (!framed()) {
    setAvailability('yes');
    return;
  }
  void downloadsApi();
}

export const saveAvailability = () => availability;
export function onSaveAvailability(fn: (a: SaveAvailability) => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

export class SaveError extends Error {
  constructor(public code: string, message: string) {
    super(message);
  }
}

/** Plain browser download through a temporary <a download>. */
export function anchorDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/**
 * Save a file for the viewer.
 * Resolves 'saved' or 'declined' (the viewer said no). Throws SaveError when
 * this view cannot save files.
 */
export async function saveFile(blob: Blob, filename: string): Promise<'saved' | 'declined'> {
  if (!framed()) {
    anchorDownload(blob, filename);
    return 'saved';
  }
  const dl = await downloadsApi();
  if (!dl) {
    if (!runtime()) {
      // An ordinary iframe embed: try the plain download anyway.
      anchorDownload(blob, filename);
      return 'saved';
    }
    throw new SaveError('unavailable', 'Saving files is not available in this view. Open the site directly to download images.');
  }
  try {
    await dl.save({ filename, data: blob });
    return 'saved';
  } catch (e) {
    const code = (e as { code?: string })?.code ?? 'unavailable';
    if (code === 'declined') return 'declined';
    if (code === 'rate_limited') throw new SaveError(code, 'A save prompt is already open. Please finish it, then try again.');
    if (code === 'too_large') throw new SaveError(code, 'This file is too large to save here. Try a single section or JPG format.');
    if (code === 'host_unavailable') throw new SaveError(code, 'This app cannot save files. Open the site in a browser or on a computer to download.');
    setAvailability('no');
    throw new SaveError(code, 'Saving files is not available in this view.');
  }
}
