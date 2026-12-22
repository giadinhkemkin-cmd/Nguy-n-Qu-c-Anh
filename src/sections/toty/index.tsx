import type { CSSProperties } from 'react';
import type { Content, Player, TotySlot } from '../../types';
import type { StoryCtx, StoryDef } from '../../stories/types';
import { isLandscape } from '../../stories/types';
import { StoryShell, PlayerPhoto, Ph, Silhouette, isEmpty, d } from '../../components/story';
import { StadiumPitch, FlatPitch } from './pitch';
import { formationText, positionLabel, totyPositions, type TotyPosition } from './formation';
import { markerSpots } from './layout';
import './toty.css';

/* ============================================================================
 * PAGE 5 — TEAM OF THE YEAR · The Ultimate Seven
 * One story. Portrait: a floodlit stadium seen from behind the goal, the
 * keeper at the bottom and the attack at the top. Landscape: the title panel
 * on the left and a flat pitch on the right (keeper left, attack right).
 * The formation (content.totyFormation) decides where the seven golden
 * markers stand; each shows the player's photo (or initials), shirt number,
 * name, nickname and position label (content.totyLabels or the default).
 * Empty slots show a dashed "To Be Announced" marker.
 * ========================================================================== */

/** Inner text width of a name plate at --pw 286 (padding 12, border 1.5). */
const PLATE_INNER = 259;

/** Name size (px, before marker scale) from total length and longest word, so names fit instead of being cut. */
function nameSize(name: string): number {
  const n = name.length;
  const word = Math.max(1, ...name.split(/\s+/).map((w) => w.length));
  const byLen = n <= 9 ? 38 : n <= 11 ? 34 : n <= 13 ? 31 : n <= 15 ? 28 : n <= 19 ? 25 : n <= 26 ? 22 : n <= 34 ? 20 : 18;
  const byWord = Math.floor(PLATE_INNER / (0.62 * word)); // a single word must fit on one line
  return Math.max(18, Math.min(byLen, byWord));
}

/** Position label size (px at marker scale 1): one line when it fits, else it may wrap to two. */
function posSize(label: string, fs: number): { size: number; wrap: boolean } {
  const want = 20 / fs; // counter-scaled so small markers stay legible
  const em = 0.84; // Cinzel 700 caps + .1em tracking, per character
  const fit = PLATE_INNER / (Math.max(1, label.length) * em);
  if (fit >= want) return { size: want, wrap: false };
  if (fit >= want * 0.8) return { size: fit, wrap: false };
  // two lines, sized from the longest word (a word never breaks unless it alone is too long)
  const word = Math.max(1, ...label.split(/[\s-]+/).map((w) => w.length));
  return { size: Math.max(15, Math.min(want, PLATE_INNER / (word * em))), wrap: true };
}

const NICK_PX: Record<string, number> = { l: 25, m: 23, s: 21, xs: 20 };
const nickTier = (nick: string) => (nick.length <= 18 ? 'l' : nick.length <= 28 ? 'm' : nick.length <= 40 ? 's' : 'xs');
const lines = (chars: number, em: number, px: number) => Math.max(1, Math.ceil((chars * em * px) / PLATE_INNER));

/** Estimated height (px, scale 1) of the name + nickname block. */
function idHeight(player: Player | undefined, fs: number): number {
  if (!player) return 30;
  const name = player.name?.trim() ?? '';
  const nick = player.nickname?.trim() ?? '';
  const ns = name ? nameSize(name) : 30;
  let h = lines(name.length || 8, 0.58, ns) * ns * 1.08;
  if (nick) {
    const px = NICK_PX[nickTier(nick)] / fs;
    h += 3 + lines(nick.length + 2, 0.52, px) * px * 1.2;
  }
  return h;
}

/** Estimated plate height (px, scale 1): padding + identity (or its twin's) + position label. */
function plateHeight(player: Player | undefined, twin: Player | 'none' | undefined, label: string, fs: number): number {
  const ps = posSize(label.toUpperCase(), fs);
  const posH = 15 + (ps.wrap ? Math.max(2, lines(label.length, 0.84, ps.size)) * ps.size * 1.14 : ps.size * 1.2);
  const id = Math.max(idHeight(player, fs), twin && twin !== 'none' ? idHeight(twin, fs) : 0);
  return 26 + id + posH + 14;
}

function titleTier(t: string): string {
  const n = t.length;
  if (n <= 18) return 'l';
  if (n <= 28) return 'm';
  if (n <= 44) return 's';
  return 'xs';
}

function PlateId({ player }: { player?: Player }) {
  if (!player) return <div className="toty-mk__name toty-mk__name--tba">To Be Announced</div>;
  const name = player.name?.trim() ?? '';
  const nick = player.nickname?.trim() ?? '';
  return (
    <>
      <div className="toty-mk__name" style={{ fontSize: name ? nameSize(name) : 30 }}>
        <Ph value={name} fallback="Name TBA" />
      </div>
      {nick && <div className={`toty-mk__nick toty-mk__nick--${nickTier(nick)}`}>“{nick}”</div>}
    </>
  );
}

interface MarkerProps {
  pos: TotyPosition;
  label: string;
  player?: Player;
  /** mirrored partner (same line, other side): an invisible copy of its text keeps both plates the same height */
  twin?: Player | 'none';
  spot: { x: number; y: number; s: number };
  delay: number;
}

function Marker({ pos, label, player, twin, spot, delay }: MarkerProps) {
  const filled = !!player;
  // Small text is counter-scaled by --fs so it stays legible, but never more than ×1.25.
  const fs = Math.max(spot.s, 0.8);
  const ps = posSize(label.toUpperCase(), fs);
  const style: CSSProperties & Record<string, string | number> = {
    left: Math.round(spot.x),
    top: Math.round(spot.y),
    transform: `translate(-50%, -100%) scale(${spot.s.toFixed(3)})`,
    zIndex: Math.round(spot.y),
    '--s': fs,
  };
  return (
    <div className={`toty-mk ${filled ? 'toty-mk--on' : 'toty-mk--tba'}`} data-slot={pos.slot} style={style}>
      <div className="toty-mk__in anim-zoom" style={d(delay)}>
        <div className="toty-mk__ring">
          {filled ? (
            <PlayerPhoto player={player} className="toty-mk__photo" initialsSize={54} />
          ) : (
            <div className="toty-mk__tba">
              <Silhouette />
            </div>
          )}
          {pos.short && <span className="toty-mk__code">{pos.short}</span>}
          {filled && (
            <span className={`toty-mk__num ${isEmpty(player.number) ? 'is-empty' : ''}`}>
              {isEmpty(player.number) ? '#' : player.number.trim().slice(0, 3)}
            </span>
          )}
        </div>
        <div className="toty-mk__plate">
          <div className="toty-mk__id">
            <div className="toty-mk__idv">
              <PlateId player={player} />
            </div>
            {twin !== undefined && twin !== 'none' && (
              <div className="toty-mk__idv toty-mk__ghost" aria-hidden>
                <PlateId player={twin} />
              </div>
            )}
          </div>
          <div className={`toty-mk__pos ${ps.wrap ? 'is-wrap' : ''}`} style={{ fontSize: Math.round(ps.size * 10) / 10 }}>
            {label}
          </div>
        </div>
        <div className="toty-mk__spot" />
      </div>
    </div>
  );
}

function TotyStory({ ctx }: { ctx: StoryCtx }) {
  const c = ctx.content;
  const land = isLandscape(ctx);
  const byId = new Map(c.players.map((p) => [p.id, p]));
  const title = (c.totyTitle ?? '').trim();
  const positions = totyPositions(c.totyFormation);
  const playerAt = (slot: TotySlot) => {
    const id = c.toty?.[slot];
    return id ? byId.get(id) : undefined;
  };
  const filledIds = positions.map((p) => playerAt(p.slot)?.id).filter(Boolean);
  const picked = new Set(filledIds).size; // distinct players, not filled slots
  const hasDuplicate = filledIds.length !== picked;
  const twinOf = (p: TotyPosition): Player | 'none' | undefined => {
    if (p.count < 2 || p.index === (p.count - 1) / 2) return 'none';
    const mate = positions.find((q) => q.line === p.line && q.index === p.count - 1 - p.index);
    return mate ? playerAt(mate.slot) : 'none';
  };
  const plateH = Object.fromEntries(positions.map((p) => [p.slot, plateHeight(playerAt(p.slot), twinOf(p), positionLabel(c, p), 0.8)]));
  const spots = markerSpots(c.totyFormation, ctx.orientation, plateH);
  const status = picked === 7 ? 'Squad confirmed' : picked === 0 ? 'Selection pending' : hasDuplicate ? 'One star, two shirts' : 'Selection in progress';

  const chips = (
    <>
      <div className="toty-chip toty-chip--l anim-fade" style={d(1700)}>
        <small>Formation</small>
        <b>{formationText(c.totyFormation)}</b>
        <span>+ Goalkeeper</span>
      </div>
      <div className="toty-chip toty-chip--r anim-fade" style={d(1800)}>
        <small>Line-up</small>
        <b>
          {picked}
          <em>/7</em>
        </b>
        <span>{status}</span>
      </div>
    </>
  );

  return (
    <StoryShell
      ctx={ctx}
      section="toty"
      background="none"
      safe={false}
      className="toty-story"
      decor={<div className="toty-bg anim-fade">{land ? <FlatPitch /> : <StadiumPitch />}</div>}
    >
      <div className="toty-head">
        <div className="toty-kicker anim-in" style={d(100)}>
          <i />
          {land ? (
            <span>
              Official Selection
              <br />
              Seasons 2022–2026
            </span>
          ) : (
            'Official Selection · Seasons 2022–2026'
          )}
          {!land && <i />}
        </div>
        <h1 className="toty-title display gold-text anim-in" style={d(220)}>
          {land ? (
            <>
              Team of
              <br />
              the Year
            </>
          ) : (
            'Team of the Year'
          )}
        </h1>
        <div className={`toty-sub toty-sub--${titleTier(title || 'The Ultimate Seven')} anim-in`} style={d(360)}>
          <span className="toty-sub__rule" />
          <Ph value={title} fallback="The Ultimate Seven" className="toty-sub__t" />
          <span className="toty-sub__rule" />
        </div>
        {land && <div className="toty-chips">{chips}</div>}
      </div>

      <div className="toty-field">
        {positions.map((p, i) => (
          <Marker key={p.slot} pos={p} label={positionLabel(c, p)} player={playerAt(p.slot)} twin={twinOf(p)} spot={spots[p.slot]} delay={600 + i * 140} />
        ))}
        {!land && chips}
      </div>
    </StoryShell>
  );
}

export function totyStories(_content: Content): StoryDef[] {
  return [
    {
      id: 'toty',
      section: 'toty',
      title: 'Team of the Year',
      render: (ctx) => <TotyStory ctx={ctx} />,
    },
  ];
}
