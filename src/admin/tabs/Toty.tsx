import { useStore } from '../../store/store';
import type { TotySlot } from '../../types';
import { useEdit } from '../edit';
import { Avatar, Card, Chip, Field, MiniPreview, PageHead, PlayerSelect, TextInput } from '../ui';

const SLOTS: { slot: TotySlot; label: string; short: string; x: number; y: number }[] = [
  { slot: 'gk', label: 'Goalkeeper', short: 'GK', x: 50, y: 88 },
  { slot: 'defL', label: 'Defender (left)', short: 'LCB', x: 30, y: 68 },
  { slot: 'defR', label: 'Defender (right)', short: 'RCB', x: 70, y: 68 },
  { slot: 'cm', label: 'Central Midfielder', short: 'CM', x: 50, y: 47 },
  { slot: 'lw', label: 'Left Winger', short: 'LW', x: 18, y: 26 },
  { slot: 'rw', label: 'Right Winger', short: 'RW', x: 82, y: 26 },
  { slot: 'cf', label: 'Center Forward', short: 'CF', x: 50, y: 14 },
];

export function TotyTab() {
  const { draft } = useStore();
  const edit = useEdit();
  const toty = draft.toty;
  const setSlot = (slot: TotySlot, id: string | null) => edit.raw((d) => ({ ...d, toty: { ...d.toty, [slot]: id } }));
  const used = new Map<string, number>();
  Object.values(toty).forEach((id) => id && used.set(id, (used.get(id) ?? 0) + 1));
  const dupes = draft.players.filter((p) => (used.get(p.id) ?? 0) > 1);
  const filled = Object.values(toty).filter(Boolean).length;
  const unused = draft.players.filter((p) => !used.has(p.id));

  return (
    <div className="adm-page">
      <PageHead kicker="05 · Team of the Year" title="The Ultimate Seven" actions={<Chip tone={filled === 7 ? 'gold' : 'muted'}>{filled} / 7 selected</Chip>}>
        Pick one player for each position on the pitch: 1 goalkeeper, 2 defenders, 1 central midfielder, 2 wingers and 1 center forward.
      </PageHead>
      <div className="adm-split">
        <div className="adm-stack">
          <Card title="Page title">
            <Field label="Title" wide>
              <TextInput value={draft.totyTitle} onChange={(v) => edit.raw((d) => ({ ...d, totyTitle: v }))} placeholder="The Ultimate Seven" maxLength={40} />
            </Field>
          </Card>
          <Card title="Line-up" sub="Formation 2-1-3 · from goal to attack.">
            {dupes.length > 0 && (
              <p className="adm-warn" role="alert">
                {dupes.map((p) => p.name).join(', ')} {dupes.length > 1 ? 'are' : 'is'} selected for more than one position. Each player should appear once.
              </p>
            )}
            <div className="adm-toty">
              <div className="adm-toty__pitch" aria-hidden>
                <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                  <rect x="2" y="2" width="96" height="96" rx="2" fill="none" />
                  <line x1="2" y1="50" x2="98" y2="50" />
                  <circle cx="50" cy="50" r="11" fill="none" />
                  <rect x="26" y="82" width="48" height="16" fill="none" />
                  <rect x="26" y="2" width="48" height="16" fill="none" />
                </svg>
                {SLOTS.map((s) => {
                  const p = draft.players.find((x) => x.id === toty[s.slot]);
                  const dupe = p && (used.get(p.id) ?? 0) > 1;
                  return (
                    <span key={s.slot} className={`adm-toty__spot ${p ? 'is-set' : ''} ${dupe ? 'is-dupe' : ''}`} style={{ left: `${s.x}%`, top: `${s.y}%` }}>
                      <Avatar player={p} size={34} />
                      <small>{p ? (p.name.split(' ')[0] || s.short) : s.short}</small>
                    </span>
                  );
                })}
              </div>
              <div className="adm-toty__list">
                {SLOTS.map((s) => {
                  const id = toty[s.slot];
                  const dupe = id && (used.get(id) ?? 0) > 1;
                  return (
                    <div key={s.slot} className={`adm-toty__row ${dupe ? 'is-dupe' : ''}`}>
                      <span className="adm-toty__pos">{s.short}</span>
                      <Field label={s.label}>
                        <PlayerSelect value={id} players={draft.players} onChange={(v) => setSlot(s.slot, v)} ariaLabel={s.label} />
                      </Field>
                    </div>
                  );
                })}
              </div>
            </div>
            {filled > 0 && unused.length > 0 && <p className="adm-muted adm-small" style={{ marginTop: 14 }}>Not in the team yet: {unused.map((p) => p.name).join(', ')}.</p>}
          </Card>
        </div>
        <aside className="adm-aside">
          <MiniPreview storyId="toty" />
        </aside>
      </div>
    </div>
  );
}
