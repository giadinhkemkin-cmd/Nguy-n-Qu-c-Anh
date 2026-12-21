/* ============================================================================
 * Client-side photo compression for the admin dashboard.
 * Photos are stored inside the content JSON as data URLs, so they are resized
 * to a sensible maximum (1400px on the long edge) and re-encoded as JPEG.
 * ========================================================================== */

export const PHOTO_MAX_EDGE = 1400;
export const PHOTO_QUALITY = 0.86;
/** Refuse absurdly large source files before even trying to decode them */
export const PHOTO_MAX_INPUT_BYTES = 40 * 1024 * 1024;

async function decode(file: Blob): Promise<{ source: CanvasImageSource; width: number; height: number; close: () => void }> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions);
      return { source: bmp, width: bmp.width, height: bmp.height, close: () => bmp.close() };
    } catch {
      /* fall through to <img> decoding (older Safari, SVG, …) */
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    const w = img.naturalWidth || 1000;
    const h = img.naturalHeight || 1000;
    return { source: img, width: w, height: h, close: () => URL.revokeObjectURL(url) };
  } catch (e) {
    URL.revokeObjectURL(url);
    throw e;
  }
}

/** Resize to `maxEdge` on the long edge and encode as a JPEG data URL. */
export async function compressImage(file: Blob, maxEdge = PHOTO_MAX_EDGE, quality = PHOTO_QUALITY): Promise<string> {
  if (file.type && !file.type.startsWith('image/')) throw new Error('That file is not an image.');
  if (file.size > PHOTO_MAX_INPUT_BYTES) throw new Error('That image is larger than 40 MB. Please choose a smaller file.');
  let decoded;
  try {
    decoded = await decode(file);
  } catch {
    throw new Error('This image format could not be read by the browser. Try a JPG or PNG.');
  }
  try {
    const scale = Math.min(1, maxEdge / Math.max(decoded.width, decoded.height));
    const w = Math.max(1, Math.round(decoded.width * scale));
    const h = Math.max(1, Math.round(decoded.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const g = canvas.getContext('2d');
    if (!g) throw new Error('Canvas is not available in this browser.');
    // JPEG has no transparency: flatten onto the site's night colour.
    g.fillStyle = '#0f0a13';
    g.fillRect(0, 0, w, h);
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(decoded.source, 0, 0, w, h);
    return canvas.toDataURL('image/jpeg', quality);
  } finally {
    decoded.close();
  }
}

/** Approximate decoded size of a data URL in bytes */
export const dataUrlBytes = (url: string) => {
  const i = url.indexOf(',');
  return i < 0 ? 0 : Math.round(((url.length - i - 1) * 3) / 4);
};

export const formatBytes = (n: number) => (n < 1024 ? `${n} B` : n < 1024 * 1024 ? `${Math.round(n / 1024)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);
