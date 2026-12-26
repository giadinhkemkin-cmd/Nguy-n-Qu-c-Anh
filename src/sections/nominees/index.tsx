import React from 'react';
import type { Content, Player, StatDef } from '../../types';
import type { StoryCtx, StoryDef } from '../../stories/types';
import { isLandscape } from '../../stories/types';
import { StoryShell, PlayerPhoto, Ph, d } from '../../components/story';
import { numericValue, statDefById, statText } from '../../lib/content';
import { columnInfo, fmtValue } from '../stats/compute';
import { oswaldLines, oswaldW } from '../stats/parts';
import { HaloRings, NomineeSeal, PitchLines, clean, cleanNick, cleanNumber, tier } from './parts';
import './nominees.css';

/* ============================================================================
 * PAGE 3 — NOMINEES | Meet the Players
 *   nominees-lineup      matchday squad-announcement poster (all seven)
 *   nominee-<playerId>   one premium player card per player: photo, shirt
 *                        number, position, nickname, name, bio and the career
 *                        statistics (Total Goals, Transfers, Assists, Total
 *                        Injury Days; the same values as the PAGE 4 table)
 * Both orientations (portrait 1080×1920, landscape 1920×1080).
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
    // guests close the section: introduced, not nominated
    ...(content.guests ?? []).map(
      (g): StoryDef => ({
        id: `nominee-${g.id}`,
        section: 'nominees',
        title: g.name || 'Special Guest',
        render: (ctx) => <Profile ctx={ctx} playerId={g.id} fallbackIndex={0} guest />,
      }),
    ),
  ];
}

/* ------------------------------------------------------------------ lineup */

function Lineup({ ctx }: { ctx: StoryCtx }) {
  const players = ctx.content.players;
  const land = isLandscape(ctx);
  // portrait: 7 players → 4 + 3 (generic: up to 4 in one row, else ceil(n/2) + rest, max 8 shown).
  // landscape: one row of up to 7.
  const shown = players.slice(0, land ? 7 : 8);
  const first = land || shown.length <= 4 ? shown.length : Math.ceil(shown.length / 2);
  const rows = [shown.slice(0, first), shown.slice(first)];
  const more = players.length - shown.length;
  const count = players.length;

  return (
    <StoryShell ctx={ctx} section="nominees" background="carpet" beams decor={<PitchLines landscape={land} />} className="nm-lineup">
      <div className="nm-l-head">
        <div className="nm-l-kicker anim-fade" style={d(0)}>
          <span className="nm-l-tick" /> Matchday Squad · Official Nominees <span className="nm-l-tick" />
        </div>
        <div className="nm-l-titlerow">
          <div className="nm-l-meet anim-in" style={d(120)}>Meet the</div>
          <div className="nm-l-title display gold-text anim-zoom" style={d(220)}>Players</div>
        </div>
        <div className="nm-l-subrow">
          <div className="nm-l-sub anim-in" style={d(380)}>
            {count === 7 ? 'Seven' : count} players <i>·</i> Four seasons <i>·</i> One golden ball
          </div>
          <div className="nm-l-range anim-fade" style={d(460)}>Sep 2022 — Dec 2026</div>
        </div>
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
        <span>
          {more > 0 ? `+${more} more · ` : ''}
          {land ? 'Next: the full player profiles' : 'Swipe for the full player profiles'}
        </span>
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

/* The player card, top-down in portrait (hero → identity → bio → career
 * statistics), side by side in landscape (arched photo | identity, shirt
 * number / position / status, bio, statistics). Text lengths vary, so a small
 * synchronous fit pass (useLayoutEffect, before paint, no timers) picks:
 *   1. the largest name size whose wrap fits its line budget,
 *   2. a bio clamp (then a smaller name) so the whole card fits the safe zone.
 * Every step only moves forward, so the pass always terminates. */

/** Stats on the player card, in this order (the admin's labels are used). */
const CARD_STATS = ['goals', 'transfers', 'injuryDays'];

const NAME_SIZES = [138, 124, 110, 96, 84, 72, 62, 54, 48];
const BIO_SIZES = [32, 30, 28, 26, 24, 22];

type NameCand = { size: number; lines: 1 | 2 };
type BioCand = { size: number; lines: number };

function nameCands(name: string, land: boolean): NameCand[] {
  const len = name.length;
  const base = land
    ? tier(len, [[12, 124], [16, 110], [20, 96], [26, 84]], 72)
    : tier(len, [[8, 138], [11, 124], [14, 110], [17, 96], [22, 84], [30, 72]], 62);
  const sizes = NAME_SIZES.slice(NAME_SIZES.indexOf(base));
  if (!/\s/.test(name)) return [...sizes.map((size) => ({ size, lines: 1 as const })), { size: 48, lines: 2 }];
  const oneMin = land ? 72 : 84;
  if (len <= 17 || land) return [...sizes.filter((x) => x >= oneMin).map((size) => ({ size, lines: 1 as const })), ...sizes.map((size) => ({ size, lines: 2 as const }))];
  return sizes.map((size) => ({ size, lines: 2 as const }));
}

function bioCands(bio: string, land: boolean): BioCand[] {
  const len = bio.length;
  const size = land ? tier(len, [[120, 30], [220, 28], [320, 26]], 24) : tier(len, [[90, 32], [170, 30], [260, 28], [360, 26]], 24);
  const breaks = (bio.match(/\n/g) ?? []).length; // each paragraph break costs up to one line
  const max = land ? 4 : 5;
  const lines = Math.min(max, tier(len, land ? [[120, 2], [240, 3]] : [[90, 2], [170, 3], [260, 4]], max) + breaks);
  const i = BIO_SIZES.indexOf(size);
  const out: BioCand[] = [{ size, lines }];
  for (let l = lines - 1, k = 1; l >= 2; l--, k++) out.push({ size: BIO_SIZES[Math.min(BIO_SIZES.length - 1, i + k)], lines: l });
  return out;
}

type Fit = { sig: string; name: number; bio: number };
const initFit = (sig: string): Fit => ({ sig, name: 0, bio: 0 });

/** True when content is taller than the box by more than `slack` px (glyph overhang of display type is not overflow). */
const overflows = (el: HTMLElement | null, slack = 1) => !!el && el.scrollHeight > el.clientHeight + slack;

/** Run `measure` with every entrance transform (anim-in translateY, anim-zoom
 *  scale) neutralised, so on-screen renders measure the same final layout as
 *  still renders. The override is an !important transform (it outranks the
 *  running animation without restarting it) and is removed before paint. */
function measureSettled<T>(root: HTMLElement, measure: () => T): T {
  root.classList.add('nm-fit-measure');
  try {
    return measure();
  } finally {
    root.classList.remove('nm-fit-measure');
  }
}

function Profile({ ctx, playerId, fallbackIndex, guest }: { ctx: StoryCtx; playerId: string; fallbackIndex: number; guest?: boolean }) {
  const { content } = ctx;
  const land = isLandscape(ctx);
  const roster = guest ? content.guests ?? [] : content.players;
  const idx = roster.findIndex((p) => p.id === playerId);
  const player = roster[idx] ?? (guest ? undefined : content.players[fallbackIndex]);
  const name = clean(player?.name);
  const nick = cleanNick(player?.nickname);
  const pos = clean(player?.position);
  const num = cleanNumber(player?.number);
  // paragraphs are kept (white-space: pre-line) but blank lines collapse to a single break
  const bio = clean(player?.bio).replace(/[ \t]*\n[\s]*/g, '\n');
  const defs = CARD_STATS.map((id) => statDefById(content, id)).filter((x): x is StatDef => !!x);

  const names = React.useMemo(() => nameCands(name || 'Player name TBA', land), [name, land]);
  const bios = React.useMemo(() => bioCands(bio, land), [bio, land]);
  const sig = JSON.stringify([name, bio, land, nick, pos, num]);

  const [fitState, setFit] = React.useState<Fit>(() => initFit(sig));
  const fit = fitState.sig === sig ? fitState : initFit(sig);
  if (fitState.sig !== sig) setFit(fit);

  const nameFit = names[Math.min(fit.name, names.length - 1)];
  const bioFit = bios[Math.min(fit.bio, bios.length - 1)];

  const nameRef = React.useRef<HTMLDivElement>(null);
  const bodyRef = React.useRef<HTMLDivElement>(null);

  React.useLayoutEffect(() => {
    const body = bodyRef.current;
    if (!body || body.offsetHeight === 0 || fitState.sig !== sig) return; // not laid out (yet)
    const canName = fit.name < names.length - 1;
    const [nameOver, bodyOver] = measureSettled(body, () => [overflows(nameRef.current, nameFit.size * 0.5), overflows(body, 2)]);
    if (canName && nameOver) return setFit({ ...fit, name: fit.name + 1 });
    if (bodyOver) {
      if (bio && fit.bio < bios.length - 1) return setFit({ ...fit, bio: fit.bio + 1 });
      if (canName) return setFit({ ...fit, name: fit.name + 1 });
    }
  });

  // web fonts that finish loading after the first layout change every measurement:
  // refit once, starting again from the largest candidates (so the pass can grow back)
  React.useEffect(() => {
    const fonts = typeof document !== 'undefined' ? document.fonts : undefined;
    if (!fonts || fonts.status === 'loaded') return;
    let alive = true;
    fonts.ready.then(() => alive && setFit((f) => initFit(f.sig)));
    return () => {
      alive = false;
    };
  }, []);

  const portrait = (
    <div className="nm-p-portrait anim-zoom" style={d(60)}>
      <div className="nm-p-arch">
        <PlayerPhoto player={player} className="nm-p-photo" initialsSize={190} />
        <div className="nm-p-shade" />
        <div className="nm-p-tag">
          <span>Career · 2022 — 2026</span>
        </div>
      </div>
      <NomineeSeal className="nm-p-seal" size={land ? 150 : 160} />
    </div>
  );

  const numSize = land ? tier(num.length, [[1, 104], [2, 96], [3, 76]], 60) : tier(num.length, [[1, 236], [2, 214], [3, 160]], 120);
  const posSize = land ? tier(pos.length, [[10, 44], [14, 38], [18, 32]], 27) : tier(pos.length, [[8, 46], [12, 38], [18, 31]], 26);

  const numberStat = (
    <div className="nm-p-stat nm-p-stat--num">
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
    </div>
  );
  const posStat = (
    <div className="nm-p-stat nm-p-stat--pos">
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
    </div>
  );
  const statusStat = (
    <div className="nm-p-stat nm-p-stat--status">
      <div className="nm-p-label anim-fade" style={d(420)}>Status</div>
      <div className="nm-p-status anim-in" style={d(460)}>
        {guest ? 'Special Guest' : 'Official Nominee'}
        <small>{guest ? 'Introducing' : 'Class of 2026'}</small>
      </div>
    </div>
  );

  const identity = (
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
  );

  const bioBlock = (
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
  );

  const statsCard = <CareerStats ctx={ctx} playerId={player?.id ?? playerId} defs={defs} />;

  if (land)
    return (
      <StoryShell ctx={ctx} section="nominees" background="spotlight" beams className="nm-profile nm-profile--land" decor={<HaloRings landscape />}>
        <div className="nm-pl">
          <div className="nm-pl-photo">{portrait}</div>
          <div className="nm-pl-main" ref={bodyRef}>
            {identity}
            <div className="nm-pl-meta">
              {numberStat}
              <i className="nm-pl-vr anim-fade" style={d(240)} />
              {posStat}
              <i className="nm-pl-vr anim-fade" style={d(380)} />
              {statusStat}
            </div>
            {bioBlock}
            {statsCard}
          </div>
        </div>
      </StoryShell>
    );

  return (
    <StoryShell ctx={ctx} section="nominees" background="spotlight" beams className="nm-profile" decor={<HaloRings />}>
      <div className="nm-p-body" ref={bodyRef}>
        {/* ---------- hero: identity rail + arched portrait ---------- */}
        <div className="nm-p-hero">
          <div className="nm-p-rail">
            {numberStat}
            <div className="nm-p-rule anim-fade" style={d(240)} />
            {posStat}
            <div className="nm-p-rule anim-fade" style={d(380)} />
            {statusStat}
          </div>
          {portrait}
        </div>
        {identity}
        {bioBlock}
        {statsCard}
      </div>
    </StoryShell>
  );
}

/* ------------------------------------------------------------ career stats */

/** Career statistics card: one tile per stat. Numbers in big gold figures,
 *  words ("No goal", "Too many") in condensed caps, as entered. */
function CareerStats({ ctx, playerId, defs }: { ctx: StoryCtx; playerId: string; defs: StatDef[] }) {
  const c = ctx.content;
  const land = isLandscape(ctx);
  const n = Math.max(1, defs.length);
  // inner width of one tile (card padding, gaps and tile padding taken out)
  const perRow = n; // one strip of tiles (4 by default) in both orientations
  const cardW = land ? 1096 : 900;
  const tileW = (cardW - 2 * 26 - (perRow - 1) * 14) / perRow - 2 * 16;
  const valH = land ? 96 : 104;
  const maxNum = land ? 96 : 104;
  const span = c.seasons.length ? `${c.seasons.length} seasons` : 'All seasons';

  return (
    <section className="nm-p-card anim-in" style={d(740)}>
      <div className="nm-p-col-head">
        <span>Career Statistics</span>
        <b>{span} · 2022 — 2026</b>
      </div>
      <div className={`nm-st-grid nm-st-grid--${perRow}`}>
        {defs.map((def, i) => {
          const t = statText(c, playerId, def.id);
          const isNum = t !== '' && numericValue(t) !== null;
          const label = def.label.trim() || def.short.trim() || 'Statistic';
          const lead = isNum && columnInfo(c, def).leaders.includes(playerId);
          let value: React.ReactNode;
          if (!t) value = <div className="nm-st-v nm-st-v--empty">—</div>;
          else if (isNum) {
            const s = fmtValue(t);
            const fs = Math.min(maxNum, Math.floor((tileW * 0.92) / Math.max(0.5, oswaldW(s, 1, -0.01, true))));
            value = (
              <div className="nm-st-v nm-st-v--num gold-text" style={{ fontSize: fs }}>
                {s}
              </div>
            );
          } else {
            const f = wordFit(t, tileW, valH, land);
            value = (
              <div className="nm-st-v nm-st-v--text" style={{ fontSize: f.fs, WebkitLineClamp: f.lines }}>
                {t}
              </div>
            );
          }
          const sub = !t ? 'To be announced' : isNum ? def.unit.trim() : '';
          return (
            <div className={`nm-st ${lead ? 'is-lead' : ''} ${t ? '' : 'is-empty'} anim-in`} key={def.id} style={d(820 + i * 90)}>
              <div className="nm-st-l">
                <span>{label}</span>
              </div>
              <div className="nm-st-box" style={{ height: valH }}>
                {value}
              </div>
              {lead && (
                <div className="nm-st-badge">
                  <i className="nm-st-star" aria-hidden />
                  Squad Leader
                </div>
              )}
              <div className="nm-st-sub">{sub || '\u00a0'}</div>
            </div>
          );
        })}
        {!defs.length && <div className="nm-st nm-st--none">Statistics to be announced</div>}
      </div>
    </section>
  );
}

const WORD_SIZES = [64, 58, 52, 46, 42, 38, 34, 30, 27, 24];

/** Largest size at which the words fit the tile in ≤ 3 lines. */
function wordFit(text: string, w: number, h: number, land: boolean): { fs: number; lines: number } {
  for (const fs of WORD_SIZES) {
    // semi-bold caps run a little wider than the Oswald 500 table: keep 12% air
    const lines = oswaldLines(text, fs, w * 0.88, 0.02);
    if (lines <= 3 && lines * fs * 1.04 <= h) return { fs, lines };
  }
  return { fs: WORD_SIZES[WORD_SIZES.length - 1], lines: 3 };
}
