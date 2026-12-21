import { useState } from 'react';
import { useStore } from '../../store/store';
import { SECTIONS } from '../../stories/types';
import { useEdit } from '../edit';
import { pageChange, pageHiddenIn, pendingPages, publishPagesOnly } from '../publishPages';
import { Card, Chip, PageHead, StoryThumb, Toggle, useDraftStories, useToast } from '../ui';

export function PagesTab() {
  const { draft, published, publishContent } = useStore();
  const edit = useEdit();
  const toast = useToast();
  const stories = useDraftStories();
  const [busy, setBusy] = useState(false);
  const hiddenCount = stories.filter((s) => pageHiddenIn(draft, s.id)).length;
  const pending = pendingPages(
    draft,
    published,
    stories.map((s) => s.id),
  );

  const apply = async (ids: string[]) => {
    setBusy(true);
    try {
      const msg = await publishPagesOnly(draft, published, ids, publishContent);
      if (msg) toast(msg);
    } catch (e) {
      console.error(e);
      toast('Publishing failed: this browser could not save the data.', 'err');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="adm-page">
      <PageHead
        kicker="Pages"
        title="Publish or hide pages"
        actions={
          <>
            <Chip tone={hiddenCount ? 'wine' : 'gold'}>
              {stories.length - hiddenCount} visible · {hiddenCount} hidden
            </Chip>
            {pending.length > 0 && (
              <button type="button" className="btn btn--gold btn--sm" disabled={busy} onClick={() => apply(pending)} data-testid="apply-all">
                {busy ? 'Publishing…' : `Publish ${pending.length} changed page${pending.length > 1 ? 's' : ''} on this device`}
              </button>
            )}
          </>
        }
      >
        Every 9:16 story on the site. Switch a page to Hidden or Visible, then press <b>Publish</b> on that page to update just that page on the
        public site, presentations and ZIP downloads of this device. A message or award page also publishes its own letter or result (results only
        once revealed): each main award has one page per season with that season&rsquo;s podium, each special award one page with its winner. Other pages share data (bios, stats) with the rest of the site, so for them only visibility changes; everything else stays in
        the draft until you press the main Publish button, which publishes the whole draft.
      </PageHead>

      {SECTIONS.map((sec) => {
        const list = stories.filter((s) => s.section === sec.id);
        if (!list.length) return null;
        const ids = list.map((s) => s.id);
        const hid = list.filter((s) => pageHiddenIn(draft, s.id)).length;
        return (
          <Card
            key={sec.id}
            className="adm-pages"
            title={
              <>
                <span className="adm-pages__num">{sec.num}</span> {sec.label}
              </>
            }
            sub={`${sec.title} · ${list.length} page${list.length > 1 ? 's' : ''}${hid ? ` · ${hid} hidden` : ''}`}
            actions={
              <div className="adm-row">
                <button type="button" className="btn btn--sm" disabled={hid === 0} onClick={() => edit.pages(ids, false)}>
                  Show all
                </button>
                <button type="button" className="btn btn--sm" disabled={hid === list.length} onClick={() => edit.pages(ids, true)}>
                  Hide all
                </button>
              </div>
            }
          >
            <div className="adm-pages__grid">
              {list.map((s, i) => {
                const hidden = pageHiddenIn(draft, s.id);
                const liveHidden = pageHiddenIn(published, s.id);
                const ch = pageChange(draft, published, s.id);
                const changed = ch.visibility || ch.content;
                const note = ch.visibility ? `will be ${hidden ? 'hidden' : 'shown'}` : ch.content ? 'unpublished edits' : '';
                return (
                  <div key={s.id} className={`adm-pagerow ${hidden ? 'is-hidden' : ''} ${changed ? 'is-pending' : ''}`} data-story={s.id}>
                    <a className="adm-pagerow__thumb" href={`#/preview/${encodeURIComponent(s.id)}`} title="Preview">
                      <StoryThumb story={s} content={draft} fit={72} lazy />
                    </a>
                    <div className="adm-pagerow__text">
                      <b>{s.title || s.id}</b>
                      <small>
                        {sec.num}.{String(i + 1).padStart(2, '0')} · {s.id}
                      </small>
                      <span className="adm-pagerow__live" data-testid="live-state">
                        <i className={liveHidden ? 'is-off' : 'is-on'} aria-hidden />
                        {liveHidden ? 'Public: hidden' : 'Public: live'}
                        {note && <em>{note}</em>}
                      </span>
                      <a href={`#/preview/${encodeURIComponent(s.id)}`} className="adm-link">
                        Preview ↗
                      </a>
                    </div>
                    <div className="adm-pagerow__ctl">
                      <Toggle checked={!hidden} onChange={(v) => edit.page(s.id, !v)} on="Visible" off="Hidden" label={`${s.title} visible`} />
                      {changed && (
                        <button
                          type="button"
                          className="btn btn--gold btn--sm"
                          disabled={busy}
                          onClick={() => apply([s.id])}
                          title="Publish only this page on this device"
                          data-testid="apply-one"
                        >
                          Publish
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        );
      })}
    </div>
  );
}
