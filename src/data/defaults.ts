import type { Award, AwardResult, ClosingContent, Content, Player, Season, SeasonId, StatDef, TotySlot, TrophyKind, AwardGroup } from '../types';

/* ----------------------------------------------------------------------------
 * Default content. Everything here is editable in the admin dashboard.
 * Player facts, statistics, winners, team selection and messages are left
 * EMPTY on purpose — they are entered manually by the admin.
 * The copy below (taglines, award category descriptions, About text) is draft
 * editorial copy the admin can rewrite.
 * -------------------------------------------------------------------------- */

const PLAYER_NAMES = ['Nghia Pham', 'Long Nguyen', 'Trung Vu', 'Bao An', 'Teu Nguyen', 'Minh Nguyen', 'Thanh Ta'];

export const defaultPlayers = (): Player[] =>
  PLAYER_NAMES.map((name, i) => ({
    id: `p${i + 1}`,
    name,
    nickname: '',
    number: '',
    position: '',
    photo: '',
    photoX: 50,
    photoY: 30,
    photoZoom: 1,
    bio: '',
    achievements: [],
    nominations: [],
  }));

export const defaultSeasons = (): Season[] => [
  { id: 's1', label: 'Season 1', range: 'Sep 2022 – Aug 2023' },
  { id: 's2', label: 'Season 2', range: 'Sep 2023 – Aug 2024' },
  { id: 's3', label: 'Season 3', range: 'Sep 2024 – Aug 2025' },
  { id: 's4', label: 'Season 4', range: 'Sep 2025 – Dec 2026' },
];

export const defaultStatDefs = (): StatDef[] => [
  { id: 'goals', label: 'Total Goals', short: 'Goals', unit: '', kind: 'text', custom: false },
  { id: 'situation', label: 'Situation', short: 'Situation', unit: '', kind: 'inout', custom: false },
  { id: 'transfers', label: 'Transfers', short: 'Transfers', unit: '', kind: 'text', custom: false },
  { id: 'assists', label: 'Assists', short: 'Assists', unit: '', kind: 'text', custom: false },
  { id: 'injuryDays', label: 'Total Injury Days', short: 'Injury days', unit: 'days', kind: 'number', custom: false },
];

/** Built-in stats of content versions < 4 that no longer exist. The v4
 *  migration drops them (definition and values). */
export const REMOVED_STAT_IDS = ['official', 'loanSpells', 'failedTransfers', 'longestInjury', 'comebacks'];

const emptyPlacement = () => ({ playerId: null, note: '' });
export const SEASON_IDS: SeasonId[] = ['s1', 's2', 's3', 's4'];
export const emptyResult = (): AwardResult => ({ first: emptyPlacement(), second: emptyPlacement(), third: emptyPlacement(), revealed: false });
export const emptySeasonResults = (): Record<SeasonId, AwardResult> =>
  Object.fromEntries(SEASON_IDS.map((s) => [s, emptyResult()])) as Record<SeasonId, AwardResult>;

function award(id: string, name: string, subtitle: string, group: AwardGroup, trophy: TrophyKind, description: string): Award {
  return { id, name, subtitle, group, enabled: true, trophy, description, first: emptyPlacement(), second: emptyPlacement(), third: emptyPlacement(), revealed: false, seasons: emptySeasonResults() };
}

export const defaultClosing = (): ClosingContent => ({
  headline: 'Full Time',
  message:
    'Four seasons, seven players, one golden night. Thank you for every goal, every transfer, every injury and every comeback. The trophies are lifted, the stadium lights dim, and the stories carry on.',
  signoff: 'See you next season',
});

export const defaultAwards = (): Award[] => [
  // ---- Main awards: this order is the order they are crowned in every season
  award('socrates', 'Sócrates Award', 'Humanitarian Award', 'main', 'humanitarian',
    'For outstanding service to the squad beyond the ninety minutes: time given to teammates, quiet support off the pitch, the selfless work that never makes the highlights.'),
  award('cruyff', 'Johan Cruyff Trophy', 'Best Coach', 'main', 'coach',
    "For the tactician behind everyone else's results: the voice from the touchline whose game plans actually worked."),
  award('golden-boot', 'Golden Boot', 'Top Scorer', 'main', 'boot',
    'For the most goals scored in the season. Pure finishing, no excuses.'),
  award('ballon-dor', "Men's Ballon d'Or", 'The Golden Ball', 'main', 'ballon',
    'The highest honour of the night, crowned every season. For the player whose season was the most complete: goals, consistency, big-match moments and leadership.'),
  award('ballon-dor-women', "Women's Ballon d'Or", 'The Golden Ball', 'main', 'ballonWomen',
    "The highest honour of the women's game, crowned every season. For the season's most complete performer: goals, consistency, big-match moments and leadership."),
  // ---- Special awards
  award('longest-injury', 'Longest Injury', 'Out of Action', 'special', 'injury',
    'For the longest single spell on the sidelines. Rehab is a process.'),
  award('puskas', 'Goal of the Year', 'Puskás Award', 'special', 'goal',
    'For the single most spectacular goal of the four seasons: the strike nobody saw coming.'),
  award('longest-contract', 'Longest Contract', 'Most Loyal Player', 'special', 'contract',
    'For the longest-running official contract. One club, one badge, one shirt.'),
  award('biggest-disappointment', 'Biggest Disappointment', 'Expectations vs. Reality', 'special', 'disappointment',
    'For the season that promised everything and delivered… a lesson.'),
  award('blockbuster-transfer', 'Blockbuster Transfer', 'Signing of the Year', 'special', 'transfer',
    'For the most headline-grabbing signing of the four seasons: the deal that broke the transfer record.'),
  award('super-sub', 'Super Sub', 'Off the Bench', 'special', 'sub',
    'For the player who came off the bench late in the game and changed everything.'),
  award('goal-drought', 'Longest Goal Drought', 'Still Searching', 'special', 'drought',
    'For the longest run without finding the net. The chances were there. Allegedly.'),
  award('assist-king', 'Assist King', 'The Provider', 'special', 'assist',
    'For the most successful set-ups. Selfless, visionary, always looking for the pass.'),
  award('most-offsides', 'Most Offsides', 'Timing Is Everything', 'special', 'offside',
    'For repeatedly making the run too early. The flag was up every time.'),
  award('most-mysterious', 'Most Mysterious Player', 'Classified File', 'special', 'mystery',
    'For the player whose career remains completely classified. No leaks, no press conferences, no comment.'),
  award('loyal-fan', 'Most Loyal Fan', 'The Twelfth Man', 'special', 'fan',
    'For unwavering support from the stands: every match, home and away, whatever the score.'),
  award('trophyless', 'Trophyless Player', 'Empty Cabinet', 'special', 'trophyless',
    'For four full seasons of effort and an empty trophy cabinet. The dedication is noted.'),
  award('comeback', 'Comeback of the Year', 'The Return', 'special', 'comeback',
    'For the most dramatic return: back from injury, or back at a former club.'),
  award('mascot', 'Mascot of the Year', 'Spirit of the Squad', 'special', 'mascot',
    'For being at every match, cheering every goal, and never quite getting onto the pitch.'),
  award('transfer-king', 'Transfer King', 'Always on the Market', 'special', 'transferKing',
    'For the most moves in the market. Always negotiating, never settled.'),
  award('contract-violation', 'Contract Violation', 'Disciplinary Committee', 'special', 'violation',
    'For the most serious breach of contract terms. The committee has reviewed the footage.'),
  award('down-bad', 'Most Down Bad Player', 'Hungriest in the Squad', 'special', 'downbad',
    'For the hungriest player of the four seasons: chased every lost cause, begged the manager for every minute. No shame.'),
];

/** Default Team of the Year formation: GK + 2 defenders, 1 midfielder, 3 forwards (LW · CF · RW). */
export const TOTY_FORMATION_DEFAULT = '2-1-3';

export const TOTY_SLOTS: { slot: TotySlot; label: string; short: string }[] = [
  { slot: 'cf', label: 'Center Forward', short: 'CF' },
  { slot: 'lw', label: 'Left Winger', short: 'LW' },
  { slot: 'rw', label: 'Right Winger', short: 'RW' },
  { slot: 'cm', label: 'Central Midfielder', short: 'CM' },
  { slot: 'defL', label: 'Defender', short: 'LCB' },
  { slot: 'defR', label: 'Defender', short: 'RCB' },
  { slot: 'gk', label: 'Goalkeeper', short: 'GK' },
];

export const defaultContent = (): Content => {
  const players = defaultPlayers();
  return {
    version: 4,
    event: {
      title: "BALLON D'OR 2026",
      tagline: 'The Golden Ball, The Broken Contracts, The Untold Stories',
      welcome:
        'Players, legends and loyal supporters, welcome to the red carpet. Tonight we honour four seasons of goals, transfers, injuries and comebacks. Take your seat: the golden night begins.',
      date: '2026-12-26',
      time: '12:00',
      timezone: 'America/Chicago',
      location: 'Chicago, IL',
      venue: '',
      dressCode: '',
    },
    about: {
      concept:
        "BALLON D'OR is the awards ceremony for the careers of seven players. Every goal, every contract, every transfer and every injury of four seasons, measured, ranked and crowned on one golden night.",
      history:
        'Four seasons, from September 2022 to December 2026, hold too many stories to leave to memory. This night gathers them into statistics, nominations and trophies, so that every season gets the ceremony it deserves.',
      mission:
        'To celebrate every memorable goal, contract, transfer, injury, act of loyalty and unexpected comeback, with the honesty of a stat sheet and the glamour of a gala night.',
      meaning:
        "The golden ball rewards the courage to play the game at all. Not everyone lifts a trophy, but every player who stepped onto the pitch has a story worth telling.",
      glossary: [
        { term: 'Goal', meaning: 'A finish that counts: the ball over the line, the moment on the scoresheet.' },
        { term: 'Contract', meaning: 'A signed deal with a club. Official, announced, on the record.' },
        { term: 'Loan Spell', meaning: 'A temporary move with no permanent deal. Terms undisclosed.' },
        { term: 'Transfer', meaning: 'A permanent move to a new club.' },
        { term: 'Failed Transfer', meaning: 'A move that collapsed at the negotiation stage.' },
        { term: 'Assist', meaning: 'The final pass that sets up a teammate to score.' },
        { term: 'Injury', meaning: 'Time out of action. Injury days count the time on the sidelines.' },
        { term: 'Comeback', meaning: 'Returning stronger, or returning to a former club.' },
        { term: 'Offside', meaning: 'Making the run too early. The flag goes up.' },
        { term: 'Goal Drought', meaning: 'A long run without scoring.' },
      ],
    },
    players,
    seasons: defaultSeasons(),
    statDefs: defaultStatDefs(),
    stats: {},
    awards: defaultAwards(),
    toty: { gk: null, defL: null, defR: null, cm: null, lw: null, rw: null, cf: null },
    totyTitle: 'The Ultimate Seven',
    totyFormation: TOTY_FORMATION_DEFAULT,
    totyLabels: {},
    messages: Object.fromEntries(players.map((p) => [p.id, { headline: '', body: '', signature: '' }])),
    closing: defaultClosing(),
    pages: {},
    updatedAt: new Date(0).toISOString(),
    publishedAt: '',
  };
};
