import { useEffect, useState } from 'react';

/* Minimal hash router: works on any static host with no server config. */

export type Route =
  | { name: 'view'; storyId?: string }
  | { name: 'present'; storyId?: string }
  | { name: 'preview'; storyId?: string }
  | { name: 'ceremony'; storyId?: string }
  | { name: 'admin'; tab?: string }
  /** Dev/test: one story at 1:1. #/render/<id>/<public|admin|fixture>/<still|anim>[/<revealStep>] */
  | { name: 'render'; storyId?: string; source: string; still: boolean; step?: number };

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
  const [head, arg, a2, a3, a4] = parts;
  switch (head) {
    case 'present':
      return { name: 'present', storyId: arg };
    case 'preview':
      return { name: 'preview', storyId: arg };
    case 'ceremony':
      return { name: 'ceremony', storyId: arg };
    case 'admin':
      return { name: 'admin', tab: arg };
    case 'render':
      return { name: 'render', storyId: arg, source: a2 ?? 'public', still: a3 !== 'anim', step: a4 !== undefined ? Number(a4) : undefined };
    case 'view':
      return { name: 'view', storyId: arg };
    default:
      return { name: 'view' };
  }
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(location.hash));
  useEffect(() => {
    const on = () => setRoute(parseHash(location.hash));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

export const go = (path: string) => {
  location.hash = path.startsWith('#') ? path : `#${path}`;
};

/** Update the URL without adding a history entry (used while scrolling the mobile feed). */
export const replace = (path: string) => {
  history.replaceState(null, '', path.startsWith('#') ? path : `#${path}`);
};
