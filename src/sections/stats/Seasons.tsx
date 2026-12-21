import type { StoryCtx } from '../../stories/types';
import type { Player } from '../../types';
import { StoryShell, d } from '../../components/story';
import type { SeasonId, StatDef } from '../../types';
import { fmt, hasAnyStats, isLeader, leagueTotal, maxSeasonValue, meaningfulLeader, seasonLeader, seasonSplit, statHasData, statValue, type Leader } from './compute';
import { Avatar, AwaitSeal, Star, StTitle, shortName, splitRange, tier } from './parts';

// minmax(0,1fr): a wide number must never widen its column (cards/lanes/bars stay aligned)
const COLS = '196px repeat(4, minmax(0, 1fr))';

/** Who leads (only a meaningful lead, value > 0); names shortened to fit a season column. */
function leaderName(l: Leader | null, players: Player[]): { text: string; tie: boolean; player?: Player } | null {
  if (!l || l.value <= 0) return null;
  if (l.tie) return { text: `${l.playerIds.length}-way tie`, tie: true };
  const p = players.find((x) => x.id === l.playerIds[0]);
  return p ? { text: shortName(p.name), tie: false, player: p } : null;
}

export function SeasonsStory({ ctx }: { ctx: StoryCtx }) {
  const c = ctx.content;
  const { main: goalDef, others } = seasonSplit(c.statDefs);
  const isGoals = goalDef?.id === 'goals';
  const isMax = goalDef?.aggregate === 'max';
  const statShort = goalDef ? goalDef.short || goalDef.label : 'Goals';
  const leaderWord = isGoals ? 'Top scorer' : 'Season leader';
  const any = hasAnyStats(c);
  const goalsAny = goalDef ? statHasData(c, goalDef.id) : false;
  const maxGoal = goalDef ? maxSeasonValue(c, goalDef.id) ?? 0 : 0;
  const seasons = c.seasons;
  const n = c.players.length || 1;
  const rowH = Math.min(62, Math.floor(440 / n));

  return (
    <StoryShell ctx={ctx} section="stats" background="velvet" beams>
      <StTitle kicker="Head to Head · Four Seasons Compared" title="Season" italic="by Season" />

      <div className="st-sb anim-fade" style={d(300)}>
        {/* season lanes behind everything */}
        <div className="st-sb__lanes" style={{ gridTemplateColumns: COLS }}>
          <span />
          {seasons.map((s) => (
            <i key={s.id} />
          ))}
        </div>

        {/* A — season cards */}
        <div className="st-sb__grid st-sb__cards" style={{ gridTemplateColumns: COLS }}>
          <div className="st-sb__cap">
            <span className="st-sb__capk">The Seasons</span>
            <span className="st-sb__capt">
              {isMax ? `League record ${statShort.toLowerCase()}` : `League ${statShort.toLowerCase()}`} &amp; {leaderWord.toLowerCase()}
            </span>
          </div>
          {seasons.map((s, i) => {
            const [a, b] = splitRange(s.range);
            const total = goalDef ? leagueTotal(c, goalDef, s.id) : null;
            const sl = goalDef ? seasonLeader(c, s.id, goalDef.id) : null;
            const ln = leaderName(sl, c.players);
            const ts = fmt(total);
            return (
              <div className="st-sb__card anim-in" key={s.id} style={d(380 + i * 90)}>
                <div className="st-sb__sn">Season {i + 1}</div>
                <div className="st-sb__sr">
                  {a}
                  {b && <br />}
                  {b && `– ${b}`}
                </div>
                <div className={`st-sb__big ${total === null ? 'is-null' : 'gold-text'}`} style={{ fontSize: total === null ? 56 : tier(ts.length, [[2, 76], [3, 66], [4, 54], [5, 44]], 36) }}>
                  {ts}
                </div>
                <div className="st-sb__bigl">{isMax ? 'League record' : statShort.length <= 7 ? `League ${statShort}` : 'League total'}</div>
                <div className="st-sb__lead">
                  {ln ? (
                    <>
                      {/* a long single word needs the whole column: drop the avatar rather than break the word */}
                      {ln.player ? (
                        Math.max(...ln.text.split(/\s+/).map((w) => w.length)) <= 7 && <Avatar player={ln.player} size={40} />
                      ) : (
                        <span className="st-sb__tie">=</span>
                      )}
                      <span className="st-sb__ln" style={{ fontSize: tier(ln.text.length, [[9, 23], [12, 22]], 21) }}>{ln.text}</span>
                    </>
                  ) : (
                    <span className="st-sb__none">{sl ? 'No leader yet' : `${leaderWord} —`}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* B — goals by player, season by season */}
        <div className="st-sb__sec">
          <span className="st-sb__seck">{goalDef ? goalDef.label : 'Goals'} · Player by Season</span>
          <span className="st-sb__secl">
            <Star size={17} /> {isGoals ? 'Season top scorer' : 'Season leader'}
          </span>
        </div>
        <div className="st-sb__bars">
          {c.players.map((p, pi) => (
            <div className="st-sb__grid st-sb__brow" key={p.id} style={{ gridTemplateColumns: COLS, height: rowH }}>
              <div className="st-sb__pl">
                <Avatar player={p} size={Math.min(44, rowH - 14)} />
                <span style={{ fontSize: tier(p.name.length, [[11, 22], [14, 21]], 20) }}>{p.name}</span>
              </div>
              {seasons.map((s, si) => {
                const v = goalDef ? statValue(c, p.id, s.id, goalDef.id) : null;
                const lead = goalDef ? isLeader(seasonLeader(c, s.id, goalDef.id), p.id) : false;
                const w = v === null || maxGoal <= 0 ? 0 : Math.max(v > 0 ? 4 : 0, (v / maxGoal) * 100);
                return (
                  <div className={`st-sb__cell ${lead ? 'is-lead' : ''} ${v === null ? 'is-null' : ''}`} key={s.id}>
                    <div className="st-sb__val">
                      <span>{fmt(v)}</span>
                      {lead && <Star size={17} />}
                    </div>
                    <div className="st-sb__track">
                      {v !== null && <i className="st-grow-x" style={{ width: `${w}%`, ...d(700 + pi * 60 + si * 40) }} />}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
          {!goalsAny && <AwaitSeal className="st-sb__await" title="Awaiting data" sub={`Season ${statShort.toLowerCase()} appear here once entered`} />}
        </div>

        {/* C — season leaders for other key stats */}
        <div className="st-sb__sec">
          <span className="st-sb__seck">Season Leaders</span>
          <span className="st-sb__secl">{any ? 'Highest value each season' : 'No figures entered yet'}</span>
        </div>
        {others.map((def, ri) => (
          <div className="st-sb__grid st-sb__lrow anim-in" key={def.id} style={{ gridTemplateColumns: COLS, ...d(900 + ri * 90) }}>
            <div className="st-sb__lst">
              <span style={{ fontSize: tier(def.label.length, [[14, 26], [24, 23]], 20) }}>{def.label}</span>
              {def.unit && <small>{def.unit}</small>}
            </div>
            {seasons.map((s) => {
              const l = seasonLeader(c, s.id, def.id);
              const ml = meaningfulLeader(l);
              const ln = leaderName(ml, c.players);
              return (
                <div className={`st-sb__lc ${l ? '' : 'is-null'} ${l && !ml ? 'is-zero' : ''}`} key={s.id}>
                  {ml && ln ? (
                    <>
                      <b className="gold-text">{fmt(ml.value)}</b>
                      <span style={{ fontSize: tier(ln.text.length, [[10, 22], [13, 21]], 20) }}>{ln.text}</span>
                    </>
                  ) : l ? (
                    <>
                      <b>{fmt(l.value)}</b>
                      <span>No leader</span>
                    </>
                  ) : (
                    <b>—</b>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </StoryShell>
  );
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
 * Season Leaders — every stat that is not compared on the Season-by-Season
 * page (situationships, failed transfers, injuries, comebacks and all custom
 * stats), season by season, with the leading player of each season.
 */
export function LeadersStory({ ctx, page }: { ctx: StoryCtx; page: number }) {
  const c = ctx.content;
  const rows = seasonSplit(c.statDefs).rest[page] ?? [];
  const seasons = c.seasons;
  const any = rows.some((def) => statHasData(c, def.id));
  const rowH = Math.min(184, Math.floor(960 / Math.max(rows.length, 1)));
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
