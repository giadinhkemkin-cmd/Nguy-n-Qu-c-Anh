import React from 'react';
import type { Content, Player } from '../../types';
import type { StoryCtx, StoryDef } from '../../stories/types';
import { StoryShell, PlayerPhoto, Ph, d } from '../../components/story';
import { AwardMark, CabinetIcon, HaloRings, NomineeSeal, PitchLines, clean, cleanNick, cleanNumber, nominationAwards, pad2, tier } from './parts';
import './nominees.css';

/* ============================================================================
 * PAGE 3 — NOMINEES | Meet the Players
 *   nominees-lineup      matchday squad-announcement poster (all seven)
 *   nominee-<playerId>   one premium player profile card per player
 * Every field may be empty: render classy placeholders, never invent data.
 * ========================================================================== */

export function nomineeStories(content: Content): StoryDef[] {
  return [
    { id: 'nominees-lineup', section: 'nominees', title: 'Meet the Players', render: (ctx) => <Lineup ctx={ctx} /> },
    ...content.players.map(
      (p, i): StoryDef => ({
        id: `nominee-${p.id}`,
        section: 'nominees',
        title: p.name,
        render: (ctx) => <Profile ctx={ctx} playerId={p.id} fallbackIndex={i} />,
      }),
    ),
  ];
}

/* ------------------------------------------------------------------ lineup */

function Lineup({ ctx }: { ctx: StoryCtx }) {
  const players = ctx.content.players;
  // 7 players → 4 + 3. Generic: up to 4 in one row, else ceil(n/2) + rest (max 8 shown).
  const shown = players.slice(0, 8);
  const first = shown.length <= 4 ? shown.length : Math.ceil(shown.length / 2);
  const rows = [shown.slice(0, first), shown.slice(first)];
  const more = players.length - shown.length;
  const count = players.length;

  return (
    <StoryShell ctx={ctx} section="nominees" background="carpet" beams decor={<PitchLines />} className="nm-lineup">
      <div className="nm-l-head">
        <div className="nm-l-kicker anim-fade" style={d(0)}>
          <span className="nm-l-tick" /> Matchday Squad · Official Nominees <span className="nm-l-tick" />
        </div>
        <div className="nm-l-meet anim-in" style={d(120)}>Meet the</div>
        <div className="nm-l-title display gold-text anim-zoom" style={d(220)}>Players</div>
        <div className="nm-l-sub anim-in" style={d(380)}>
          {count === 7 ? 'Seven' : count} players <i>·</i> Four seasons <i>·</i> One golden heart
        </div>
        <div className="nm-l-range anim-fade" style={d(460)}>Sep 2022 — Dec 2026</div>
      </div>

      <div className="nm-l-grid">
        {rows
          .filter((r) => r.length)
          .map((row, ri) => (
            <div className="nm-l-row" key={ri}>
              {row.map((p, ci) => (
                <LineupCard key={p.id} player={p} delay={520 + (ri * 4 + ci) * 90} />
              ))}
            </div>
          ))}
      </div>

      <div className="nm-l-foot anim-fade" style={d(1300)}>
        <span className="nm-l-line" />
        <span>{more > 0 ? `+${more} more · ` : ''}Swipe for the full player profiles</span>
        <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden>
          <path d="M6 5l6 7-6 7M12 5l6 7-6 7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="nm-l-line" />
      </div>
    </StoryShell>
  );
}

function LineupCard({ player, delay }: { player: Player; delay: number }) {
  const name = clean(player.name);
  const nick = cleanNick(player.nickname);
  const pos = clean(player.position);
  const num = cleanNumber(player.number);
  const nameSize = tier(name.length, [[8, 34], [11, 31], [13, 27], [16, 24], [22, 22]], 20);
  return (
    <div className="nm-lc anim-in" style={d(delay)}>
      <div className="nm-lc-photo-wrap">
        <PlayerPhoto player={player} className="nm-lc-photo" initialsSize={64} />
        <div className="nm-lc-shade" />
      </div>
      <div className={`nm-lc-num ${num ? '' : 'nm-lc-num--empty'}`} style={{ fontSize: tier(num.length, [[2, 40], [3, 31]], 24) }}>
        {num || '—'}
      </div>
      <div className="nm-lc-info">
        <div className="nm-lc-namebox">
          <div className={`nm-lc-name ${name ? '' : 'ph'}`} style={{ fontSize: nameSize }}>
            {name || 'Player TBA'}
          </div>
        </div>
        <Ph className="nm-lc-nick" value={nick ? `“${nick}”` : ''} fallback="Nickname TBA" />
        <Ph className="nm-lc-pos" value={pos} fallback="Position TBA" />
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- profile */

/* The profile card is laid out top-down: hero (fixed) → identity → bio → the
 * two list cards, which take whatever height is left. Text lengths vary, so a
 * small synchronous fit pass (useLayoutEffect, before paint, no timers) picks:
 *   1. the largest name size whose wrap fits its line budget,
 *   2. a bio clamp that leaves the list cards enough room,
 *   3. per list: the largest type size showing every item (up to a cap), else
 *      as many items as really fit + "+N more".
 * Every step only moves forward, so the pass always terminates. */

const NAME_SIZES = [138, 124, 106, 92, 80, 68, 58, 50];
const BIO_SIZES = [33, 30, 27, 25, 23];
const ACH_SIZES = [30, 27, 25, 23];
const NOM_SIZES = ['lg', 'md', 'sm'] as const;
const LIST_CAP = 6; // never more rows than this, even when they would fit
const MIN_COLS_H = 380; // the list cards never get shorter than this
const MORE_H = 36; // "+N more" line incl. its padding (10 + 21px type)

type NameCand = { size: number; lines: 1 | 2 };
type BioCand = { size: number; lines: number };

function nameCands(name: string): NameCand[] {
  const len = name.length;
  const base = tier(len, [[8, 138], [11, 124], [14, 106], [17, 92], [22, 80], [30, 68]], 58);
  const sizes = NAME_SIZES.slice(NAME_SIZES.indexOf(base));
  if (!/\s/.test(name)) return [...sizes.map((size) => ({ size, lines: 1 as const })), { size: 50, lines: 2 }];
  if (len <= 17) return [...sizes.filter((x) => x >= 80).map((size) => ({ size, lines: 1 as const })), ...sizes.map((size) => ({ size, lines: 2 as const }))];
  return sizes.map((size) => ({ size, lines: 2 as const }));
}

function bioCands(bio: string): BioCand[] {
  const len = bio.length;
  const size = tier(len, [[90, 33], [170, 30], [260, 27], [360, 25]], 23);
  const breaks = (bio.match(/\n/g) ?? []).length; // each paragraph break costs up to one line
  const lines = Math.min(5, tier(len, [[90, 2], [170, 3], [260, 4]], 5) + breaks);
  const i = BIO_SIZES.indexOf(size);
  const out: BioCand[] = [{ size, lines }];
  for (let l = lines - 1, k = 1; l >= 3; l--, k++) out.push({ size: BIO_SIZES[Math.min(BIO_SIZES.length - 1, i + k)], lines: l });
  return out;
}

/** How many items to try first: all of them up to the cap; above the cap keep
 *  at least two hidden so we never print a lonely "+1 more". */
const startCount = (len: number) => (len <= LIST_CAP ? len : LIST_CAP - 1);

type Fit = { sig: string; name: number; bio: number; achSize: number; achN: number | null; nomSize: number; nomN: number | null };
const initFit = (sig: string): Fit => ({ sig, name: 0, bio: 0, achSize: 0, achN: null, nomSize: 0, nomN: null });

/** Distance from the top of `ancestor` to the top of `el` (layout px, unaffected by CSS transforms). */
function offsetIn(el: HTMLElement, ancestor: HTMLElement): number {
  let y = 0;
  let cur: HTMLElement | null = el;
  while (cur && cur !== ancestor) {
    y += cur.offsetTop;
    const parent = cur.offsetParent as HTMLElement | null;
    if (parent && parent !== ancestor && !ancestor.contains(parent)) break;
    cur = parent;
  }
  return y;
}

/** Number of leading rows of a list card that fit, leaving room for "+N more" when needed. */
function rowsThatFit(col: HTMLElement, total: number): number {
  const avail = col.clientHeight - parseFloat(getComputedStyle(col).paddingBottom || '0');
  let best = 0;
  col.querySelectorAll<HTMLElement>('.nm-p-row').forEach((r, i) => {
    const n = i + 1;
    if (offsetIn(r, col) + r.offsetHeight + (n < total ? MORE_H : 0) <= avail + 0.5) best = n;
  });
  return best;
}

/** True when content is taller than the box by more than `slack` px (glyph overhang of display type is not overflow). */
const overflows = (el: HTMLElement | null, slack = 1) => !!el && el.scrollHeight > el.clientHeight + slack;

function Profile({ ctx, playerId, fallbackIndex }: { ctx: StoryCtx; playerId: string; fallbackIndex: number }) {
  const { content } = ctx;
  const idx = content.players.findIndex((p) => p.id === playerId);
  const player = content.players[idx] ?? content.players[fallbackIndex];
  const name = clean(player?.name);
  const nick = cleanNick(player?.nickname);
  const pos = clean(player?.position);
  const num = cleanNumber(player?.number);
  // paragraphs are kept (white-space: pre-line) but blank lines collapse to a single break
  const bio = clean(player?.bio).replace(/[ \t]*\n[\s]*/g, '\n');
  const achievements = (player?.achievements ?? []).map(clean).filter(Boolean);
  const noms = player ? nominationAwards(content, player) : [];

  const names = React.useMemo(() => nameCands(name || 'Player name TBA'), [name]);
  const bios = React.useMemo(() => bioCands(bio), [bio]);
  const sig = JSON.stringify([name, bio, achievements, noms.map((a) => [a.id, a.name, a.subtitle, a.group])]);

  const [fitState, setFit] = React.useState<Fit>(() => initFit(sig));
  const fit = fitState.sig === sig ? fitState : initFit(sig);
  if (fitState.sig !== sig) setFit(fit);

  const nameFit = names[Math.min(fit.name, names.length - 1)];
  const bioFit = bios[Math.min(fit.bio, bios.length - 1)];

  const nameRef = React.useRef<HTMLDivElement>(null);
  const colsRef = React.useRef<HTMLDivElement>(null);
  const achRef = React.useRef<HTMLElement>(null);
  const nomRef = React.useRef<HTMLElement>(null);

  React.useLayoutEffect(() => {
    const cols = colsRef.current;
    if (!cols || cols.offsetHeight === 0 || fitState.sig !== sig) return; // not laid out (yet)
    if (fit.name < names.length - 1 && overflows(nameRef.current, nameFit.size * 0.5)) return setFit({ ...fit, name: fit.name + 1 });
    if (fit.bio < bios.length - 1 && bio && cols.clientHeight < MIN_COLS_H) return setFit({ ...fit, bio: fit.bio + 1 });
    // a list that would end in a lonely "+1 more": trade one bio line for the missing row
    const lonely = (col: HTMLElement, len: number) => fit.bio < bios.length - 1 && !!bio && rowsThatFit(col, len) === len - 1;
    const relax = () => setFit({ ...fit, bio: fit.bio + 1, achSize: 0, achN: null, nomSize: 0, nomN: null });
    const ach = achRef.current;
    if (fit.achN === null && ach && achievements.length) {
      const start = startCount(achievements.length);
      if (!overflows(ach)) return setFit({ ...fit, achN: start });
      if (fit.achSize < ACH_SIZES.length - 1) return setFit({ ...fit, achSize: fit.achSize + 1 });
      if (lonely(ach, achievements.length)) return relax();
      return setFit({ ...fit, achN: Math.max(1, Math.min(start, rowsThatFit(ach, achievements.length))) });
    }
    const nom = nomRef.current;
    if (fit.nomN === null && nom && noms.length) {
      const start = startCount(noms.length);
      if (!overflows(nom)) return setFit({ ...fit, nomN: start });
      if (fit.nomSize < NOM_SIZES.length - 1) return setFit({ ...fit, nomSize: fit.nomSize + 1 });
      if (lonely(nom, noms.length)) return relax();
      return setFit({ ...fit, nomN: Math.max(1, Math.min(start, rowsThatFit(nom, noms.length))) });
    }
  });

  // web fonts that finish loading after the first layout change every measurement: refit once
  React.useEffect(() => {
    const fonts = typeof document !== 'undefined' ? document.fonts : undefined;
    if (!fonts || fonts.status === 'loaded') return;
    let alive = true;
    fonts.ready.then(() => alive && setFit((f) => initFit(f.sig)));
    return () => {
      alive = false;
    };
  }, []);

  const achShown = achievements.slice(0, fit.achN ?? startCount(achievements.length));
  const achMore = achievements.length - achShown.length;
  const nomShown = noms.slice(0, fit.nomN ?? startCount(noms.length));
  const nomMore = noms.length - nomShown.length;

  const numSize = tier(num.length, [[1, 236], [2, 214], [3, 160]], 120);
  const posSize = tier(pos.length, [[8, 46], [12, 38], [18, 31]], 26);

  return (
    <StoryShell ctx={ctx} section="nominees" background="spotlight" beams className="nm-profile" decor={<HaloRings />}>
      {/* ---------- hero: stats rail + arched portrait ---------- */}
      <div className="nm-p-hero">
        <div className="nm-p-rail">
          <div className="nm-p-label anim-fade" style={d(100)}>Shirt No.</div>
          {num ? (
            <div className="nm-p-num gold-text anim-zoom" style={{ ...d(160), fontSize: numSize }}>
              {num}
            </div>
          ) : (
            <div className="nm-p-num nm-p-num--empty anim-zoom" style={d(160)}>
              #<span>—</span>
              <small>Number TBA</small>
            </div>
          )}
          <div className="nm-p-rule anim-fade" style={d(240)} />
          <div className="nm-p-label anim-fade" style={d(280)}>Position</div>
          {pos ? (
            <div className="nm-p-pos anim-in" style={{ ...d(320), fontSize: posSize }}>
              {pos}
            </div>
          ) : (
            <div className="nm-p-pos nm-p-pos--empty anim-in" style={d(320)}>
              Position TBA
            </div>
          )}
          <div className="nm-p-rule anim-fade" style={d(380)} />
          <div className="nm-p-label anim-fade" style={d(420)}>Status</div>
          <div className="nm-p-status anim-in" style={d(460)}>
            Official Nominee
            <small>Class of 2026</small>
          </div>
        </div>

        <div className="nm-p-portrait anim-zoom" style={d(60)}>
          <div className="nm-p-arch">
            <PlayerPhoto player={player} className="nm-p-photo" initialsSize={190} />
            <div className="nm-p-shade" />
            <div className="nm-p-tag">
              <span>Romantic Career · 2022 — 2026</span>
            </div>
          </div>
          <NomineeSeal className="nm-p-seal" size={160} />
        </div>
      </div>

      {/* ---------- identity ---------- */}
      <div className="nm-p-id">
        <div className="nm-p-nick anim-in" style={d(420)}>
          {nick ? <span className="nm-p-nick-v">“{nick}”</span> : <span className="ph">Nickname TBA</span>}
        </div>
        <div
          ref={nameRef}
          className={`nm-p-name display anim-in ${name ? 'gold-text' : 'ph'}`}
          style={{ ...d(500), fontSize: nameFit.size, WebkitLineClamp: nameFit.lines }}
        >
          {name || 'Player name TBA'}
        </div>
      </div>

      {/* ---------- scouting report ---------- */}
      <div className="nm-p-bio anim-in" style={d(620)}>
        <div className="nm-p-head">
          <span>Scouting Report</span>
          <i />
        </div>
        {bio ? (
          <p className="nm-p-bio-text" style={{ fontSize: bioFit.size, WebkitLineClamp: bioFit.lines }}>
            {bio}
          </p>
        ) : (
          <p className="nm-p-bio-text nm-p-bio-text--empty">Biography coming soon. The scouting department is still taking notes.</p>
        )}
      </div>

      {/* ---------- achievements + nominations ---------- */}
      <div className="nm-p-cols" ref={colsRef}>
        <section className="nm-p-col anim-in" style={d(740)} ref={achRef}>
          {achShown.length > 0 && achShown.length <= 3 && !achMore && <CabinetIcon kind="trophy" className="nm-p-wm" />}
          <div className="nm-p-col-head">
            <span>Trophy Cabinet</span>
            <b>{achievements.length ? pad2(achievements.length) : '—'}</b>
          </div>
          {achShown.length ? (
            <div className="nm-p-list nm-p-ach" style={{ fontSize: ACH_SIZES[fit.achSize] }}>
              {achShown.map((a, i) => (
                <React.Fragment key={i}>
                  {i > 0 && <i className="nm-p-gap" />}
                  <div className="nm-p-row">
                    <span className="nm-p-ach-n">{pad2(i + 1)}</span>
                    <span className="nm-p-ach-t">{a}</span>
                  </div>
                </React.Fragment>
              ))}
            </div>
          ) : (
            <div className="nm-p-empty">
              <CabinetIcon kind="trophy" />
              <span>Achievements</span>
              <span>to be announced</span>
            </div>
          )}
          {achMore > 0 && <div className="nm-p-more">+{achMore} more</div>}
        </section>

        <section className="nm-p-col nm-p-col--noms anim-in" style={d(840)} ref={nomRef}>
          {nomShown.length > 0 && nomShown.length <= 3 && !nomMore && <CabinetIcon kind="ballon" className="nm-p-wm" />}
          <div className="nm-p-col-head">
            <span>Nominated For</span>
            <b>{noms.length ? pad2(noms.length) : '—'}</b>
          </div>
          {nomShown.length ? (
            <div className={`nm-p-list nm-p-noms nm-p-noms--${NOM_SIZES[fit.nomSize]}`}>
              {nomShown.map((a, i) => (
                <React.Fragment key={a.id}>
                  {i > 0 && <i className="nm-p-gap" />}
                  <div className={`nm-p-row ${a.group === 'main' ? 'is-main' : ''}`}>
                    <AwardMark main={a.group === 'main'} />
                    <span className="nm-p-nom-t">
                      <b>{clean(a.name) || 'Award TBA'}</b>
                      {clean(a.subtitle) && <small>{a.subtitle}</small>}
                    </span>
                  </div>
                </React.Fragment>
              ))}
            </div>
          ) : (
            <div className="nm-p-empty">
              <CabinetIcon kind="ballon" />
              <span>No nominations</span>
              <span>announced yet</span>
            </div>
          )}
          {nomMore > 0 && <div className="nm-p-more">+{nomMore} more</div>}
        </section>
      </div>
    </StoryShell>
  );
}
