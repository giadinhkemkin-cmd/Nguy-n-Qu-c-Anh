import { useState } from 'react';
import { useStore } from '../../store/store';
import { useEdit } from '../edit';
import type { ClosingContent } from '../../types';
import { awardCounts } from '../../lib/content';
import { Card, Field, MiniPreview, PageHead, Segmented, TextArea, TextInput } from '../ui';

type PreviewId = 'closing-finale' | 'closing-honours' | 'closing-honours-special';

/* 08 · Full Time: the closing section. The finale copy is edited here; the two
 * Roll of Honour pages are built from the Awards tab (winners appear there once
 * a result is revealed). */
export function ClosingTab() {
  const { draft } = useStore();
  const edit = useEdit();
  const cl = draft.closing;
  const [preview, setPreview] = useState<PreviewId>('closing-finale');
  const set = (patch: Partial<ClosingContent>) => edit.raw((d) => ({ ...d, closing: { ...d.closing, ...patch } }));
  const counts = awardCounts(draft);
  const seasons = draft.seasons.length;
  const awardsWord = (n: number, kind: string) => `${n} ${kind} award${n === 1 ? '' : 's'}`;

  return (
    <div className="adm-page">
      <PageHead kicker="08 · Full Time" title="Until Next Season">
        The closing section of the ceremony. Two Roll of Honour pages list every winner (the {awardsWord(counts.main, 'main')} season by season, then the{' '}
        {awardsWord(counts.special, 'special')}), followed by the final whistle page with your closing words below. Every page comes in portrait 9:16 and
        landscape 16:9 (switch the preview with P / L). They follow the same rules as the award pages: a winner is only named publicly once revealed,
        and a result whose award page is hidden stays sealed everywhere, ceremony mode included.
      </PageHead>
      <div className="adm-split">
        <div className="adm-stack">
          <Card
            title="The final whistle"
            sub={`Shown on the last page with the trophy, the event title, date and location from the Event tab, and the score line “${seasons} seasons · ${draft.players.length} players · ${counts.total} awards” (counted from the awards switched on).`}
          >
            <div className="adm-form" onFocus={() => setPreview('closing-finale')}>
              <Field label="Headline" wide hint="The big gold title. Short is best (one or two words); empty shows “Full Time”.">
                <TextInput value={cl.headline} onChange={(v) => set({ headline: v })} placeholder="Full Time" maxLength={28} />
              </Field>
              <Field label="Closing message" wide hint="A thank-you to the players and guests. Recommended ≤ 330 characters; longer text makes the portrait trophy smaller.">
                <TextArea value={cl.message} onChange={(v) => set({ message: v })} rows={5} recommended={330} />
              </Field>
              <Field label="Sign-off" wide hint="Written in gold handwriting at the end.">
                <TextInput value={cl.signoff} onChange={(v) => set({ signoff: v })} placeholder="See you next season" maxLength={44} />
              </Field>
            </div>
          </Card>
          <Card title="Roll of Honour" sub="Nothing to type here: these pages are filled from the Awards tab.">
            <p className="adm-muted">
              The Roll of Honour shows {counts.main * seasons} main-award results ({counts.main} per season × {seasons} seasons, in crowning order) and the
              Special Honours page {counts.special} special {counts.special === 1 ? 'award' : 'awards'}. Awards switched off in the Awards tab are left out of
              both pages and every count. On the public site a winner’s name appears only once that result is revealed (and its award page is not hidden).
              Until then the slot shows a wax seal. Results with no winner entered read “To be announced”. This preview shows every entered winner.
            </p>
            <p style={{ margin: '12px 0 0' }}>
              <a className="btn btn--sm btn--ghost" href="#/admin/awards">
                Open the Awards tab
              </a>
            </p>
          </Card>
        </div>
        <aside className="adm-aside">
          <Segmented
            value={preview}
            onChange={setPreview}
            ariaLabel="Preview page"
            options={[
              { value: 'closing-honours', label: 'Honours' },
              { value: 'closing-honours-special', label: 'Specials' },
              { value: 'closing-finale', label: 'Finale' },
            ]}
          />
          <MiniPreview storyId={preview} />
        </aside>
      </div>
    </div>
  );
}
