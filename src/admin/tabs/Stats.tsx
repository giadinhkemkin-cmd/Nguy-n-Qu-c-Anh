import { confirmDialog } from '../../components/Dialogs';
import { useState } from 'react';
import { useStore } from '../../store/store';
import type { Content, Player, SeasonId, StatDef, StatKind } from '../../types';
import { cleanStatInput } from '../../lib/content';
import { countStatValues, countStatsEntered, deleteStat, setStatKind, useEdit } from '../edit';
import { MAX_COLS } from '../../sections/stats/compute';
import { SECTIONS } from '../../stories/types';
import { Avatar, Card, Chip, Field, MiniPreview, PageHead, RowTools, Select, TextInput, move, useToast } from '../ui';

/* ============================================================================
 * 04 · Statistics. Career values for all four seasons together: one grid of
 * players × statistics. A value is a number or words ("No goal", "Too many"),
 * except 'number' stats (digits only) and 'inout' stats (In / Out).
 * ========================================================================== */

export const KIND_OPTIONS: { value: StatKind; label: string }[] = [
  { value: 'text', label: 'Number or text' },
  { value: 'number', label: 'Number only' },
  { value: 'inout', label: 'In / Out' },
];
/** Short forms for the narrow "Accepts" column of the definitions list. */
const KIND_SHORT: { value: StatKind; label: string }[] = [
  { value: 'text', label: 'Text' },
  { value: 'number', label: 'Number' },
  { value: 'inout', label: 'In / Out' },
];
const KIND_HINT: Record<StatKind, string> = {
  text: 'e.g. 12, “No goal”, “Too many”',
  number: 'digits only',
  inout: 'In or Out',
};

export function StatsTab() {
  const { draft } = useStore();
  const total = draft.players.length * draft.statDefs.length;
  const entered = countStatsEntered(draft);
  const title = SECTIONS.find((x) => x.id === 'stats')?.title ?? 'Statistics';

  return (
    <div className="adm-page">
      <PageHead kicker="04 · Statistics" title={title} actions={<Chip tone={entered ? 'gold' : 'muted'}>{entered} / {total} values entered</Chip>}>
        Career values for all four seasons together, one per player and statistic. Type a number or words (<i>No goal</i>, <i>Too many</i>…): they
        are shown exactly as written. <b>Situation</b> is <b>In</b> or <b>Out</b>; <b>Total Injury Days</b> takes a number. Leave a cell empty when it is
        unknown: the page shows “—”. Nothing is ever estimated for you.
      </PageHead>

      <div className="adm-split">
        <Card title="Career statistics · all players" sub="The same values appear on the league table and on each player's card (03 · Nominees).">
          <StatGrid content={draft} />
        </Card>
        <aside className="adm-aside">
          <MiniPreview storyId="stats-overview" label="Four Seasons of Futbol" />
        </aside>
      </div>

      <StatDefsEditor />
      <SeasonEditor />
    </div>
  );
}

/* ------------------------------------------------------------------ inputs */

/** One career value input, shaped by the stat's kind. Exported for the Players tab. */
export function StatInput({ content, player, def, label }: { content: Content; player: Player; def: StatDef; label?: string }) {
  const edit = useEdit();
  const value = content.stats[player.id]?.[def.id] ?? '';
  const aria = label ?? `${player.name} · ${def.label}`;
  if (def.kind === 'inout')
    return (
      <Select<'' | 'In' | 'Out'>
        value={value === 'In' || value === 'Out' ? value : ''}
        ariaLabel={aria}
        onChange={(v) => edit.stat(player.id, def.id, v)}
        options={[
          { value: '', label: '—' },
          { value: 'In', label: 'In' },
          { value: 'Out', label: 'Out' },
        ]}
      />
    );
  const num = def.kind === 'number';
  return (
    <input
      type="text"
      inputMode={num ? 'numeric' : 'text'}
      className={`adm-num ${value.trim() ? '' : 'is-empty'}`}
      style={num ? undefined : { minWidth: 128 }}
      aria-label={aria}
      title={KIND_HINT[def.kind]}
      placeholder="—"
      maxLength={num ? 9 : 60}
      value={value}
      onChange={(e) => edit.stat(player.id, def.id, e.target.value)}
    />
  );
}

function StatGrid({ content }: { content: Content }) {
  const defs = content.statDefs;
  return (
    <div className="adm-tablewrap">
      <table className="adm-table">
        <thead>
          <tr>
            <th className="adm-table__label">Player</th>
            {defs.map((def) => (
              <th key={def.id}>
                {def.label || 'Untitled stat'}
                <small>
                  {KIND_OPTIONS.find((k) => k.value === def.kind)?.label}
                  {def.unit ? ` · ${def.unit}` : ''}
                </small>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {content.players.map((p) => (
            <tr key={p.id}>
              <th className="adm-table__label" scope="row">
                <span className="adm-table__player">
                  <Avatar player={p} size={26} />
                  {p.name || 'Unnamed'}
                </span>
              </th>
              {defs.map((def) => (
                <td key={def.id}>
                  <StatInput content={content} player={p} def={def} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {defs.length > MAX_COLS.portrait && (
        <p className="adm-muted adm-small" style={{ marginTop: 10 }}>
          The league table shows the first {MAX_COLS.portrait} statistics on the 9:16 page and the first {MAX_COLS.landscape} on the 16:9 page. Reorder the
          definitions below to choose which.
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ stat definitions */

function StatDefsEditor() {
  const { draft } = useStore();
  const edit = useEdit();
  const toast = useToast();
  const defs = draft.statDefs;
  const [nw, setNw] = useState({ label: '', short: '', unit: '', kind: 'text' as StatKind });
  const patch = (id: string, p: Partial<StatDef>) => edit.statDefs((ds) => ds.map((d) => (d.id === id ? { ...d, ...p } : d)));

  const add = () => {
    const label = nw.label.trim();
    if (!label) return toast('Give the new stat a name first.', 'err');
    const id = `custom-${Date.now().toString(36)}`;
    edit.statDefs((ds) => [...ds, { id, label, short: nw.short.trim() || label.slice(0, 12), unit: nw.unit.trim(), kind: nw.kind, custom: true }]);
    setNw({ label: '', short: '', unit: '', kind: 'text' });
    toast(`Added “${label}”`);
  };

  const changeKind = async (d: StatDef, kind: StatKind) => {
    if (kind === d.kind) return;
    // values that the new kind would change or drop
    const changed = draft.players.filter((p) => {
      const v = (draft.stats[p.id]?.[d.id] ?? '').trim();
      return v && cleanStatInput(kind, v).trim() !== v;
    }).length;
    if (changed) {
      const what = kind === 'number' ? 'keeps only the digits of' : 'clears';
      const ok = await confirmDialog(`Change “${d.label || 'Untitled'}” to “${KIND_OPTIONS.find((k) => k.value === kind)?.label}”? This ${what} ${changed} value${changed > 1 ? 's' : ''} that do not fit.`, {
        okLabel: 'Change type',
        danger: true,
      });
      if (!ok) return;
    }
    edit.raw((c) => setStatKind(c, d.id, kind));
  };

  const remove = async (d: StatDef) => {
    const n = countStatValues(draft, d.id);
    const msg = `Delete the stat “${d.label || 'Untitled'}”?${n ? ` This also deletes the ${n} value${n > 1 ? 's' : ''} entered for it.` : ''}`;
    if (!(await confirmDialog(msg, { okLabel: 'Delete stat', danger: true }))) return;
    edit.raw((c) => deleteStat(c, d.id));
    toast(`Deleted “${d.label || 'Untitled'}”`);
  };

  return (
    <Card title="Statistic definitions" sub="Rename, reorder or add your own columns, and choose what each one accepts. Built-in stats can be edited but not deleted.">
      <div className="adm-defs">
        <div className="adm-defs__head" aria-hidden>
          <span>Label</span>
          <span>Short label</span>
          <span>Unit</span>
          <span>Accepts</span>
        </div>
        {defs.map((d, i) => (
          <div key={d.id} className="adm-defs__row">
            <div className="adm-defs__fields">
              {/* the small labels only show on phones, where the column header is hidden */}
              <div className="adm-defs__cell adm-defs__cell--label">
                <span className="adm-defs__lbl">Label</span>
                <TextInput value={d.label} aria-label="Label" placeholder="Label" onChange={(v) => patch(d.id, { label: v })} maxLength={32} />
              </div>
              <div className="adm-defs__cell">
                <span className="adm-defs__lbl">Short label</span>
                <TextInput value={d.short} aria-label="Short label" placeholder="Short" onChange={(v) => patch(d.id, { short: v })} maxLength={14} />
              </div>
              <div className="adm-defs__cell">
                <span className="adm-defs__lbl">Unit</span>
                <TextInput value={d.unit} aria-label="Unit" placeholder={d.kind === 'inout' ? '—' : 'Unit'} disabled={d.kind === 'inout'} onChange={(v) => patch(d.id, { unit: v })} maxLength={10} />
              </div>
              <div className="adm-defs__cell">
                <span className="adm-defs__lbl">Accepts</span>
                <Select<StatKind> value={d.kind} onChange={(v) => changeKind(d, v)} options={KIND_SHORT} ariaLabel="Accepts" />
              </div>
            </div>
            <div className="adm-defs__tools">
              {d.custom ? <Chip tone="gold">Custom</Chip> : <Chip>Built-in</Chip>}
              <RowTools index={i} count={defs.length} onMove={(dir) => edit.statDefs((ds) => move(ds, i, dir))} onRemove={d.custom ? () => remove(d) : undefined} removeLabel="Delete stat" reserve />
            </div>
          </div>
        ))}
      </div>
      <p className="adm-muted adm-small" style={{ marginTop: 10 }}>
        <b>Text</b> accepts numbers or words, <b>Number</b> digits only, <b>In / Out</b> one of the two. The unit is shown under numbers on the
        player cards (e.g. 127 · days). The league table orders players by <b>Total Goals</b> when every goals
        value is a number, otherwise it keeps the squad order. The highest number in a column is marked as the column leader (and gets
        a <b>Squad Leader</b> badge on the player card) only when every value entered in that column is a number: a word such as
        "Too many" can't be compared, so a column that mixes words and numbers has no leader.
      </p>
      <div className="adm-defs__add">
        <div className="adm-kicker">Add a custom stat</div>
        <div className="adm-form adm-form--4">
          <Field label="Label" wide>
            <TextInput value={nw.label} onChange={(v) => setNw({ ...nw, label: v })} placeholder="e.g. Red Cards" maxLength={32} />
          </Field>
          <Field label="Short label">
            <TextInput value={nw.short} onChange={(v) => setNw({ ...nw, short: v })} placeholder="Reds" maxLength={14} />
          </Field>
          <Field label="Unit">
            <TextInput value={nw.unit} onChange={(v) => setNw({ ...nw, unit: v })} placeholder="optional" maxLength={10} />
          </Field>
          <Field label="Accepts" wide>
            <Select<StatKind> value={nw.kind} onChange={(v) => setNw({ ...nw, kind: v })} options={KIND_OPTIONS} />
          </Field>
        </div>
        <button type="button" className="btn btn--sm" onClick={add}>
          + Add stat
        </button>
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------ seasons */

function SeasonEditor() {
  const { draft } = useStore();
  const edit = useEdit();
  const setSeason = (id: SeasonId, patch: { label?: string; range?: string }) =>
    edit.raw((d) => ({ ...d, seasons: d.seasons.map((s) => (s.id === id ? { ...s, ...patch } : s)) }));
  return (
    <Card title="Seasons" sub="Four seasons, September 2022 to December 2026. Shown on the league table's timeline and used by the main awards. Rename them or adjust the date ranges.">
      <div className="adm-seasons">
        {draft.seasons.map((s, i) => (
          <div key={s.id} className="adm-seasons__item">
            <span className="adm-seasons__num">S{i + 1}</span>
            <Field label="Label">
              <TextInput value={s.label} onChange={(v) => setSeason(s.id, { label: v })} maxLength={20} />
            </Field>
            <Field label="Date range">
              <TextInput value={s.range} onChange={(v) => setSeason(s.id, { range: v })} maxLength={32} />
            </Field>
          </div>
        ))}
      </div>
    </Card>
  );
}
