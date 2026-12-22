import { useCallback, useState } from 'react';
import type { Orientation } from '../stories/types';

/* ============================================================================
 * Orientation preference (portrait 9:16 / landscape 16:9) for the on-screen
 * viewers, remembered in localStorage, plus the switch UI and the helper that
 * keeps clicks on interactive story elements away from viewer navigation.
 * ========================================================================== */

/** localStorage keys: the viewer (desktop stage + mobile feed) and the
 *  presentation / ceremony mode remember their orientation separately. */
export const ORIENT_KEYS = { viewer: 'bdo-orientation', present: 'bdo-orientation-present' } as const;

const read = (key: string, fallback: Orientation): Orientation => {
  try {
    const v = localStorage.getItem(key);
    return v === 'landscape' || v === 'portrait' ? v : fallback;
  } catch {
    return fallback;
  }
};

export function useOrientationPref(key: string, fallback: Orientation) {
  const [o, setO] = useState<Orientation>(() => read(key, fallback));
  const set = useCallback(
    (next: Orientation) => {
      setO(next);
      try {
        localStorage.setItem(key, next);
      } catch {
        /* private mode: keep it for this visit */
      }
    },
    [key],
  );
  const toggle = useCallback(() => set(o === 'landscape' ? 'portrait' : 'landscape'), [o, set]);
  return [o, set, toggle] as const;
}

export const ORIENT_LABEL: Record<Orientation, { short: string; long: string; size: string }> = {
  portrait: { short: '9:16', long: 'Portrait 9:16', size: '1080 × 1920' },
  landscape: { short: '16:9', long: 'Landscape 16:9', size: '1920 × 1080' },
};

/** A tiny page outline in the given orientation. */
export function OrientIcon({ o, size = 16 }: { o: Orientation; size?: number }) {
  return o === 'portrait' ? (
    <svg viewBox="0 0 16 16" width={size} height={size} aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="4.5" y="1.5" width="7" height="13" rx="1.4" />
    </svg>
  ) : (
    <svg viewBox="0 0 16 16" width={size} height={size} aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="1.5" y="4.5" width="13" height="7" rx="1.4" />
    </svg>
  );
}

/** Segmented "Portrait 9:16 / Landscape 16:9" switch. compact = icon + ratio only. */
export function OrientationToggle({ value, onChange, compact, className }: { value: Orientation; onChange: (o: Orientation) => void; compact?: boolean; className?: string }) {
  return (
    <div className={`orient-toggle ${compact ? 'orient-toggle--compact' : ''} ${className ?? ''}`} role="radiogroup" aria-label="Page orientation">
      {(['portrait', 'landscape'] as const).map((o) => (
        <button
          key={o}
          type="button"
          role="radio"
          aria-checked={value === o}
          className={value === o ? 'is-on' : ''}
          onClick={() => onChange(o)}
          title={`${ORIENT_LABEL[o].long} · ${ORIENT_LABEL[o].size} px`}
        >
          <OrientIcon o={o} />
          <span>{compact ? ORIENT_LABEL[o].short : ORIENT_LABEL[o].long}</span>
        </button>
      ))}
    </div>
  );
}

/** Selector for clickable elements inside a story (see StoryCtx.interactive). */
export const INTERACTIVE_SELECTOR = '.story-interactive,[data-interactive]';

/** true when an event started on an interactive story element: viewer
 *  navigation (click to advance, swipe, Space / Enter) must ignore it. */
export const fromInteractive = (target: EventTarget | null) => !!(target as Element | null)?.closest?.(INTERACTIVE_SELECTOR);
