import { confirmDialog } from '../../components/Dialogs';
import { useState } from 'react';
import { useStore } from '../../store/store';
import type { GlossaryEntry } from '../../types';
import { useEdit } from '../edit';
import { Card, Field, MiniPreview, PageHead, RowTools, Segmented, TextArea, TextInput, move } from '../ui';

type PreviewId = 'about-intro' | 'about-mission' | 'about-glossary' | 'about-awards';

/* Each text field appears on one About page; focusing it switches the preview there. */
const TEXTS: { key: 'concept' | 'history' | 'mission' | 'meaning'; label: string; hint: string; page: PreviewId }[] = [
  { key: 'concept', label: 'Concept', hint: 'What BALLON D’LOVE is, in a few lines.', page: 'about-intro' },
  { key: 'history', label: 'History', hint: 'Why it was created, how it started.', page: 'about-intro' },
  { key: 'mission', label: 'Mission', hint: 'What the ceremony celebrates. Shown on the “Meaning & Mission” page.', page: 'about-mission' },
  { key: 'meaning', label: 'Meaning', hint: 'What the golden ball / golden heart stands for. Shown on the “Meaning & Mission” page.', page: 'about-mission' },
];

export function AboutTab() {
  const { draft } = useStore();
  const a = draft.about;
  const edit = useEdit();
  const [preview, setPreview] = useState<PreviewId>('about-intro');
  const setGlossary = (g: GlossaryEntry[]) => edit.about({ glossary: g });
  const g = a.glossary;
  /** Remove a term from the CURRENT glossary (it may have changed while a confirm dialog was open). */
  const removeTerm = (entry: GlossaryEntry, i: number) =>
    edit.raw((d) => {
      const cur = d.about.glossary;
      const at = cur.includes(entry) ? cur.indexOf(entry) : i;
      return { ...d, about: { ...d.about, glossary: cur.filter((_, j) => j !== at) } };
    });

  return (
    <div className="adm-page">
      <PageHead kicker="02 · About" title="What Is BALLON D’LOVE?">
        The story behind the night: concept, history, mission and meaning, plus the glossary that translates football into romance. The award
        categories on the About pages come from the Awards tab.
      </PageHead>
      <div className="adm-split">
        <div className="adm-stack">
          <Card title="The story">
            <div
              className="adm-form"
              onFocus={(ev) => {
                const i = Array.from(ev.currentTarget.children).findIndex((ch) => ch.contains(ev.target as Node));
                if (TEXTS[i]) setPreview(TEXTS[i].page);
              }}
            >
              {TEXTS.map((t) => (
                <Field key={t.key} label={t.label} hint={t.hint} wide>
                  <TextArea value={a[t.key]} onChange={(v) => edit.about({ [t.key]: v })} rows={3} recommended={320} />
                </Field>
              ))}
            </div>
          </Card>

          <Card
            title="Glossary"
            sub="The language of the game: each football term and what it means off the pitch."
            actions={
              <button type="button" className="btn btn--sm" onClick={() => setGlossary([...g, { term: '', meaning: '' }])}>
                + Add term
              </button>
            }
          >
            <div className="adm-gloss" onFocus={() => setPreview('about-glossary')}>
              {g.length === 0 && <div className="adm-empty">No terms yet. Add the first one.</div>}
              {g.map((e, i) => (
                <div key={i} className="adm-gloss__row">
                  <span className="adm-list__num">{String(i + 1).padStart(2, '0')}</span>
                  <TextInput
                    className="adm-gloss__term"
                    value={e.term}
                    placeholder="Term, e.g. Offside"
                    aria-label={`Term ${i + 1}`}
                    onChange={(v) => setGlossary(g.map((x, j) => (j === i ? { ...x, term: v } : x)))}
                  />
                  <TextInput
                    className="adm-gloss__meaning"
                    value={e.meaning}
                    placeholder="What it means in love"
                    aria-label={`Meaning ${i + 1}`}
                    onChange={(v) => setGlossary(g.map((x, j) => (j === i ? { ...x, meaning: v } : x)))}
                  />
                  <RowTools
                    index={i}
                    count={g.length}
                    onMove={(dir) => setGlossary(move(g, i, dir))}
                    onRemove={async () => {
                      if (!e.term && !e.meaning) return removeTerm(e, i);
                      if (await confirmDialog(`Remove “${e.term || 'this term'}” from the glossary?`, { okLabel: 'Remove', danger: true })) removeTerm(e, i);
                    }}
                  />
                </div>
              ))}
            </div>
            {g.length > 12 && <p className="adm-warn">The glossary page is designed for about 10–12 terms; more may be shortened on the page.</p>}
          </Card>
        </div>
        <aside className="adm-aside">
          <Segmented
            value={preview}
            onChange={setPreview}
            ariaLabel="Preview page"
            options={[
              { value: 'about-intro', label: 'Story' },
              { value: 'about-mission', label: 'Mission' },
              { value: 'about-glossary', label: 'Glossary' },
              { value: 'about-awards', label: 'Awards' },
            ]}
          />
          <MiniPreview storyId={preview} />
        </aside>
      </div>
    </div>
  );
}
