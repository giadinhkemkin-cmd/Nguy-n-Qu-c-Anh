/* ============================================================================
 * Platform adapter.
 * The site runs on any static host, and also inside a sandboxed frame (for
 * example as a claude.ai artifact). In a frame some browser features are
 * refused: <a download>, alert/confirm, the Web Share sheet, and deep hash
 * links do not reach the address bar. This module hides those differences:
 *   - saveFile():   platform "downloads" capability when present, else <a download>
 *   - framed():     true inside an iframe / artifact runtime
 *   - saveAvailability() / onSaveAvailability(): whether this view can save files
 * ========================================================================== */

type DownloadsApi = { save: (req: { filename: string; data: Blob | string | ArrayBuffer }) => Promise<{ status: string }> };
type ClaudeRuntime = { use: (name: string) => Promise<unknown> };

const runtime = (): ClaudeRuntime | null => {
  const c = (window as unknown as { claude?: ClaudeRuntime }).claude;
  return c && typeof c.use === 'function' ? c : null;
};

let inFrameCache: boolean | null = null;
/** Running inside an iframe (artifact viewer, embed) or with the Claude artifact runtime. */
export function framed(): boolean {
  if (inFrameCache === null) {
    try {
      inFrameCache = window.self !== window.top;
    } catch {
      inFrameCache = true; // cross-origin parent
    }
  }
  // The runtime is re-checked each time: it may be injected after this module loads.
  return inFrameCache || !!runtime();
}

/* ---------------------------------------------------------------- downloads
 * Availability:
 *   'yes'      no runtime (plain page or ordinary iframe: <a download> is tried),
 *              or the runtime offers the downloads capability
 *   'checking' the runtime has not answered yet
 *   'no'       the runtime answered null / a permanent 'unavailable' code,
 *              or did not answer within PROBE_MS
 * saveFile() never waits longer than PROBE_MS (counted from the probe start)
 * for the runtime; a late answer still updates availability and the API. */

export type SaveAvailability = 'yes' | 'no' | 'checking';

const PROBE_MS = 8000;

let availability: SaveAvailability = 'checking';
const listeners = new Set<(a: SaveAvailability) => void>();

function setAvailability(a: SaveAvailability) {
  if (a === availability) return;
  availability = a;
  listeners.forEach((l) => l(a));
}

interface Probe {
  rt: ClaudeRuntime;
  /** Set once the runtime answered. */
  settled: boolean;
  api: DownloadsApi | null;
  /** Resolves with the API, or null once the runtime answered null or PROBE_MS passed. */
  bounded: Promise<DownloadsApi | null>;
}
let probe: Probe | null = null;

/** Ask the runtime for its downloads capability (once per runtime object). */
function probeDownloads(rt: ClaudeRuntime): Probe {
  if (probe && probe.rt === rt) return probe;
  const p: Probe = { rt, settled: false, api: null, bounded: Promise.resolve(null) };
  probe = p;
  setAvailability('checking');
  const real = Promise.resolve()
    .then(() => rt.use('downloads'))
    .then((d) => (d && typeof (d as DownloadsApi).save === 'function' ? (d as DownloadsApi) : null))
    .catch(() => null)
    .then((d) => {
      if (probe !== p) return d;
      p.settled = true;
      p.api = d;
      setAvailability(d ? 'yes' : 'no'); // a late answer also lands here
      return d;
    });
  p.bounded = Promise.race([
    real,
    new Promise<null>((r) =>
      setTimeout(() => {
        if (probe === p && !p.settled) setAvailability('no');
        r(null);
      }, PROBE_MS),
    ),
  ]);
  return p;
}

/** Start resolving the downloads capability early (called once at boot). */
export function initPlatform() {
  const rt = runtime();
  if (rt) void probeDownloads(rt);
  else setAvailability('yes');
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

/** Shown when a download was started but this view cannot confirm it (an embed may block it silently). */
export const ATTEMPTED_HINT = 'Download started. If no file was saved, open the site directly and try again.';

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
 * Resolves 'saved', 'declined' (the viewer said no) or 'attempted' (a plain
 * download was started inside a frame, where the browser may block it without
 * telling the page). Throws SaveError when this view cannot save files.
 */
export async function saveFile(blob: Blob, filename: string): Promise<'saved' | 'declined' | 'attempted'> {
  const rt = runtime();
  if (!rt) {
    anchorDownload(blob, filename);
    return framed() ? 'attempted' : 'saved';
  }
  const p = probeDownloads(rt);
  const dl = p.settled ? p.api : ((await p.bounded) ?? p.api);
  if (!dl) {
    throw new SaveError('unavailable', 'Saving files is not available in this view. Open the site directly to download images.');
  }
  try {
    await dl.save({ filename, data: blob });
    return 'saved';
  } catch (e) {
    const code = (e as { code?: unknown })?.code;
    switch (code) {
      case 'declined':
        return 'declined';
      case 'rate_limited':
        throw new SaveError(code, 'A save prompt is already open. Please finish it, then try again.');
      case 'too_large':
        throw new SaveError(code, 'This file is too large to save here. Try a single section or JPG format.');
      case 'host_unavailable':
        setAvailability('no');
        throw new SaveError(code, 'This app cannot save files. Open the site in a browser or on a computer to download.');
      case 'unavailable':
        setAvailability('no');
        throw new SaveError(code, 'Saving files is not available in this view.');
      default:
        // Unknown or transient failure: keep the buttons, let the viewer retry.
        throw new SaveError(typeof code === 'string' ? code : 'failed', 'The file could not be saved. Please try again.');
    }
  }
}
