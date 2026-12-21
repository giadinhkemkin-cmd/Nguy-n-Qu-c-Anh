import type { Content, Player, TotySlot } from '../../types';
import type { StoryCtx, StoryDef } from '../../stories/types';
import { StoryShell, PlayerPhoto, Ph, Silhouette, isEmpty, d } from '../../components/story';
import { TOTY_SLOTS } from '../../data/defaults';
import { StadiumPitch, SLOT_SPOTS } from './pitch';
import './toty.css';

/* ============================================================================
 * PAGE 5 — TEAM OF THE YEAR · The Ultimate Seven
 * One story: a floodlit stadium, a perspective pitch and seven golden markers
 * (GK · 2 defenders · CM · 2 wingers · CF). Empty slots show a dashed "TBA".
 * ========================================================================== */

/** Entrance order: from the keeper up to the striker. */
const ORDER: TotySlot[] = ['gk', 'defL', 'defR', 'cm', 'lw', 'rw', 'cf'];

/** Name size (px, before marker scale) from total length and longest word, so names fit instead of being cut. */
function nameSize(name: string): number {
  const n = name.length;
  const word = Math.max(1, ...name.split(/\s+/).map((w) => w.length));
  const byLen = n <= 9 ? 38 : n <= 11 ? 34 : n <= 13 ? 31 : n <= 15 ? 28 : n <= 19 ? 25 : n <= 26 ? 22 : n <= 34 ? 20 : 18;
  const byWord = Math.floor(PLATE_INNER / (0.62 * word)); // a single word must fit on one line
  return Math.max(18, Math.min(byLen, byWord));
}
/** Inner text width of a name plate, px. Keep in sync with .toty-mk__plate (width 286, padding 12, border 1.5). */
const PLATE_INNER = 259;

function titleTier(t: string): string {
  const n = t.length;
  if (n <= 18) return 'l';
  if (n <= 28) return 'm';
  if (n <= 44) return 's';
  return 'xs';
}

/** Mirrored pairs share one plate height (an invisible copy of the twin's text), so the formation stays symmetric. */
const TWIN: Partial<Record<TotySlot, TotySlot>> = { lw: 'rw', rw: 'lw', defL: 'defR', defR: 'defL' };

function PlateId({ player }: { player?: Player }) {
  if (!player) return <div className="toty-mk__name toty-mk__name--tba">To Be Announced</div>;
  const name = player.name?.trim() ?? '';
  const nick = player.nickname?.trim() ?? '';
  return (
    <>
      <div className="toty-mk__name" style={{ fontSize: name ? nameSize(name) : 30 }}>
        <Ph value={name} fallback="Name TBA" />
      </div>
      {nick && <div className={`toty-mk__nick toty-mk__nick--${nick.length <= 18 ? 'l' : nick.length <= 28 ? 'm' : nick.length <= 40 ? 's' : 'xs'}`}>“{nick}”</div>}
    </>
  );
}

function Marker({ slot, player, twin, delay }: { slot: TotySlot; player?: Player; twin?: Player | 'none'; delay: number }) {
  const meta = TOTY_SLOTS.find((s) => s.slot === slot)!;
  const spot = SLOT_SPOTS[slot];
  const { x, y } = spot;
  const filled = !!player;
  return (
    <div
      className={`toty-mk ${filled ? 'toty-mk--on' : 'toty-mk--tba'}`}
      data-slot={slot}
      style={{ left: Math.round(x), top: Math.round(y), transform: `translate(-50%, -100%) scale(${spot.s})`, ['--s' as string]: spot.s }}
    >
      <div className="toty-mk__in anim-zoom" style={d(delay)}>
        <div className="toty-mk__ring">
          {filled ? (
            <PlayerPhoto player={player} className="toty-mk__photo" initialsSize={54} />
          ) : (
            <div className="toty-mk__tba">
              <Silhouette />
            </div>
          )}
          <span className="toty-mk__code">{meta.short}</span>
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
            {twin !== 'none' && (
              <div className="toty-mk__idv toty-mk__ghost" aria-hidden>
                <PlateId player={twin} />
              </div>
            )}
          </div>
          <div className="toty-mk__pos">{meta.label}</div>
        </div>
        <div className="toty-mk__spot" />
      </div>
    </div>
  );
}

function TotyStory({ ctx }: { ctx: StoryCtx }) {
  const c = ctx.content;
  const byId = new Map(c.players.map((p) => [p.id, p]));
  const title = (c.totyTitle ?? '').trim();
  const playerAt = (slot: TotySlot) => {
    const id = c.toty?.[slot];
    return id ? byId.get(id) : undefined;
  };
  const filledIds = ORDER.map((s) => playerAt(s)?.id).filter(Boolean);
  const picked = new Set(filledIds).size; // distinct players, not filled slots
  const hasDuplicate = filledIds.length !== picked;

  return (
    <StoryShell ctx={ctx} section="toty" background="none" safe={false} decor={<div className="toty-bg anim-fade"><StadiumPitch /></div>}>
      <div className="toty-head">
        <div className="toty-kicker anim-in" style={d(100)}>
          <i />
          Official Selection · Seasons 2022–2026
          <i />
        </div>
        <h1 className="toty-title display gold-text anim-in" style={d(220)}>
          Team of the Year
        </h1>
        <div className={`toty-sub toty-sub--${titleTier(title || 'The Ultimate Seven')} anim-in`} style={d(360)}>
          <span className="toty-sub__rule" />
          <Ph value={title} fallback="The Ultimate Seven" className="toty-sub__t" />
          <span className="toty-sub__rule" />
        </div>
      </div>

      <div className="toty-field">
        {ORDER.map((slot, i) => {
          const twinSlot = TWIN[slot];
          return <Marker key={slot} slot={slot} player={playerAt(slot)} twin={twinSlot ? playerAt(twinSlot) : 'none'} delay={600 + i * 140} />;
        })}

        <div className="toty-chip toty-chip--l anim-fade" style={d(1700)}>
          <small>Formation</small>
          <b>2-1-3</b>
          <span>+ Goalkeeper</span>
        </div>
        <div className="toty-chip toty-chip--r anim-fade" style={d(1800)}>
          <small>Line-up</small>
          <b>
            {picked}
            <em>/7</em>
          </b>
          <span>{picked === 7 ? 'Squad confirmed' : picked === 0 ? 'Selection pending' : hasDuplicate ? 'One star, two shirts' : 'Selection in progress'}</span>
        </div>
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
