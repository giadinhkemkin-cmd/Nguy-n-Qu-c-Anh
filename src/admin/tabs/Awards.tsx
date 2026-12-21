import { confirmDialog } from '../../components/Dialogs';
import { useState } from 'react';
import { useStore } from '../../store/store';
import type { Award, Placement } from '../../types';
import { awardHasResults } from '../../lib/content';
import { useEdit } from '../edit';
import { Avatar, Card, Chip, Field, MiniPreview, PageHead, PlayerSelect, TextArea, TextInput, Toggle, useToast } from '../ui';

type Place = 'first' | 'second' | 'third';
const PLACES: { key: Place; label: string; medal: string }[] = [
  { key: 'first', label: 'Winner', medal: '1' },
  { key: 'second', label: 'Runner-up', medal: '2' },
  { key: 'third', label: 'Third place', medal: '3' },
];

const status = (a: Award) => (a.revealed ? 'revealed' : awardHasResults(a) ? 'sealed' : 'none');

function StatusChip({ a }: { a: Award }) {
  const s = status(a);
  if (s === 'revealed') return <Chip tone="gold">{awardHasResults(a) ? 'Revealed' : 'Revealed · no results yet'}</Chip>;
  if (s === 'sealed') return <Chip tone="wine">Sealed</Chip>;
  return <Chip>No results</Chip>;
}

export function AwardsTab() {
  const { draft } = useStore();
  const edit = useEdit();
  const toast = useToast();
  const [open, setOpen] = useState<string | null>(null);
  const revealed = draft.awards.filter((a) => a.revealed).length;
  const sealed = draft.awards.filter((a) => status(a) === 'sealed').length;

  const setAll = async (rev: boolean) => {
    const msg = rev
      ? `Reveal all ${draft.awards.length} awards?\n\nOnce you publish, every entered result becomes public.`
      : `Seal all ${draft.awards.length} awards?\n\nAfter the next publish, no results will be shown publicly.`;
    if (!(await confirmDialog(msg, { okLabel: rev ? 'Reveal all' : 'Seal all' }))) return;
    edit.raw((d) => ({ ...d, awards: d.awards.map((a) => ({ ...a, revealed: rev })) }));
    toast(rev ? 'All awards revealed in the draft' : 'All awards sealed in the draft');
  };

  return (
    <div className="adm-page">
      <PageHead
        kicker="06 · Awards & winners"
        title="The Golden Night"
        actions={
          <div className="adm-row">
            <button type="button" className="btn btn--sm" onClick={() => setAll(true)}>
              Reveal all
            </button>
            <button type="button" className="btn btn--sm" onClick={() => setAll(false)}>
              Seal all
            </button>
            <a className="btn btn--sm" href="#/ceremony/awards-overview">
              Ceremony mode
            </a>
          </div>
        }
      >
        Enter the official results decided by the organisers. This is not a voting page. Results stay <b>sealed</b> until you switch an award to
        <b> Revealed</b>: unrevealed results never appear publicly (they are removed from anything you publish), while ceremony mode on this device shows them
        for the live reveal.
      </PageHead>

      <div className="adm-legend">
        <span>
          <Chip>No results</Chip> nothing entered
        </span>
        <span>
          <Chip tone="wine">Sealed</Chip> results entered, private ({sealed})
        </span>
        <span>
          <Chip tone="gold">Revealed</Chip> public after publishing ({revealed})
        </span>
      </div>

      {(['main', 'special'] as const).map((g) => (
        <section key={g} className="adm-awgroup">
          <h2 className="adm-h2">
            {g === 'main' ? 'Main awards' : 'Special awards'}
            <small>{draft.awards.filter((a) => a.group === g).length}</small>
          </h2>
          <div className="adm-awards">
            {draft.awards
              .filter((a) => a.group === g)
              .map((a) => (
                <AwardCard key={a.id} award={a} open={open === a.id} onToggle={() => setOpen(open === a.id ? null : a.id)} />
              ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function AwardCard({ award: a, open, onToggle }: { award: Award; open: boolean; onToggle: () => void }) {
  const { draft } = useStore();
  const edit = useEdit();
  const set = (patch: Partial<Award>) => edit.award(a.id, patch);
  const setPlace = (k: Place, p: Partial<Placement>) => set({ [k]: { ...a[k], ...p } } as Partial<Award>);
  const ids = PLACES.map((p) => a[p.key].playerId).filter(Boolean) as string[];
  const dupe = new Set(ids).size !== ids.length;
  const num = draft.awards.indexOf(a) + 1;

  return (
    <article className={`adm-award ${open ? 'is-open' : ''} adm-award--${status(a)}`}>
      <button type="button" className="adm-award__head" onClick={onToggle} aria-expanded={open}>
        <span className="adm-award__num">{String(num).padStart(2, '0')}</span>
        <span className="adm-award__title">
          <b>{a.name || 'Untitled award'}</b>
          <small>{a.subtitle}</small>
        </span>
        <span className="adm-award__podium" aria-label="Podium">
          {PLACES.map((pl) => {
            const p = draft.players.find((x) => x.id === a[pl.key].playerId);
            return (
              <span key={pl.key} className={`adm-award__medal adm-award__medal--${pl.key}`} title={`${pl.label}: ${p?.name ?? '—'}`}>
                {p ? <Avatar player={p} size={26} /> : <i>{pl.medal}</i>}
              </span>
            );
          })}
        </span>
        <StatusChip a={a} />
        <span className="adm-award__chev" aria-hidden>
          ▾
        </span>
      </button>
      {open && (
        <div className="adm-award__body">
          <div className="adm-stack">
            <div className="adm-form">
              <Field label="Award name">
                <TextInput value={a.name} onChange={(v) => set({ name: v })} maxLength={40} />
              </Field>
              <Field label="Subtitle">
                <TextInput value={a.subtitle} onChange={(v) => set({ subtitle: v })} maxLength={40} />
              </Field>
              <Field label="Description" wide hint="What the award celebrates (shown on the category and winner pages).">
                <TextArea value={a.description} onChange={(v) => set({ description: v })} rows={3} recommended={200} />
              </Field>
            </div>

            <div className="adm-podium">
              <div className="adm-kicker">Official results</div>
              {PLACES.map((pl) => (
                <div key={pl.key} className={`adm-podium__row adm-podium__row--${pl.key}`}>
                  <span className="adm-podium__medal">{pl.medal}</span>
                  <Field label={pl.label}>
                    <PlayerSelect value={a[pl.key].playerId} players={draft.players} onChange={(v) => setPlace(pl.key, { playerId: v })} ariaLabel={`${a.name} ${pl.label}`} />
                  </Field>
                  <Field label="Short note (optional, ≤ 60)">
                    <TextInput value={a[pl.key].note} onChange={(v) => setPlace(pl.key, { note: v })} placeholder="e.g. 14 goals in Season 3" maxLength={60} aria-label={`${a.name} ${pl.label} note`} />
                  </Field>
                </div>
              ))}
              {dupe && <p className="adm-warn">The same player is entered in more than one place.</p>}
            </div>

            <div className={`adm-reveal ${a.revealed ? 'is-on' : ''}`}>
              <Toggle checked={a.revealed} onChange={(v) => set({ revealed: v })} on="Revealed" off="Sealed" label={`Reveal ${a.name}`} />
              <p>
                {a.revealed
                  ? 'Public after the next Publish: visitors will see this podium.'
                  : 'Sealed: these results never appear publicly and are removed from published data. Ceremony mode on this device still shows them for the live reveal.'}
              </p>
            </div>
          </div>
          <aside className="adm-award__preview">
            <MiniPreview storyId={`award-${a.id}`} fit={220} label="Winner page" />
          </aside>
        </div>
      )}
    </article>
  );
}
