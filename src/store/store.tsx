import React, { createContext, useCallback, useContext, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import type { Content } from '../types';
import { defaultContent } from '../data/defaults';
import { toPublished } from '../lib/content';
import { sanitizeContent as normalizeContent } from '../lib/sanitize';
import { idbGet, idbSet } from '../lib/idb';

/* ============================================================================
 * Content store
 *  - draft:     what the admin is editing (autosaved to IndexedDB)
 *  - published: what the public viewer shows.
 *               Source priority: the newest of (a) the copy published from the
 *               admin dashboard on this device, (b) ./content.json shipped
 *               with the site. Falls back to defaults.
 * ========================================================================== */

interface StoreValue {
  ready: boolean;
  draft: Content;
  published: Content;
  /** Immutable update of the draft. Autosaves. */
  updateDraft: (fn: (draft: Content) => Content) => void;
  replaceDraft: (c: Content) => void;
  publish: () => Promise<Content>;
  /** Draft differs from what was last published */
  dirty: boolean;
  saveState: 'idle' | 'saving' | 'saved' | 'error';
}

const StoreCtx = createContext<StoreValue | null>(null);

async function fetchShippedContent(): Promise<Content | null> {
  try {
    const res = await fetch('./content.json', { cache: 'no-store' });
    if (!res.ok) return null;
    return normalizeContent(await res.json());
  } catch {
    return null;
  }
}

const newer = (a: Content | null, b: Content | null) => {
  if (!a) return b;
  if (!b) return a;
  return (a.publishedAt || '') >= (b.publishedAt || '') ? a : b;
};

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [draft, setDraft] = useState<Content>(defaultContent);
  const [published, setPublished] = useState<Content>(() => toPublishedNoStamp(defaultContent()));
  const [saveState, setSaveState] = useState<StoreValue['saveState']>('idle');
  const loaded = useRef(false);

  useEffect(() => {
    (async () => {
      const [storedDraft, storedPub, shipped] = await Promise.all([
        idbGet<Content>('draft'),
        idbGet<Content>('published'),
        fetchShippedContent(),
      ]);
      const pub = newer(storedPub ? normalizeContent(storedPub) : null, shipped);
      if (pub) setPublished(pub);
      // A fresh device starts its draft from the newest published content.
      setDraft(storedDraft ? normalizeContent(storedDraft) : pub ? structuredClone(pub) : defaultContent());
      loaded.current = true;
      setReady(true);
    })();
  }, []);

  // Debounced autosave of the draft
  useEffect(() => {
    if (!loaded.current) return;
    setSaveState('saving');
    const t = window.setTimeout(() => {
      idbSet('draft', draft)
        .then(() => setSaveState('saved'))
        .catch((e) => {
          console.error(e);
          setSaveState('error');
        });
    }, 400);
    return () => window.clearTimeout(t);
  }, [draft]);

  const updateDraft = useCallback((fn: (d: Content) => Content) => {
    setDraft((d) => ({ ...fn(d), updatedAt: new Date().toISOString() }));
  }, []);

  const replaceDraft = useCallback((c: Content) => setDraft(normalizeContent(c)), []);

  const publish = useCallback(async () => {
    const pub = toPublished(draft);
    await idbSet('published', pub);
    setPublished(pub);
    setDraft((d) => ({ ...d, publishedAt: pub.publishedAt }));
    return pub;
  }, [draft]);

  // Cheap comparison of what the public would see (no deep copies; photos reduced to a fingerprint).
  const publishedKey = useMemo(() => publicKey(published), [published]);
  const deferredDraft = useDeferredValue(draft);
  const dirty = useMemo(() => publicKey(deferredDraft) !== publishedKey, [deferredDraft, publishedKey]);

  const value = useMemo<StoreValue>(
    () => ({ ready, draft, published, updateDraft, replaceDraft, publish, dirty, saveState }),
    [ready, draft, published, updateDraft, replaceDraft, publish, dirty, saveState],
  );
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

const EMPTY_PLACEMENT = { playerId: null, note: '' };
/** Stable string of the publicly visible content, without timestamps. */
function publicKey(c: Content): string {
  return JSON.stringify(c, function (key, v) {
    if (key === 'updatedAt' || key === 'publishedAt') return undefined;
    if (key === 'photo' && typeof v === 'string' && v.length > 256) return `${v.length}:${v.slice(-64)}`;
    if (key === 'awards' && Array.isArray(v))
      return v.map((a) => (a.revealed ? a : { ...a, first: EMPTY_PLACEMENT, second: EMPTY_PLACEMENT, third: EMPTY_PLACEMENT }));
    return v;
  });
}

function toPublishedNoStamp(c: Content): Content {
  const p = toPublished(c);
  p.publishedAt = c.publishedAt;
  return p;
}

export function useStore(): StoreValue {
  const v = useContext(StoreCtx);
  if (!v) throw new Error('useStore outside StoreProvider');
  return v;
}
