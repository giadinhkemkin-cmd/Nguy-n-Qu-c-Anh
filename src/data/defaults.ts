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
  { id: 'goals', label: 'Total Goals', short: 'Goals', unit: '', aggregate: 'sum', custom: false },
  { id: 'official', label: 'Official Relationships', short: 'Official', unit: '', aggregate: 'sum', custom: false },
  { id: 'situationships', label: 'Situationships', short: 'Situations', unit: '', aggregate: 'sum', custom: false },
  { id: 'transfers', label: 'Transfers', short: 'Transfers', unit: '', aggregate: 'sum', custom: false },
  { id: 'assists', label: 'Assists', short: 'Assists', unit: '', aggregate: 'sum', custom: false },
  { id: 'failedTransfers', label: 'Failed Transfers', short: 'Failed', unit: '', aggregate: 'sum', custom: false },
  { id: 'injuryDays', label: 'Total Injury Days', short: 'Injury days', unit: 'days', aggregate: 'sum', custom: false },
  { id: 'longestInjury', label: 'Longest Injury Streak', short: 'Longest inj.', unit: 'days', aggregate: 'max', custom: false },
  { id: 'comebacks', label: 'Comebacks', short: 'Comebacks', unit: '', aggregate: 'sum', custom: false },
];

const emptyPlacement = () => ({ playerId: null, note: '' });
export const SEASON_IDS: SeasonId[] = ['s1', 's2', 's3', 's4'];
export const emptyResult = (): AwardResult => ({ first: emptyPlacement(), second: emptyPlacement(), third: emptyPlacement(), revealed: false });
export const emptySeasonResults = (): Record<SeasonId, AwardResult> =>
  Object.fromEntries(SEASON_IDS.map((s) => [s, emptyResult()])) as Record<SeasonId, AwardResult>;

function award(id: string, name: string, subtitle: string, group: AwardGroup, trophy: TrophyKind, description: string): Award {
  return { id, name, subtitle, group, trophy, description, first: emptyPlacement(), second: emptyPlacement(), third: emptyPlacement(), revealed: false, seasons: emptySeasonResults() };
}

export const defaultClosing = (): ClosingContent => ({
  headline: 'Full Time',
  message:
    'Four seasons, seven players, one golden night. Thank you for every goal, every transfer, every heartbreak and every comeback. The trophies are lifted, the stadium lights dim, and the stories carry on.',
  signoff: 'See you next season',
});

export const defaultAwards = (): Award[] => [
  // ---- Main awards
  award('ballon-dor', "Men's Ballon d'Or", 'The Golden Heart', 'main', 'ballon',
    'The highest honour of the night, crowned every season. For the player whose season of romance was the most complete: goals, loyalty, drama and growth.'),
  award('golden-boot', 'Golden Boot', 'Top Scorer', 'main', 'boot',
    'For the most goals scored in the season. Pure finishing, no excuses.'),
  award('cruyff', 'Johan Cruyff Trophy', 'Best Coach', 'main', 'coach',
    "For the tactician behind everyone else's love life: the advice-giver whose game plans actually worked."),
  award('socrates', 'Sócrates Award', 'Humanitarian Award', 'main', 'humanitarian',
    'For outstanding service to the squad’s hearts: the shoulder to cry on, the 2 a.m. calls, the selfless acts of emotional charity.'),
  // ---- Special awards
  award('longest-injury', 'Longest Injury', 'Heartbreak Recovery', 'special', 'injury',
    'For the longest single spell on the sidelines after a heartbreak. Recovery is a process.'),
  award('puskas', 'Goal of the Year', 'Puskás Award', 'special', 'goal',
    'For the single most spectacular romantic moment of the four seasons: the move nobody saw coming.'),
  award('longest-contract', 'Longest Contract', 'Most Loyal Player', 'special', 'contract',
    'For the longest-running official relationship. One club, one badge, one heart.'),
  award('biggest-disappointment', 'Biggest Disappointment', 'Expectations vs. Reality', 'special', 'disappointment',
    'For the season that promised everything and delivered… a lesson.'),
  award('blockbuster-transfer', 'Blockbuster Transfer', 'Signing of the Year', 'special', 'transfer',
    'For the most headline-grabbing new relationship: the signing that broke the group chat.'),
  award('super-sub', 'Super Sub', 'Off the Bench', 'special', 'sub',
    'For the player who came off the bench late in the game and changed everything.'),
  award('goal-drought', 'Longest Goal Drought', 'Still Searching', 'special', 'drought',
    'For the longest run without finding the net. The chances were there. Allegedly.'),
  award('assist-king', 'Assist King', 'Ultimate Wingman', 'special', 'assist',
    'For the most successful set-ups. Selfless, visionary, always looking for the pass.'),
  award('most-offsides', 'Most Offsides', 'Timing Is Everything', 'special', 'offside',
    'For repeatedly making the run too early. The flag was up every time.'),
  award('most-mysterious', 'Most Mysterious Player', 'Classified File', 'special', 'mystery',
    'For the player whose love life remains completely classified. No leaks, no comment.'),
  award('loyal-fan', 'Most Loyal Fan', 'Devotion from the Stands', 'special', 'fan',
    'For unwavering devotion from the stands, even when the feelings were never returned.'),
  award('trophyless', 'Trophyless Player', 'Empty Cabinet', 'special', 'trophyless',
    'For four full seasons of effort and an empty trophy cabinet. The dedication is noted.'),
  award('comeback', 'Comeback of the Year', 'The Return', 'special', 'comeback',
    'For the most dramatic return: back from heartbreak, or back with the ex.'),
  award('mascot', 'Mascot of the Year', 'Spirit of the Squad', 'special', 'mascot',
    'For being at every match, cheering every goal, and never quite getting onto the pitch.'),
  award('transfer-king', 'Transfer King', 'Always on the Market', 'special', 'transferKing',
    'For the most moves in the market. Always negotiating, never settled.'),
  award('contract-violation', 'Contract Violation', 'Disciplinary Committee', 'special', 'violation',
    'For the most serious breach of relationship terms. The committee has reviewed the footage.'),
  award('down-bad', 'Most Down Bad Player', 'Love-Sick & Proud', 'special', 'downbad',
    'For the most desperate yearning of the four seasons. No shame, only feelings.'),
];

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
    version: 2,
    event: {
      title: "BALLON D'OR 2026",
      tagline: 'The Golden Heart, The Broken Contracts, The Untold Stories',
      welcome:
        'Players, legends and loyal fans, welcome to the red carpet. Tonight we honour four seasons of goals, transfers, heartbreaks and comebacks. Take your seat: the golden night begins.',
      date: '2026-12-26',
      time: '12:00',
      timezone: 'America/Chicago',
      location: 'Chicago, IL',
      venue: '',
      dressCode: '',
    },
    about: {
      concept:
        "BALLON D'OR is a football-style awards ceremony for the romantic careers of seven players. Every date is a match, every relationship a contract, and every heartbreak an injury.",
      history:
        'Four seasons, from September 2022 to December 2026, hold too many stories to leave to memory. This night gathers them into statistics, nominations and trophies, so that every season gets the ceremony it deserves.',
      mission:
        'To celebrate every memorable relationship, heartbreak, transfer, act of loyalty, unexpected story and moment of personal growth, with the honesty of a stat sheet and the glamour of a gala night.',
      meaning:
        "The golden ball is the golden heart: the courage to play the game at all. Not everyone lifts a trophy, but every player who stepped onto the pitch has a story worth telling.",
      glossary: [
        { term: 'Goal', meaning: 'A romantic win: a date that happened, a yes, a moment that counted.' },
        { term: 'Contract', meaning: 'An official relationship. Signed, announced, posted.' },
        { term: 'Situationship', meaning: 'A loan spell with no paperwork. Nobody knows the terms.' },
        { term: 'Transfer', meaning: 'Moving on to a new relationship.' },
        { term: 'Failed Transfer', meaning: 'A move that collapsed at the negotiation stage.' },
        { term: 'Assist', meaning: 'Setting up a teammate. The art of the wingman.' },
        { term: 'Injury', meaning: 'Heartbreak. Injury days are the recovery time.' },
        { term: 'Comeback', meaning: 'Returning stronger, or returning to the ex.' },
        { term: 'Offside', meaning: 'Making the move too early. The flag goes up.' },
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
    messages: Object.fromEntries(players.map((p) => [p.id, { headline: '', body: '', signature: '' }])),
    closing: defaultClosing(),
    pages: {},
    updatedAt: new Date(0).toISOString(),
    publishedAt: '',
  };
};
