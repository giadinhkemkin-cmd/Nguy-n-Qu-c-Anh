import { confirmDialog } from '../../components/Dialogs';
import { useState } from 'react';
import { useStore } from '../../store/store';
import type { Content, SeasonId, StatAggregate, StatDef } from '../../types';
import { careerValue, countStatsEntered, deleteStat, parseStat, statValue, useEdit } from '../edit';
import { tablePages } from '../../sections/stats/compute';
import { SECTIONS } from '../../stories/types';
import { Card, Chip, Field, MiniPreview, PageHead, PlayerPills, RowTools, Segmented, Select, TextInput, Avatar, move, useToast } from '../ui';

const AGG_OPTIONS: { value: StatAggregate; label: string }[] = [
  { value: 'sum', label: 'Career = sum of seasons' },
  { value: 'max', label: 'Career = best season (max)' },
];

export function StatsTab() {
  const { draft } = useStore();
  const [mode, setMode] = useState<'player' | 'stat'>('player');
  const [pid, setPid] = useState(draft.players[0]?.id ?? '');
  const [statId, setStatId] = useState(draft.statDefs[0]?.id ?? '');
  const total = draft.players.length * draft.seasons.length * draft.statDefs.length;
  const entered = countStatsEntered(draft);
  const curStat = draft.statDefs.find((s) => s.id === statId) ?? draft.statDefs[0];
  // the league-table page that shows the selected stat (stats-overview, stats-ledger, stats-ledger-2, ...)
  const tablePage = Math.max(0, tablePages(draft.statDefs).findIndex((pg) => pg.some((d) => d.id === curStat?.id)));
  const tableId = tablePage === 0 ? 'stats-overview' : `stats-ledger${tablePage > 1 ? `-${tablePage}` : ''}`;

  return (
    <div className="adm-page">
      <PageHead kicker="04 · Player statistics" title={SECTIONS.find((x) => x.id === 'stats')?.title ?? 'Player Statistics'} actions={<Chip tone={entered ? 'gold' : 'muted'}>{entered} / {total} values entered</Chip>}>
        Enter whole numbers only. Leave a cell empty when it is unknown (it shows as a placeholder); <b>0</b> is a real value. Nothing is ever estimated
        for you.
      </PageHead>

      <div className="adm-toolbar">
        <Segmented
          value={mode}
          onChange={setMode}
          ariaLabel="Entry mode"
          options={[
            { value: 'player', label: 'By player' },
            { value: 'stat', label: 'By stat' },
          ]}
        />
      </div>

      {mode === 'player' ? (
        <>
          <PlayerPills
            players={draft.players}
            value={pid}
            onChange={setPid}
            badge={(p) => {
              const n = draft.seasons.reduce((acc, s) => acc + draft.statDefs.filter((d) => statValue(draft, p.id, s.id, d.id) !== null).length, 0);
              return <span className="adm-pill__count">{n}</span>;
            }}
          />
          <div className="adm-split">
            <Card title={`${draft.players.find((p) => p.id === pid)?.name ?? ''} · season by season`}>
              <PlayerTable content={draft} pid={pid} />
            </Card>
            <aside className="adm-aside">
              <MiniPreview storyId={`stats-${pid}`} label="Career page" />
            </aside>
          </div>
        </>
      ) : (
        <>
          <div className="adm-pills" role="tablist" aria-label="Statistics">
            {draft.statDefs.map((s) => (
              <button key={s.id} type="button" role="tab" aria-selected={s.id === curStat?.id} className={`adm-pill adm-pill--text ${s.id === curStat?.id ? 'is-on' : ''}`} onClick={() => setStatId(s.id)}>
                {s.label || 'Untitled stat'}
              </button>
            ))}
          </div>
          <div className="adm-split">
            {curStat && (
              <Card title={`${curStat.label || 'Untitled stat'}${curStat.unit ? ` (${curStat.unit})` : ''} · all players`} sub={curStat.aggregate === 'max' ? 'Career column shows the best season.' : 'Career column shows the total of all seasons.'}>
                <StatTable content={draft} def={curStat} />
              </Card>
            )}
            <aside className="adm-aside">
              <MiniPreview storyId={tableId} label="League table" />
            </aside>
          </div>
        </>
      )}

      <SeasonEditor />
      <StatDefsEditor />
    </div>
  );
}

/* ------------------------------------------------------------------ inputs */

function NumCell({ value, onChange, label }: { value: number | null; onChange: (v: number | null) => void; label: string }) {
  return (
    <input
      type="number"
      inputMode="numeric"
      min={0}
      step={1}
      className={`adm-num ${value === null ? 'is-empty' : ''}`}
      aria-label={label}
      placeholder="—"
      value={value ?? ''}
      onKeyDown={(e) => (e.key === '-' || e.key === 'e' || e.key === '.' || e.key === ',') && e.preventDefault()}
      onWheel={(e) => (e.currentTarget as HTMLInputElement).blur()}
      onChange={(e) => onChange(parseStat(e.target.value))}
    />
  );
}

const fmtCareer = (v: number | null, def: StatDef) => (v === null ? '—' : `${v.toLocaleString()}${def.unit ? ` ${def.unit}` : ''}`);

function PlayerTable({ content, pid }: { content: Content; pid: string }) {
  const edit = useEdit();
  const p = content.players.find((x) => x.id === pid);
  if (!p) return null;
  return (
    <div className="adm-tablewrap">
      <table className="adm-table">
        <thead>
          <tr>
            <th className="adm-table__label">Statistic</th>
            {content.seasons.map((s) => (
              <th key={s.id}>
                {s.label}
                <small>{s.range}</small>
              </th>
            ))}
            <th className="adm-table__career">Career</th>
          </tr>
        </thead>
        <tbody>
          {content.statDefs.map((def) => (
            <tr key={def.id}>
              <th className="adm-table__label" scope="row">
                {def.label || 'Untitled stat'}
                {def.unit && <small>{def.unit}</small>}
              </th>
              {content.seasons.map((s) => (
                <td key={s.id}>
                  <NumCell value={statValue(content, pid, s.id, def.id)} label={`${p.name} ${def.label} ${s.label}`} onChange={(v) => edit.stat(pid, s.id, def.id, v)} />
                </td>
              ))}
              <td className="adm-table__career">
                {fmtCareer(careerValue(content, pid, def), def)}
                {careerValue(content, pid, def) !== null && <small>{def.aggregate === 'max' ? 'best' : 'total'}</small>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function StatTable({ content, def }: { content: Content; def: StatDef }) {
  const edit = useEdit();
  return (
    <div className="adm-tablewrap">
      <table className="adm-table">
        <thead>
          <tr>
            <th className="adm-table__label">Player</th>
            {content.seasons.map((s) => (
              <th key={s.id}>
                {s.label}
                <small>{s.range}</small>
              </th>
            ))}
            <th className="adm-table__career">Career</th>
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
              {content.seasons.map((s) => (
                <td key={s.id}>
                  <NumCell value={statValue(content, p.id, s.id, def.id)} label={`${p.name} ${def.label} ${s.label}`} onChange={(v) => edit.stat(p.id, s.id, def.id, v)} />
                </td>
              ))}
              <td className="adm-table__career">{fmtCareer(careerValue(content, p.id, def), def)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ------------------------------------------------------------------ seasons */

function SeasonEditor() {
  const { draft } = useStore();
  const edit = useEdit();
  const setSeason = (id: SeasonId, patch: { label?: string; range?: string }) =>
    edit.raw((d) => ({ ...d, seasons: d.seasons.map((s) => (s.id === id ? { ...s, ...patch } : s)) }));
  return (
    <Card title="Seasons" sub="Four seasons, September 2022 to December 2026. Rename them or adjust the date ranges.">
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

/* ------------------------------------------------------------------ stat definitions */

function StatDefsEditor() {
  const { draft } = useStore();
  const edit = useEdit();
  const toast = useToast();
  const defs = draft.statDefs;
  const [nw, setNw] = useState({ label: '', short: '', unit: '', aggregate: 'sum' as StatAggregate });
  const patch = (id: string, p: Partial<StatDef>) => edit.statDefs((ds) => ds.map((d) => (d.id === id ? { ...d, ...p } : d)));

  const add = () => {
    const label = nw.label.trim();
    if (!label) return toast('Give the new stat a name first.', 'err');
    const id = `custom-${Date.now().toString(36)}`;
    edit.statDefs((ds) => [...ds, { id, label, short: nw.short.trim() || label.slice(0, 12), unit: nw.unit.trim(), aggregate: nw.aggregate, custom: true }]);
    setNw({ label: '', short: '', unit: '', aggregate: 'sum' });
    toast(`Added “${label}”`);
  };

  const remove = async (d: StatDef) => {
    let n = 0;
    for (const p of draft.players) for (const s of draft.seasons) if (statValue(draft, p.id, s.id, d.id) !== null) n++;
    const msg = `Delete the stat “${d.label || 'Untitled'}”?${n ? ` This also deletes the ${n} value${n > 1 ? 's' : ''} entered for it.` : ''}`;
    if (!(await confirmDialog(msg, { okLabel: 'Delete stat', danger: true }))) return;
    edit.raw((c) => deleteStat(c, d.id));
    toast(`Deleted “${d.label || 'Untitled'}”`);
  };

  return (
    <Card title="Statistic definitions" sub="Rename, reorder or add your own categories. Built-in stats can be edited but not deleted.">
      <div className="adm-defs">
        <div className="adm-defs__head" aria-hidden>
          <span>Label</span>
          <span>Short label</span>
          <span>Unit</span>
          <span>Career</span>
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
                <TextInput value={d.unit} aria-label="Unit" placeholder="Unit" onChange={(v) => patch(d.id, { unit: v })} maxLength={10} />
              </div>
              <div className="adm-defs__cell">
                <span className="adm-defs__lbl">Career</span>
                <Select value={d.aggregate} onChange={(v) => patch(d.id, { aggregate: v })} options={[{ value: 'sum', label: 'Sum' }, { value: 'max', label: 'Max' }]} ariaLabel="Career roll-up" />
              </div>
            </div>
            <div className="adm-defs__tools">
              {d.custom ? <Chip tone="gold">Custom</Chip> : <Chip>Built-in</Chip>}
              <RowTools index={i} count={defs.length} onMove={(dir) => edit.statDefs((ds) => move(ds, i, dir))} onRemove={d.custom ? () => remove(d) : undefined} removeLabel="Delete stat" reserve />
            </div>
          </div>
        ))}
      </div>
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
          <Field label="Career value" wide>
            <Select value={nw.aggregate} onChange={(v) => setNw({ ...nw, aggregate: v })} options={AGG_OPTIONS} />
          </Field>
        </div>
        <button type="button" className="btn btn--sm" onClick={add}>
          + Add stat
        </button>
      </div>
    </Card>
  );
}
