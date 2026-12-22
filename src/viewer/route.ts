import { useEffect, useState } from 'react';
import { framed } from '../lib/platform';
import type { Orientation } from '../stories/types';

/* Minimal hash router: works on any static host with no server config. */

export type Route =
  | { name: 'view'; storyId?: string }
  | { name: 'present'; storyId?: string }
  | { name: 'preview'; storyId?: string }
  | { name: 'ceremony'; storyId?: string }
  | { name: 'admin'; tab?: string }
  /** Dev/test: one story at 1:1.
   *  #/render/<id>/<public|admin|fixture|fixture-public>/<still|anim>[/<revealStep>][/<portrait|landscape>][/interactive]
   *  The optional parts may come in any order after <still|anim>; old URLs
   *  (no orientation) render portrait. */
  | { name: 'render'; storyId?: string; source: string; still: boolean; step?: number; orientation: Orientation; interactive: boolean };

/** A malformed %-sequence in a shared link must not crash the whole app. */
const safeDecode = (s: string) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(safeDecode);
  const [head, arg, a2, a3, ...rest] = parts;
  switch (head) {
    case 'present':
      return { name: 'present', storyId: arg };
    case 'preview':
      return { name: 'preview', storyId: arg };
    case 'ceremony':
      return { name: 'ceremony', storyId: arg };
    case 'admin':
      return { name: 'admin', tab: arg };
    case 'render': {
      const num = rest.find((p) => /^\d+$/.test(p));
      return {
        name: 'render',
        storyId: arg,
        source: a2 ?? 'public',
        still: a3 !== 'anim',
        step: num !== undefined ? Number(num) : undefined,
        orientation: rest.includes('landscape') ? 'landscape' : 'portrait',
        interactive: rest.includes('interactive'),
      };
    }
    case 'view':
      return { name: 'view', storyId: arg };
    default:
      return { name: 'view' };
  }
}

/* ---------------------------------------------------------------- navigation
 * On a normal host the route lives in location.hash (shareable deep links,
 * back button). Inside a sandboxed frame (claude.ai artifact) deep "#/..."
 * hashes do not reach the address bar and may be rewritten, so the route is
 * kept in memory instead and "#/..." link clicks are intercepted. */


const memoryMode = framed();
let memoryHash = memoryMode ? (location.hash.startsWith('#/') ? location.hash : '#/') : '';
const ROUTE_EVENT = 'app:route';
const norm = (path: string) => (path.startsWith('#') ? path : `#${path}`);

/** The current route hash ("#/view/home"), whatever the mode. */
export const currentHash = () => (memoryMode ? memoryHash : location.hash);

/** Subscribe to route changes (hash or memory). Returns an unsubscribe function. */
export function onRouteChange(fn: () => void) {
  window.addEventListener(ROUTE_EVENT, fn);
  if (!memoryMode) window.addEventListener('hashchange', fn);
  return () => {
    window.removeEventListener(ROUTE_EVENT, fn);
    window.removeEventListener('hashchange', fn);
  };
}

if (memoryMode) {
  // Route "#/..." link clicks through memory navigation. Bubble phase: React's
  // handlers (on the root, below document) run first, so a component can still
  // preventDefault a link, as it can with hash routing. (So do not stopPropagation
  // clicks on such links or their containers: the click would skip this.)
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element | null)?.closest?.('a[href^="#/"]') as HTMLAnchorElement | null;
    if (!a || a.target === '_blank') return;
    e.preventDefault();
    go(a.getAttribute('href')!);
  });
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(currentHash()));
  useEffect(() => onRouteChange(() => setRoute(parseHash(currentHash()))), []);
  return route;
}

export const go = (path: string) => {
  const h = norm(path);
  if (memoryMode) {
    memoryHash = h;
    window.dispatchEvent(new Event(ROUTE_EVENT));
  } else {
    location.hash = h;
  }
};

/** Update the URL without adding a history entry (used while scrolling the mobile feed). */
export const replace = (path: string) => {
  if (memoryMode) memoryHash = norm(path);
  else history.replaceState(null, '', norm(path));
};
