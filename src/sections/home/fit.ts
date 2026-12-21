/* ============================================================================
 * Deterministic text-width estimates for the big Playfair Display 900 titles
 * (measured in Chromium at 100px). Used to pick a font size that keeps a
 * nowrap title inside the 900px safe zone without measuring the DOM, so the
 * viewer and the still export always agree.
 * ========================================================================== */

// advance widths in em for Playfair Display 900 capitals
const CAPS: Record<string, number> = {
  A: 0.68, B: 0.69, C: 0.71, D: 0.79, E: 0.64, F: 0.6, G: 0.75, H: 0.82, I: 0.39, J: 0.38, K: 0.74, L: 0.62, M: 0.96,
  N: 0.72, O: 0.82, P: 0.66, Q: 0.82, R: 0.71, S: 0.6, T: 0.69, U: 0.68, V: 0.68, W: 1.0, X: 0.72, Y: 0.63, Z: 0.6,
  "'": 0.21, '’': 0.21, ' ': 0.25, '?': 0.53, '!': 0.36, '.': 0.3, ',': 0.3, '-': 0.36, '&': 0.8,
};

/** Estimated width of `s` in em for Playfair Display 900 (caps-heavy titles). */
export function displayEm(s: string): number {
  let w = 0;
  for (const ch of s) {
    if (ch in CAPS) w += CAPS[ch];
    else if (/[0-9]/.test(ch)) w += 0.62;
    else if (/[a-z]/.test(ch)) w += /[mw]/.test(ch) ? 0.86 : /[ijlft]/.test(ch) ? 0.34 : 0.56;
    else if (/\p{Lu}/u.test(ch)) w += 0.74; // accented capitals
    else w += 0.6;
  }
  return w + 0.14; // + the .06–.08em side padding used for gold-text clipping
}

/** Largest font size (≤ max) at which `s` fits in `width` px on one line. */
export function fitSize(s: string, width: number, max: number, min = 1): number {
  return Math.max(min, Math.min(max, Math.floor(width / displayEm(s))));
}

/** Split `s` into two lines at the word break that best balances their widths. */
export function balance2(s: string): [string, string] {
  const words = s.trim().split(/\s+/);
  if (words.length < 2) return [s.trim(), ''];
  let best: [string, string] = [words[0], words.slice(1).join(' ')];
  let bestW = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ');
    const b = words.slice(i).join(' ');
    const w = Math.max(displayEm(a), displayEm(b));
    if (w < bestW) {
      bestW = w;
      best = [a, b];
    }
  }
  return best;
}
