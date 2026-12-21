import React, { createContext, useCallback, useContext, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import type { Content } from '../types';
import { defaultContent } from '../data/defaults';
import { EMPTY_LETTER, isAwardPublic, isMessagePublic, sealAward, toPublished } from '../lib/content';
import { sanitizeContent as normalizeContent } from '../lib/sanitize';
import { idbGet, idbSet, isQuotaError } from '../lib/idb';

/* ============================================================================
 * Content store
 *  - draft:     what the admin is editing (autosaved to IndexedDB)
 *  - published: what the public viewer shows.
 *               Source priority: the newest of (a) the copy published from the
 *               admin dashboard on this device, (b) ./content.json shipped
 *               with the site. Falls back to defaults.
 *
 *  A device that has never edited starts its draft from the newest published
 *  content and does NOT store it: only a real edit (updateDraft / replaceDraft /
 *  publish) is autosaved, so a newer shipped content.json is never shadowed by
 *  a stale copy that was merely seeded on a public visit.
 * ========================================================================== */

interface StoreValue {
  ready: boolean;
  draft: Content;
  published: Content;
  /** Immutable update of the draft. Autosaves. */
  updateDraft: (fn: (draft: Content) => Content) => void;
  replaceDraft: (c: Content) => void;
  publish: () => Promise<Content>;
  /** Replace the published copy with an exact content object (per-page publishing). */
  publishContent: (c: Content) => Promise<Content>;
  /** Draft differs from what was last published */
  dirty: boolean;
  saveState: 'idle' | 'saving' | 'saved' | 'error';
  /** Human-readable reason when saveState is 'error' */
  saveError: string | null;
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

const EPOCH = new Date(0).toISOString();

/** A stored draft nobody ever edited: seeded from published content (or the
 *  defaults) and saved by older versions of this site on a public visit. */
const isUntouchedSeed = (d: Content) => (d.updatedAt || EPOCH) <= EPOCH || (!!d.publishedAt && d.updatedAt <= d.publishedAt);

const saveErrorText = (e: unknown) =>
  isQuotaError(e)
    ? 'This browser is out of storage space. Use smaller photos, or Export a backup (Data tab) and remove unused photos.'
    : 'Could not save in this browser.';

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [draft, setDraft] = useState<Content>(defaultContent);
  const [published, setPublished] = useState<Content>(() => toPublishedNoStamp(defaultContent()));
  const [saveState, setSaveState] = useState<StoreValue['saveState']>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);
  /** The draft has been edited in this session: from now on it is autosaved. */
  const touched = useRef(false);
  const latest = useRef<Content | null>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    (async () => {
      const [storedDraft, storedPub, shipped] = await Promise.all([
        idbGet<Content>('draft'),
        idbGet<Content>('published'),
        fetchShippedContent(),
      ]);
      const pub = newer(storedPub ? normalizeContent(storedPub) : null, shipped);
      if (pub) setPublished(pub);
      let d = storedDraft ? normalizeContent(storedDraft) : null;
      // An untouched seed on a device that never published here is replaced by
      // newer published content (e.g. a newly deployed content.json).
      if (d && !storedPub && pub && isUntouchedSeed(d) && (pub.publishedAt || '') > (d.publishedAt || '')) d = null;
      // A fresh device starts its draft from the newest published content.
      setDraft(d ?? (pub ? structuredClone(pub) : defaultContent()));
      setReady(true);
    })();
  }, []);

  const save = useCallback((c: Content) => {
    latest.current = null;
    return idbSet('draft', c)
      .then(() => {
        setSaveError(null);
        setSaveState('saved');
      })
      .catch((e) => {
        console.error('[store] draft not saved', e);
        setSaveError(saveErrorText(e));
        setSaveState('error');
      });
  }, []);

  // Debounced autosave of the draft (only once it has really been edited)
  useEffect(() => {
    if (!touched.current) return;
    setSaveState('saving');
    latest.current = draft;
    timer.current = window.setTimeout(() => save(draft), 400);
    return () => window.clearTimeout(timer.current);
  }, [draft, save]);

  // Write a pending edit right away when the tab is closed, reloaded or hidden
  // (phone switching apps): the debounce would otherwise drop the last edit.
  useEffect(() => {
    const flush = () => {
      if (!latest.current) return;
      window.clearTimeout(timer.current);
      void save(latest.current);
    };
    const onVis = () => document.visibilityState === 'hidden' && flush();
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [save]);

  const updateDraft = useCallback((fn: (d: Content) => Content) => {
    touched.current = true;
    setDraft((d) => ({ ...fn(d), updatedAt: new Date().toISOString() }));
  }, []);

  /** Import / reset / repair: counts as an edit on this device. */
  const replaceDraft = useCallback((c: Content) => {
    touched.current = true;
    setDraft({ ...normalizeContent(c), updatedAt: new Date().toISOString() });
  }, []);

  const publish = useCallback(async () => {
    const pub = toPublished(draft);
    await idbSet('published', pub);
    setPublished(pub);
    touched.current = true;
    setDraft((d) => ({ ...d, publishedAt: pub.publishedAt }));
    return pub;
  }, [draft]);

  const publishContent = useCallback(async (c: Content) => {
    const pub: Content = { ...c, publishedAt: new Date().toISOString() };
    await idbSet('published', pub);
    setPublished(pub);
    touched.current = true;
    setDraft((d) => ({ ...d, publishedAt: pub.publishedAt }));
    return pub;
  }, []);

  // Cheap comparison of what the public would see (no deep copies; photos reduced to a fingerprint).
  const publishedKey = useMemo(() => publicKey(published), [published]);
  const deferredDraft = useDeferredValue(draft);
  const dirty = useMemo(() => publicKey(deferredDraft) !== publishedKey, [deferredDraft, publishedKey]);

  const value = useMemo<StoreValue>(
    () => ({ ready, draft, published, updateDraft, replaceDraft, publish, publishContent, dirty, saveState, saveError }),
    [ready, draft, published, updateDraft, replaceDraft, publish, publishContent, dirty, saveState, saveError],
  );
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

/** Stable string of the publicly visible content, without timestamps (mirrors toPublished). */
function publicKey(c: Content): string {
  return JSON.stringify(c, function (key, v) {
    if (key === 'updatedAt' || key === 'publishedAt') return undefined;
    if (key === 'photo' && typeof v === 'string' && v.length > 256) return `${v.length}:${v.slice(-64)}`;
    if (key === 'awards' && Array.isArray(v)) return v.map((a) => (isAwardPublic(c, a) ? a : sealAward(a)));
    if (key === 'messages' && v && typeof v === 'object')
      return Object.fromEntries(Object.entries(v).map(([id, m]) => [id, isMessagePublic(c, id) ? m : EMPTY_LETTER]));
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
