import { useState } from 'react';
import { useStore } from '../../store/store';
import { useEdit } from '../edit';
import { Card, Field, MiniPreview, PageHead, Segmented, TextArea } from '../ui';
import { SECTIONS } from '../../stories/types';

type PreviewId = 'about-intro' | 'about-awards';

/* Both story texts appear on the About story page (“What Is Ballon d’Or?”). */
const TEXTS: { key: 'concept' | 'history'; label: string; hint: string }[] = [
  { key: 'concept', label: 'Concept', hint: 'What the Ballon d’Or night is, in a few lines.' },
  { key: 'history', label: 'History', hint: 'Why it was created, how it started. Shown under “Why it was created”.' },
];

export function AboutTab() {
  const { draft } = useStore();
  const a = draft.about;
  const edit = useEdit();
  const [preview, setPreview] = useState<PreviewId>('about-intro');

  return (
    <div className="adm-page">
      <PageHead kicker="02 · About" title={SECTIONS.find((x) => x.id === 'about')?.title ?? 'What Is Ballon d’Or?'}>
        The story behind the night: the concept and how it started. The award categories page lists every award from the Awards tab and explains the
        format: the four main awards crown a podium every season, the special awards go to one winner across all four seasons.
      </PageHead>
      <div className="adm-split">
        <div className="adm-stack">
          <Card title="The story">
            <div className="adm-form" onFocus={() => setPreview('about-intro')}>
              {TEXTS.map((t) => (
                <Field key={t.key} label={t.label} hint={t.hint} wide>
                  <TextArea value={a[t.key]} onChange={(v) => edit.about({ [t.key]: v })} rows={3} recommended={320} />
                </Field>
              ))}
            </div>
          </Card>
        </div>
        <aside className="adm-aside">
          <Segmented
            value={preview}
            onChange={setPreview}
            ariaLabel="Preview page"
            options={[
              { value: 'about-intro', label: 'Story' },
              { value: 'about-awards', label: 'Awards' },
            ]}
          />
          <MiniPreview storyId={preview} />
        </aside>
      </div>
    </div>
  );
}
