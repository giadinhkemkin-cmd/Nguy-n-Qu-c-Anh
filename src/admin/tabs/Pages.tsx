import { useStore } from '../../store/store';
import { SECTIONS } from '../../stories/types';
import { useEdit } from '../edit';
import { Card, Chip, PageHead, StoryThumb, Toggle, useDraftStories } from '../ui';

export function PagesTab() {
  const { draft } = useStore();
  const edit = useEdit();
  const stories = useDraftStories();
  const hiddenCount = stories.filter((s) => draft.pages[s.id]?.hidden).length;

  return (
    <div className="adm-page">
      <PageHead
        kicker="Pages"
        title="Show or hide pages"
        actions={
          <Chip tone={hiddenCount ? 'wine' : 'gold'}>
            {stories.length - hiddenCount} visible · {hiddenCount} hidden
          </Chip>
        }
      >
        Every 9:16 story on the site. Hidden pages disappear from the public site, presentations and ZIP downloads after you publish; you can still see
        them here and in Preview.
      </PageHead>

      {SECTIONS.map((sec) => {
        const list = stories.filter((s) => s.section === sec.id);
        if (!list.length) return null;
        const ids = list.map((s) => s.id);
        const hid = list.filter((s) => draft.pages[s.id]?.hidden).length;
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
                const hidden = !!draft.pages[s.id]?.hidden;
                return (
                  <div key={s.id} className={`adm-pagerow ${hidden ? 'is-hidden' : ''}`} data-story={s.id}>
                    <a className="adm-pagerow__thumb" href={`#/preview/${encodeURIComponent(s.id)}`} title="Preview">
                      <StoryThumb story={s} content={draft} fit={72} lazy />
                    </a>
                    <div className="adm-pagerow__text">
                      <b>{s.title || s.id}</b>
                      <small>
                        {sec.num}.{String(i + 1).padStart(2, '0')} · {s.id}
                      </small>
                      <a href={`#/preview/${encodeURIComponent(s.id)}`} className="adm-link">
                        Preview ↗
                      </a>
                    </div>
                    <Toggle checked={!hidden} onChange={(v) => edit.page(s.id, !v)} on="Visible" off="Hidden" label={`${s.title} visible`} />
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
