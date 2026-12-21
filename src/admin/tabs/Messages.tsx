import { useState } from 'react';
import { useStore } from '../../store/store';
import { useEdit } from '../edit';
import { Card, Chip, Field, MiniPreview, PageHead, PlayerPills, TextArea, TextInput, hasText } from '../ui';

export function MessagesTab() {
  const { draft } = useStore();
  const edit = useEdit();
  const [pid, setPid] = useState(draft.players[0]?.id ?? '');
  const p = draft.players.find((x) => x.id === pid) ?? draft.players[0];
  if (!p) return null;
  const m = draft.messages[p.id] ?? { headline: '', body: '', signature: '' };
  const written = draft.players.filter((x) => hasText(draft.messages[x.id]?.body)).length;

  return (
    <div className="adm-page">
      <PageHead kicker="07 · Messages to fans" title="A Message from the Players" actions={<Chip tone={written ? 'gold' : 'muted'}>{written} / {draft.players.length} written</Chip>}>
        One personal letter per player, in their own words. Until a message is written, the page shows an elegant “message coming soon” placeholder.
      </PageHead>
      <PlayerPills players={draft.players} value={p.id} onChange={setPid} badge={(x) => <span className={`adm-pill__dot ${hasText(draft.messages[x.id]?.body) ? 'is-full' : ''}`} />} />
      <div className="adm-split">
        <Card title={`Letter from ${p.name || 'this player'}`}>
          <div className="adm-form">
            <Field label="Headline" wide hint="Optional. A pull-quote style title for the letter.">
              <TextInput value={m.headline} onChange={(v) => edit.message(p.id, { headline: v })} placeholder="e.g. To everyone who believed in me" maxLength={80} />
            </Field>
            <Field label="Message" wide hint="Line breaks start new paragraphs. Recommended ≤ 900 characters so the letter keeps a generous, readable size.">
              <TextArea value={m.body} onChange={(v) => edit.message(p.id, { body: v })} rows={12} recommended={900} placeholder="Dear fans…" />
            </Field>
            <Field label="Signature" hint="Optional. Shown in handwriting at the end.">
              <TextInput value={m.signature} onChange={(v) => edit.message(p.id, { signature: v })} placeholder={p.name ? `e.g. ${String(p.name).split(" ")[0]}` : "e.g. a first name"} maxLength={40} />
            </Field>
          </div>
        </Card>
        <aside className="adm-aside">
          <MiniPreview storyId={`message-${p.id}`} label="Message page" />
        </aside>
      </div>
    </div>
  );
}
