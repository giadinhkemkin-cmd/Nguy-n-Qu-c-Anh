import type { StoryCtx } from '../../stories/types';
import type { Player } from '../../types';
import { StoryShell, d } from '../../components/story';
import type { SeasonId, StatDef } from '../../types';
import { fmt, leaderPages, meaningfulLeader, seasonLeader, statHasData, type Leader } from './compute';
import { Avatar, AwaitSeal, StTitle, shortName, splitRange, tier } from './parts';

// minmax(0,1fr): a wide number must never widen its column (cards/lanes/bars stay aligned)
const COLS = '196px repeat(4, minmax(0, 1fr))';

/** Who leads (only a meaningful lead, value > 0); names shortened to fit a season column. */
function leaderName(l: Leader | null, players: Player[]): { text: string; tie: boolean; player?: Player } | null {
  if (!l || l.value <= 0) return null;
  if (l.tie) return { text: `${l.playerIds.length}-way tie`, tie: true };
  const p = players.find((x) => x.id === l.playerIds[0]);
  return p ? { text: shortName(p.name), tie: false, player: p } : null;
}

/** One season-leader cell: the leading value and who holds it (ties / zero / not entered handled). */
function LeaderCell({ ctx, def, seasonId, quiet, compact }: { ctx: StoryCtx; def: StatDef; seasonId: SeasonId; quiet?: boolean; compact?: boolean }) {
  const c = ctx.content;
  const l = seasonLeader(c, seasonId, def.id);
  const ml = meaningfulLeader(l);
  const ln = leaderName(ml, c.players);
  if (!l) {
    return (
      <div className="st-sl__c is-null">
        <b>{quiet ? '' : '—'}</b>
      </div>
    );
  }
  if (!ml || !ln) {
    return (
      <div className="st-sl__c is-zero">
        <b>{fmt(l.value)}</b>
        <span className="st-sl__who">
          <span>No leader</span>
        </span>
      </div>
    );
  }
  const s = fmt(ml.value);
  return (
    <div className={`st-sl__c ${compact ? 'is-compact' : ''}`}>
      <b className="gold-text" style={{ fontSize: tier(s.length + (def.unit ? 1 : 0), compact ? [[3, 44], [4, 40], [5, 36]] : [[3, 52], [4, 46], [5, 40]], 32) }}>
        {s}
        {def.unit && <small>{def.unit}</small>}
      </b>
      <span className="st-sl__who">
        {ln.player ? Math.max(...ln.text.split(/\s+/).map((w) => w.length)) <= 7 && <Avatar player={ln.player} size={40} /> : <span className="st-sb__tie">=</span>}
        <span className="st-sl__n" style={{ fontSize: tier(ln.text.length, [[9, 22], [13, 21]], 20) }}>
          {ln.text}
        </span>
      </span>
    </div>
  );
}

/**
 * Season Leaders — every stat (custom ones included), season by season, with
 * the leading player of each season. Split over as many pages as needed.
 */
export function LeadersStory({ ctx, page }: { ctx: StoryCtx; page: number }) {
  const c = ctx.content;
  const rows = leaderPages(c.statDefs)[page] ?? [];
  const seasons = c.seasons;
  const any = rows.some((def) => statHasData(c, def.id));
  // rows share the page height; capped so a short last page (e.g. 4 rows) still reads as a full table
  const rowH = Math.min(230, Math.floor(960 / Math.max(rows.length, 1)));
  // the "Awaiting data" seal sits on the middle of the rows: no stray dashes peeking out beside it
  const underSeal = (ri: number) => !any && (rows.length % 2 ? ri === (rows.length - 1) / 2 : ri === rows.length / 2 - 1 || ri === rows.length / 2);

  return (
    <StoryShell ctx={ctx} section="stats" background="velvet" beams>
      <StTitle kicker={`Head to Head · Season Leaders${page ? ` · Part ${page + 1}` : ''}`} title="Leaders" italic="of every season" />

      <div className="st-sb st-sl anim-fade" style={d(300)}>
        <div className="st-sb__lanes" style={{ gridTemplateColumns: COLS }}>
          <span />
          {seasons.map((s) => (
            <i key={s.id} />
          ))}
        </div>

        <div className="st-sb__grid st-sl__head" style={{ gridTemplateColumns: COLS }}>
          <div className="st-sb__cap">
            <span className="st-sb__capk">Statistic</span>
            <span className="st-sb__capt">Highest value each season</span>
          </div>
          {seasons.map((s, i) => {
            const [a, b] = splitRange(s.range);
            return (
              <div className="st-sl__season anim-in" key={s.id} style={d(380 + i * 90)}>
                <div className="st-sb__sn">Season {i + 1}</div>
                <div className="st-sb__sr">
                  {a}
                  {b && <br />}
                  {b && `– ${b}`}
                </div>
              </div>
            );
          })}
        </div>

        <div className="st-sl__body">
          {rows.map((def, ri) => (
            <div className="st-sb__grid st-sl__row anim-in" key={def.id} style={{ gridTemplateColumns: COLS, height: rowH, ...d(700 + ri * 90) }}>
              <div className="st-sb__lst">
                <span style={{ fontSize: tier(def.label.length, [[14, 30], [24, 26]], 22) }}>{def.label}</span>
              </div>
              {seasons.map((s) => (
                <LeaderCell ctx={ctx} def={def} seasonId={s.id} key={s.id} quiet={underSeal(ri)} compact={rowH < 140} />
              ))}
            </div>
          ))}
          {!any && rows.length > 0 && <AwaitSeal className="st-sb__await" title="Awaiting data" sub="Season leaders appear here once entered" />}
        </div>
      </div>

      <div className="st-legend anim-fade" style={d(1200)}>
        <span>
          <span className="st-sb__tie st-sl__legtie">=</span> Shared lead
        </span>
        <span>
          <i className="st-legend__dash">—</i> Not yet entered
        </span>
      </div>
    </StoryShell>
  );
}
