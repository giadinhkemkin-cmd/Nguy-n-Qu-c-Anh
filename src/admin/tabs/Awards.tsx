import { confirmDialog } from '../../components/Dialogs';
import { useEffect, useState } from 'react';
import { useStore } from '../../store/store';
import type { Award, AwardResult, Content, Placement, ResultKey, SeasonId } from '../../types';
import { awardCounts, enabledAwards, getResult, isAwardEnabled, isMainAward, mainAwards, placementPlayer, resultKeys, resultStoryId, withResult } from '../../lib/content';
import { useEdit } from '../edit';
import { Avatar, Chip, Field, MiniPreview, PageHead, PlayerSelect, Segmented, TextArea, TextInput, Toggle, useToast } from '../ui';

/* ============================================================================
 * Awards tab. Two kinds of result sets (see src/lib/content.ts):
 *  - a MAIN award is crowned every season: four result sets (s1..s4), each a
 *    1st/2nd/3rd podium with its own Reveal switch and its own page;
 *  - a SPECIAL award has one result set for all four seasons combined: the
 *    winner only, with one Reveal switch and one page.
 * The night runs the main awards season by season (Season 1: its five main
 * awards, Sócrates → Cruyff → Golden Boot → Men's → Women's Ballon d'Or, then
 * Season 2, …), so the main block has a season switch that sets every main
 * award card to that season; each card can still switch on its own.
 * Every award has an on/off switch ("Included in the ceremony"): a switched-off
 * award keeps its data here but disappears from every page, programme, list
 * and count, and its results are never published.
 * ========================================================================== */

type Place = 'first' | 'second' | 'third';
const PLACES: { key: Place; label: string; medal: string }[] = [
  { key: 'first', label: 'Winner', medal: '1' },
  { key: 'second', label: 'Runner-up', medal: '2' },
  { key: 'third', label: 'Third place', medal: '3' },
];

/** The places a result set uses: 1st/2nd/3rd for a main award, the winner only for a special one. */
const placesFor = (_a: Award) => PLACES;

/** A result set has a placement entered in one of the places its award uses. */
export const resultSetHasEntries = (a: Award, r: AwardResult) => placesFor(a).some((p) => !!r[p.key].playerId || !!(r[p.key].name ?? '').trim());

export type ResultStatus = 'revealed' | 'sealed' | 'none';
export const resultStatus = (a: Award, r: AwardResult): ResultStatus => (r.revealed ? 'revealed' : resultSetHasEntries(a, r) ? 'sealed' : 'none');

/** Every result set of the ceremony: 4 per enabled main award (one per season)
 *  + 1 per enabled special award. Switched-off awards are not counted. */
export function resultSets(c: Content) {
  return enabledAwards(c).flatMap((a) => resultKeys(a).map((key) => ({ award: a, key, result: getResult(a, key), status: resultStatus(a, getResult(a, key)) })));
}

const seasonName = (c: Content, key: ResultKey) => (key === 'all' ? 'All four seasons' : c.seasons.find((s) => s.id === key)?.label || `Season ${key.slice(1)}`);

function SetChip({ a, r }: { a: Award; r: AwardResult }) {
  const s = resultStatus(a, r);
  if (s === 'revealed') return <Chip tone="gold">{resultSetHasEntries(a, r) ? 'Revealed' : 'Revealed · no results yet'}</Chip>;
  if (s === 'sealed') return <Chip tone="wine">Sealed</Chip>;
  return <Chip>No results</Chip>;
}

/** Card-level summary: one chip for a special award, a count of the four seasons for a main award. */
function AwardChip({ a }: { a: Award }) {
  if (!isMainAward(a)) return <SetChip a={a} r={getResult(a, 'all')} />;
  const st = resultKeys(a).map((k) => resultStatus(a, getResult(a, k)));
  const rev = st.filter((s) => s === 'revealed').length;
  const sealed = st.filter((s) => s === 'sealed').length;
  if (rev) return <Chip tone="gold">{`Revealed ${rev}/${st.length}`}</Chip>;
  if (sealed) return <Chip tone="wine">{`Sealed ${sealed}/${st.length}`}</Chip>;
  return <Chip>No results</Chip>;
}

const awardStatus = (a: Award): ResultStatus => {
  const st = resultKeys(a).map((k) => resultStatus(a, getResult(a, k)));
  return st.includes('revealed') ? 'revealed' : st.includes('sealed') ? 'sealed' : 'none';
};

export function AwardsTab() {
  const { draft } = useStore();
  const edit = useEdit();
  const toast = useToast();
  const [open, setOpen] = useState<string | null>(null);
  /* the season every main award card shows; n re-applies it when the same season is picked again */
  const [season, setSeason] = useState<{ id: SeasonId; n: number }>({ id: draft.seasons[0]?.id ?? 's1', n: 0 });
  const pickSeason = (id: SeasonId) => setSeason((cur) => ({ id, n: cur.n + 1 }));
  const sets = resultSets(draft);
  const revealed = sets.filter((s) => s.status === 'revealed').length;
  const sealed = sets.filter((s) => s.status === 'sealed').length;
  const counts = awardCounts(draft);
  const nOff = draft.awards.length - counts.total;
  const breakdown = `${counts.main} main award${counts.main === 1 ? '' : 's'} × ${draft.seasons.length} seasons + ${counts.special} special award${counts.special === 1 ? '' : 's'}`;

  const setAll = async (rev: boolean) => {
    const msg = rev
      ? `Reveal all ${sets.length} results (${breakdown})?\n\nOnce you publish, every entered result becomes public.`
      : `Seal all ${sets.length} results (${breakdown})?\n\nAfter the next publish, no results will be shown publicly.`;
    if (!(await confirmDialog(msg, { okLabel: rev ? 'Reveal all' : 'Seal all' }))) return;
    edit.raw((d) => ({
      ...d,
      awards: d.awards.map((a) => (!isAwardEnabled(a) ? a : resultKeys(a).reduce((acc, k) => withResult(acc, k, { ...getResult(acc, k), revealed: rev }), a))),
    }));
    toast(rev ? 'All results revealed in the draft' : 'All results sealed in the draft');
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
        Enter the official results decided by the organisers. This is not a voting page. The <b>{counts.main} main awards are crowned every season</b>, in this
        order: Season 1 crowns all of them, then Season 2, Season 3 and Season 4; the special awards follow. Each
        season has its own page and its own Reveal switch. Each <b>special award covers all four seasons combined</b>. Every result has a
        winner; a runner-up and third place are optional, and the page shows a podium only when one of them is entered. Results stay <b>sealed</b> until you switch them to <b>Revealed</b>: unrevealed results never
        appear publicly (they are removed from anything you publish), while ceremony mode on this device shows them for the live reveal. Use{' '}
        <b>Included in the ceremony</b> on any award to switch it off: it then disappears from every page, programme and count (its entries are kept
        here, so you can switch it back on).
      </PageHead>

      <LegacyNotice />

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
        <span>
          {counts.total} awards in the ceremony{nOff ? ` (${nOff} switched off)` : ''} · {sets.length} result sets: {breakdown}
        </span>
      </div>

      {(['main', 'special'] as const).map((g) => (
        <section key={g} className="adm-awgroup">
          <h2 className="adm-h2">
            {g === 'main' ? 'Main awards · one podium per season' : 'Special awards · one winner for all four seasons'}
            <small>
              {g === 'main' ? counts.main : counts.special}
              {draft.awards.filter((a) => a.group === g && !isAwardEnabled(a)).length
                ? ` of ${draft.awards.filter((a) => a.group === g).length} (${draft.awards.filter((a) => a.group === g && !isAwardEnabled(a)).length} off)`
                : ''}
            </small>
          </h2>
          {g === 'main' && <SeasonSwitch value={season.id} onChange={pickSeason} />}
          <div className="adm-awards">
            {draft.awards
              .filter((a) => a.group === g)
              .map((a) => (
                <AwardCard
                  key={a.id}
                  award={a}
                  open={open === a.id}
                  onToggle={() => setOpen(open === a.id ? null : a.id)}
                  season={g === 'main' ? season : undefined}
                />
              ))}
          </div>
        </section>
      ))}
    </div>
  );
}

/** Season-first editing: the running order of the night is Season 1 (its
 *  main awards), then Season 2, … Picking a season sets every main award card. */
function SeasonSwitch({ value, onChange }: { value: SeasonId; onChange: (id: SeasonId) => void }) {
  const { draft } = useStore();
  const main = mainAwards(draft);
  return (
    <div style={{ margin: '0 0 14px' }}>
      <div style={{ maxWidth: '100%', overflowX: 'auto' }}>
        <Segmented
        value={value}
        onChange={onChange}
        ariaLabel="Season for every main award"
        options={draft.seasons.map((s) => {
          const st = main.map((a) => resultStatus(a, getResult(a, s.id)));
          const rev = st.filter((x) => x === 'revealed').length;
          const entered = st.filter((x) => x !== 'none').length;
          return {
            value: s.id,
            label: (
              <span title={`${rev} of ${main.length} revealed · ${entered} of ${main.length} with results`}>
                {seasonName(draft, s.id)} · {entered}/{main.length} entered · {rev} ★
              </span>
            ),
          };
        })}
        />
      </div>
      <p className="adm-muted" style={{ margin: '6px 0 0', fontSize: 12.5 }}>
        The night runs season by season: {seasonName(draft, draft.seasons[0]?.id ?? 's1')} crowns all {main.length} main awards in the order below
        ({main.map((a) => a.name || 'Untitled award').join(' → ')}), then the next season, and so on. After Season 4 come the special awards. Pick a season here to show it on every main award card. Each season shows how many of its awards have a podium entered, and ★ how many of those are revealed.
      </p>
    </div>
  );
}

/* Before main awards were crowned every season, each had a single podium stored
 * in its top-level first/second/third. Nothing shows or publishes those any more
 * (publicAward seals them), so list them once and let the admin re-enter them
 * under the right season. No season is guessed. */
const LEGACY_PLACES = PLACES.map((p) => ({ ...p, label: p.key === 'first' ? '1st' : p.key === 'second' ? '2nd' : '3rd' }));
const legacyOf = (a: Award) => (isMainAward(a) ? LEGACY_PLACES.filter((p) => !!a[p.key].playerId) : []);

function LegacyNotice() {
  const { draft } = useStore();
  const edit = useEdit();
  const toast = useToast();
  const legacy = draft.awards.filter((a) => legacyOf(a).length > 0);
  if (!legacy.length) return null;
  const name = (id: string | null) => draft.players.find((p) => p.id === id)?.name || 'Unknown player';
  const clear = async () => {
    const ok = await confirmDialog(
      'Remove these old single-podium results?\n\nThey are not shown or published anywhere. Re-enter any you still need under the right season first. A backup from the Data tab keeps a copy.',
      { okLabel: 'Remove old results', danger: true },
    );
    if (!ok) return;
    const empty = { playerId: null, note: '' };
    edit.raw((d) => ({ ...d, awards: d.awards.map((a) => (isMainAward(a) ? { ...a, first: empty, second: empty, third: empty, revealed: false } : a)) }));
    toast('Old single-podium results removed');
  };
  return (
    <div className="adm-warn" role="status">
      <p style={{ margin: '0 0 6px' }}>
        <b>Results from the old single-podium layout.</b> Main awards are now crowned every season, so these earlier entries are no longer shown or
        published. Re-enter them under the right season below, then remove them here.
      </p>
      <ul style={{ margin: '0 0 8px', paddingLeft: 18 }}>
        {legacy.map((a) => (
          <li key={a.id}>
            <b>{a.name || 'Untitled award'}</b>: {legacyOf(a).map((p) => `${p.label} ${name(a[p.key].playerId)}`).join(' · ')}
          </li>
        ))}
      </ul>
      <button type="button" className="btn btn--sm adm-btn-danger" onClick={clear}>
        Remove old results
      </button>
    </div>
  );
}

function AwardCard({ award: a, open, onToggle, season }: { award: Award; open: boolean; onToggle: () => void; season?: { id: SeasonId; n: number } }) {
  const { draft } = useStore();
  const edit = useEdit();
  const set = (patch: Partial<Award>) => edit.award(a.id, patch);
  const toast = useToast();
  const setEnabled = (v: boolean) => {
    edit.awardEnabled(a.id, v);
    toast(v ? `${a.name || 'Award'} is back in the ceremony` : `${a.name || 'Award'} switched off: removed from every page and count`);
  };
  const on = isAwardEnabled(a);
  /* running number among the enabled awards of its group (as on the pages) */
  const group = isMainAward(a) ? mainAwards(draft) : enabledAwards(draft).filter((x) => !isMainAward(x));
  const num = on ? group.findIndex((x) => x.id === a.id) + 1 : 0;
  const main = isMainAward(a);
  const keys = resultKeys(a);
  const [key, setKey] = useState<ResultKey>(season && keys.includes(season.id) ? season.id : keys[0]);
  /* follow the season switch above the main awards (the card's own tabs still work) */
  useEffect(() => {
    if (season && keys.includes(season.id)) setKey(season.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [season?.id, season?.n]);
  const active = keys.includes(key) ? key : keys[0];
  const mark = (k: ResultKey) => ({ revealed: '★', sealed: '●', none: '○' })[resultStatus(a, getResult(a, k))];

  return (
    <article
      className={`adm-award ${open ? 'is-open' : ''} adm-award--${on ? awardStatus(a) : 'none'} ${on ? '' : 'is-off'}`}
      style={on ? undefined : { borderStyle: 'dashed', background: 'transparent' }}
      data-award={a.id}
    >
      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
      <button type="button" className="adm-award__head" onClick={onToggle} aria-expanded={open} style={{ flex: '1 1 320px', minWidth: 0, opacity: on ? 1 : 0.45 }}>
        <span className="adm-award__num">{on ? String(num).padStart(2, '0') : '—'}</span>
        <span className="adm-award__title">
          <b>{a.name || 'Untitled award'}</b>
          <small>{a.subtitle}</small>
        </span>
        <span className="adm-award__podium" aria-label={main ? 'Winner of each season' : 'Winner'}>
          {keys.map((k, i) => {
            const r = getResult(a, k);
            const p = placementPlayer(draft, r.first);
            const where = main ? seasonName(draft, k) : 'Winner';
            return (
              <span
                key={k}
                className="adm-award__medal adm-award__medal--first"
                title={`${where}: ${p?.name ?? '—'} (${resultStatus(a, r)})`}
                /* the season this card is on (follows the season switch) */
                style={main && k === active ? { boxShadow: '0 0 0 2px var(--gold-2)', borderRadius: '50%' } : undefined}
              >
                {p ? <Avatar player={p} size={26} /> : <i>{main ? `S${i + 1}` : '1'}</i>}
              </span>
            );
          })}
        </span>
        {on ? <AwardChip a={a} /> : <Chip tone="muted">Switched off</Chip>}
        <span className="adm-award__chev" aria-hidden>
          ▾
        </span>
      </button>
      <div style={{ padding: '6px 18px 6px 4px', display: 'flex', alignItems: 'center', gap: 8 }} title={on ? 'Shown on every page, programme and count' : 'Hidden everywhere: no page, not in any list or count, never published'}>
        <span className="adm-muted" style={{ fontSize: 12.5, whiteSpace: 'nowrap' }}>Included in the ceremony</span>
        <Toggle checked={on} onChange={(v) => setEnabled(v)} on="On" off="Off" label={`${a.name || 'Award'}: included in the ceremony`} />
      </div>
      </div>
      {open && (
        <div className="adm-award__body">
          <div className="adm-stack">
            {!on && (
              <p className="adm-warn" style={{ margin: 0 }}>
                Switched off: this award has no page and is left out of the programme, the lists and every award count. Its entries stay here and
                are never published. Switch <b>Included in the ceremony</b> back on to restore it.
              </p>
            )}
            <div className="adm-form">
              <Field label="Award name">
                <TextInput value={a.name} onChange={(v) => set({ name: v })} maxLength={40} />
              </Field>
              <Field label="Subtitle">
                <TextInput value={a.subtitle} onChange={(v) => set({ subtitle: v })} maxLength={40} />
              </Field>
              <Field
                label="Description"
                wide
                hint={main ? 'What the award celebrates (shown on all four season pages).' : 'What the award celebrates (shown on the winner page).'}
              >
                <TextArea value={a.description} onChange={(v) => set({ description: v })} rows={3} recommended={200} />
              </Field>
            </div>

            {main && (
              <div>
                <Segmented
                  value={active}
                  onChange={setKey}
                  ariaLabel={`${a.name} season`}
                  options={keys.map((k) => ({
                    value: k,
                    label: (
                      <span title={resultStatus(a, getResult(a, k))}>
                        {seasonName(draft, k)} {mark(k)}
                      </span>
                    ),
                  }))}
                />
                <p className="adm-muted" style={{ margin: '6px 0 0', fontSize: 12.5 }}>
                  ★ revealed · ● sealed · ○ no results. Each season is its own page with its own podium and Reveal switch.
                </p>
              </div>
            )}

            <ResultEditor key={active} award={a} rkey={active} />
          </div>
          <aside className="adm-award__preview">
            {on ? (
              <MiniPreview storyId={resultStoryId(a, active)} fit={220} label={main ? `${seasonName(draft, active)} page` : 'Winner page'} />
            ) : (
              <p className="adm-muted" style={{ fontSize: 12.5 }}>No page while the award is switched off.</p>
            )}
          </aside>
        </div>
      )}
    </article>
  );
}

/** One result set: the podium of one season (main award) or the four-season winner (special award). */
function ResultEditor({ award: a, rkey }: { award: Award; rkey: ResultKey }) {
  const { draft } = useStore();
  const edit = useEdit();
  const r = getResult(a, rkey);
  const places = placesFor(a);
  const main = isMainAward(a);
  const when = seasonName(draft, rkey);
  /* functional update on the latest draft, so quick edits never overwrite each other */
  const update = (fn: (r: AwardResult) => AwardResult) =>
    edit.raw((d) => ({ ...d, awards: d.awards.map((x) => (x.id === a.id ? withResult(x, rkey, fn(getResult(x, rkey))) : x)) }));
  const setPlace = (k: Place, p: Partial<Placement>) => update((cur) => ({ ...cur, [k]: { ...cur[k], ...p } }));
  const ids = places.map((p) => r[p.key].playerId).filter(Boolean) as string[];
  const dupe = new Set(ids).size !== ids.length;
  const label = main ? `${a.name} ${when}` : a.name;

  return (
    <>
      <div className="adm-podium">
        <div className="adm-row adm-row--between">
          <div className="adm-kicker">{main ? `Official podium · ${when}` : 'Official winner · all four seasons'}</div>
          <SetChip a={a} r={r} />
        </div>
        {places.map((pl) => (
          <div key={pl.key} className={`adm-podium__row adm-podium__row--${pl.key}`}>
            <span className="adm-podium__medal">{pl.medal}</span>
            <div>
              <Field label={pl.label}>
                {/* picking a player drops a typed name, so clearing the player later never brings a stale name back */}
                <PlayerSelect value={r[pl.key].playerId} players={draft.players} onChange={(v) => setPlace(pl.key, { playerId: v, name: v ? '' : r[pl.key].name })} ariaLabel={`${label} ${pl.label}`} />
              </Field>
              {!r[pl.key].playerId && (
                <Field label="…or a name (not one of the players)">
                  <TextInput
                    value={r[pl.key].name ?? ''}
                    onChange={(v) => setPlace(pl.key, { name: v })}
                    placeholder="e.g. the mascot"
                    maxLength={40}
                    aria-label={`${label} ${pl.label} name`}
                  />
                </Field>
              )}
            </div>
            <Field label="Short note (optional, ≤ 60)">
              <TextInput
                value={r[pl.key].note}
                onChange={(v) => setPlace(pl.key, { note: v })}
                placeholder={main ? 'e.g. 14 goals this season' : 'e.g. 9 months on the sidelines'}
                maxLength={60}
                aria-label={`${label} ${pl.label} note`}
              />
            </Field>
          </div>
        ))}
        <p className="adm-muted">Runner-up and third place are optional: leave them empty and the page shows the winner alone.</p>
        {dupe && <p className="adm-warn">The same player is entered in more than one place.</p>}
      </div>

      <div className={`adm-reveal ${r.revealed ? 'is-on' : ''}`}>
        <Toggle checked={r.revealed} onChange={(v) => update((cur) => ({ ...cur, revealed: v }))} on="Revealed" off="Sealed" label={`Reveal ${label}`} />
        <p>
          {r.revealed
            ? main
              ? `Public after the next Publish: visitors will see the ${when} podium.`
              : 'Public after the next Publish: visitors will see the winner.'
            : `Sealed: ${main ? `the ${when} results` : 'this winner'} never appear publicly and are removed from published data. Ceremony mode on this device still shows them for the live reveal.`}
        </p>
      </div>
    </>
  );
}
