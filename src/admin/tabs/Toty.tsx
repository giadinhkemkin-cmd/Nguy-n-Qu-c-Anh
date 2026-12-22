import { useEffect, useState } from 'react';
import { useStore } from '../../store/store';
import type { TotySlot } from '../../types';
import { parseFormation } from '../../lib/content';
import { FORMATION_PRESETS, formationText, totyPositions, type TotyPosition } from '../../sections/toty/formation';
import { changeTotyFormation, useEdit } from '../edit';
import { Avatar, Card, Chip, Field, MiniPreview, PageHead, PlayerSelect, TextInput, useToast } from '../ui';

/* Team of the Year: formation picker (presets with a mini pitch, or a custom
 * one), then one player + an optional custom position label per position. */

/** Mini-pitch coordinates (% of a 3:4 pitch, attack at the top). */
function pitchSpots(f: string): { pos: TotyPosition; x: number; y: number }[] {
  const pos = totyPositions(f);
  const n = pos[0].lines;
  return pos.map((p) => {
    if (p.line === 0) return { pos: p, x: 50, y: 88 };
    const y = 68 - ((p.line - 1) * (68 - 14)) / Math.max(1, n - 1);
    const xs: Record<number, number[]> = { 1: [50], 2: [30, 70], 3: [18, 50, 82], 4: [13, 38, 62, 87], 5: [10, 30, 50, 70, 90] };
    return { pos: p, x: xs[p.count]?.[p.index] ?? 50, y };
  });
}

/** Small pitch drawing with one dot per position (formation picker). */
function FormationIcon({ f, on }: { f: string; on: boolean }) {
  const gold = on ? '#f6dc8a' : 'rgba(246, 220, 138, .55)';
  return (
    <svg viewBox="0 0 60 80" width="60" height="80" aria-hidden style={{ display: 'block' }}>
      <rect x="1" y="1" width="58" height="78" rx="4" fill={on ? '#14361f' : '#0f2a1a'} stroke="rgba(255,255,255,.28)" />
      <line x1="1" y1="40" x2="59" y2="40" stroke="rgba(255,255,255,.22)" />
      <circle cx="30" cy="40" r="7" fill="none" stroke="rgba(255,255,255,.22)" />
      <rect x="16" y="66" width="28" height="13" fill="none" stroke="rgba(255,255,255,.22)" />
      <rect x="16" y="1" width="28" height="13" fill="none" stroke="rgba(255,255,255,.22)" />
      {pitchSpots(f).map(({ pos, x, y }) => (
        <circle key={pos.slot} cx={(x / 100) * 60} cy={(y / 100) * 80} r="4" fill={pos.line === 0 ? '#e9e4d4' : gold} stroke="#1d1206" strokeWidth="1" />
      ))}
    </svg>
  );
}

const sheet = (f: string) => `1-${formationText(f)}`;

export function TotyTab() {
  const { draft } = useStore();
  const edit = useEdit();
  const toast = useToast();
  const toty = draft.toty;
  /** Change the formation; tell the admin when custom labels had to be cleared. */
  const setFormation = (f: string) => {
    const { cleared } = changeTotyFormation(draft, f);
    edit.totyFormation(f);
    if (cleared.length)
      toast(`Formation ${f}: players moved to the new positions; custom label${cleared.length > 1 ? 's' : ''} ${cleared.map((l) => `"${l}"`).join(', ')} cleared (that position no longer exists).`, 'info');
  };
  const formation = formationText(draft.totyFormation);
  const positions = totyPositions(formation);
  const spots = pitchSpots(formation);
  const preset = FORMATION_PRESETS.find((p) => p.f === formation);
  const [custom, setCustom] = useState(preset ? '' : formation);
  useEffect(() => {
    if (!FORMATION_PRESETS.some((p) => p.f === formation)) setCustom(formation);
  }, [formation]);
  const customLines = parseFormation(custom.replace(/\s+/g, ''));
  const customBad = custom.trim() !== '' && !customLines;

  const setSlot = (slot: TotySlot, id: string | null) => edit.raw((d) => ({ ...d, toty: { ...d.toty, [slot]: id } }));
  const used = new Map<string, number>();
  positions.forEach(({ slot }) => {
    const id = toty[slot];
    if (id) used.set(id, (used.get(id) ?? 0) + 1);
  });
  const dupes = draft.players.filter((p) => (used.get(p.id) ?? 0) > 1);
  const filled = positions.filter(({ slot }) => !!toty[slot]).length;
  const unused = draft.players.filter((p) => !used.has(p.id));
  const noPhoto = draft.players.filter((p) => used.has(p.id) && !p.photo);
  const playerOf = (slot: TotySlot) => draft.players.find((x) => x.id === toty[slot]);
  const labelOf = (p: TotyPosition) => draft.totyLabels?.[p.slot] ?? '';

  return (
    <div className="adm-page">
      <PageHead kicker="05 · Team of the Year" title="The Ultimate Seven" actions={<Chip tone={filled === 7 ? 'gold' : 'muted'}>{filled} / 7 selected</Chip>}>
        Choose a formation, then pick one player for each position. Every position label can be renamed. Player photos, shirt numbers and nicknames come from the Players tab.
      </PageHead>
      <div className="adm-split">
        <div className="adm-stack">
          <Card title="Page title">
            <Field label="Title" wide>
              <TextInput value={draft.totyTitle} onChange={(v) => edit.raw((d) => ({ ...d, totyTitle: v }))} placeholder="The Ultimate Seven" maxLength={40} />
            </Field>
          </Card>

          <Card title="Formation" sub={`${formation} + goalkeeper (${sheet(formation)}) · ${preset ? preset.name : 'Custom'}`}>
            <div role="radiogroup" aria-label="Formation" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(92px, 1fr))', gap: 10 }}>
              {FORMATION_PRESETS.map((p) => {
                const on = p.f === formation;
                return (
                  <button
                    key={p.f}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    title={`${p.name}: ${p.f} + goalkeeper`}
                    onClick={() => setFormation(p.f)}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 6,
                      padding: '10px 6px 8px',
                      borderRadius: 12,
                      cursor: 'pointer',
                      font: 'inherit',
                      color: on ? 'var(--gold-1, #fff1b8)' : 'var(--muted)',
                      background: on ? 'rgba(246, 220, 138, .1)' : 'rgba(255, 255, 255, .02)',
                      border: `1.5px solid ${on ? 'var(--gold-2, #f6dc8a)' : 'rgba(224, 183, 90, .22)'}`,
                      boxShadow: on ? '0 0 18px rgba(246, 220, 138, .25)' : 'none',
                    }}
                  >
                    <FormationIcon f={p.f} on={on} />
                    <b style={{ fontFamily: 'var(--f-cond)', fontSize: 17, letterSpacing: '.06em', color: on ? 'var(--gold-2, #f6dc8a)' : 'var(--cream, #f3e7cc)' }}>{p.f}</b>
                    <small style={{ fontSize: 11, lineHeight: 1.2, textAlign: 'center' }}>{p.name}</small>
                  </button>
                );
              })}
            </div>
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end', marginTop: 16, flexWrap: 'wrap' }}>
              <div style={{ flex: '1 1 260px' }}>
                <Field
                  label="Custom formation"
                  hint={
                    customBad
                      ? 'Use 1–4 lines from defence to attack, 1–5 players each, adding up to 6 (e.g. 2-2-2). The goalkeeper is added automatically.'
                      : 'Outfield lines from defence to attack, adding up to 6. The goalkeeper is added automatically.'
                  }
                >
                  <TextInput
                    value={custom}
                    onChange={(v) => setCustom(v.replace(/[^\d\s-]/g, '').slice(0, 9))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && customLines) setFormation(customLines.join('-'));
                    }}
                    placeholder="e.g. 2-2-2"
                    aria-invalid={customBad || undefined}
                  />
                </Field>
              </div>
              <button type="button" className="btn btn--sm" disabled={!customLines || customLines.join('-') === formation} onClick={() => customLines && setFormation(customLines.join('-'))}>
                Use formation
              </button>
            </div>
          </Card>

          <Card title="Line-up" sub={`Formation ${formation} · from goal to attack.`}>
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
                {spots.map(({ pos, x, y }) => {
                  const p = playerOf(pos.slot);
                  const dupe = p && (used.get(p.id) ?? 0) > 1;
                  return (
                    <span key={pos.slot} className={`adm-toty__spot ${p ? 'is-set' : ''} ${dupe ? 'is-dupe' : ''}`} style={{ left: `${x}%`, top: `${y}%` }}>
                      <Avatar player={p} size={34} />
                      <small>{p ? p.name.split(' ')[0] || pos.short : pos.short}</small>
                    </span>
                  );
                })}
              </div>
              <div className="adm-toty__list">
                {positions.map((pos) => {
                  const id = toty[pos.slot];
                  const dupe = id && (used.get(id) ?? 0) > 1;
                  const own = labelOf(pos);
                  const shown = own.trim() || pos.label;
                  return (
                    <div key={pos.slot} className={`adm-toty__row ${dupe ? 'is-dupe' : ''}`}>
                      <span className="adm-toty__pos">{pos.short}</span>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, minWidth: 0 }}>
                        <Field label={shown}>
                          <PlayerSelect value={id} players={draft.players} onChange={(v) => setSlot(pos.slot, v)} ariaLabel={`Player: ${shown}`} />
                        </Field>
                        <Field label="Position label">
                          <TextInput value={own} onChange={(v) => edit.totyLabel(pos.slot, v)} placeholder={pos.label} maxLength={40} aria-label={`Position label for ${pos.short}`} />
                        </Field>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            {filled > 0 && unused.length > 0 && <p className="adm-muted adm-small" style={{ marginTop: 14 }}>Not in the team yet: {unused.map((p) => p.name).join(', ')}.</p>}
            {noPhoto.length > 0 && (
              <p className="adm-muted adm-small" style={{ marginTop: 8 }}>
                No photo yet for {noPhoto.map((p) => p.name || 'an unnamed player').join(', ')}: the pitch shows their initials. Add photos in the <a href="#/admin/players">Players</a> tab.
              </p>
            )}
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', marginTop: 8 }}>
              <p className="adm-muted adm-small">An empty position label uses the formation's default (shown in grey). When the formation changes, a position that keeps its code (GK, LCB, CF…) keeps its player and label; the other players move to the new positions in order, from defence to attack, and labels written for positions that no longer exist are cleared.</p>
              {Object.keys(draft.totyLabels ?? {}).length > 0 && (
                <button type="button" className="btn btn--sm btn--ghost" onClick={() => edit.raw((d) => ({ ...d, totyLabels: {} }))}>
                  Reset all labels
                </button>
              )}
            </div>
          </Card>
        </div>
        <aside className="adm-aside">
          <MiniPreview storyId="toty" />
        </aside>
      </div>
    </div>
  );
}
