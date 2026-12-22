/* ============================================================================
 * BALLON D'OR 2026 — content model
 * Every piece of text, photo, statistic and result shown on the site lives in
 * a single `Content` object. The admin dashboard edits a *draft* copy; the
 * public viewer shows the *published* copy (see src/store/store.tsx).
 * Empty strings / null values are intentional placeholders: render them as
 * tasteful "TBA" placeholders, never invent data.
 * ========================================================================== */

export type PlayerId = string;
export type AwardId = string;
export type SeasonId = 's1' | 's2' | 's3' | 's4';
export type SectionId = 'home' | 'about' | 'nominees' | 'stats' | 'toty' | 'awards' | 'messages' | 'closing';

export interface Player {
  id: PlayerId;
  /** Full name, e.g. "Nghia Pham" */
  name: string;
  nickname: string;
  /** Shirt number as text so "07" or "10" both work. '' = not set */
  number: string;
  /** Free text position, e.g. "Striker", "Playmaker". '' = not set */
  position: string;
  /** Data URL (uploaded) or URL. '' = no photo → silhouette placeholder */
  photo: string;
  /** Focal point of the photo in % (object-position) */
  photoX: number;
  photoY: number;
  /** Zoom factor for the photo (1 = cover) */
  photoZoom: number;
  bio: string;
  /** One achievement per entry */
  achievements: string[];
  /** Award ids this player is nominated for (entered by the admin) */
  nominations: AwardId[];
}

export interface EventInfo {
  title: string; // "BALLON D'OR 2026"
  tagline: string;
  welcome: string;
  /** 'YYYY-MM-DD' or '' (placeholder) */
  date: string;
  /** 'HH:mm' 24h or '' (placeholder) */
  time: string;
  /** IANA zone used for the countdown */
  timezone: string;
  location: string; // "Chicago, IL"
  venue: string; // optional venue name, '' = hidden
  dressCode: string; // optional, '' = hidden
}

export interface AboutContent {
  concept: string;
  history: string;
  mission: string;
  meaning: string;
  glossary: GlossaryEntry[];
}

export interface GlossaryEntry {
  term: string;
  meaning: string;
}

export interface Season {
  id: SeasonId;
  label: string; // "Season 1"
  range: string; // "Sep 2022 – Aug 2023"
}

/** How a stat is rolled up into the career summary */
export type StatAggregate = 'sum' | 'max';

export interface StatDef {
  id: string;
  label: string;
  /** Short label for chart axes / compact tables */
  short: string;
  /** Optional unit suffix, e.g. "days" */
  unit: string;
  aggregate: StatAggregate;
  /** true for stats the admin added */
  custom: boolean;
}

/** stats[playerId][seasonId][statId] = number | null (null = not entered) */
export type StatsTable = Record<PlayerId, Partial<Record<SeasonId, Record<string, number | null>>>>;

export type AwardGroup = 'main' | 'special';

export type TrophyKind =
  | 'ballon' // golden ball trophy
  | 'boot'
  | 'coach'
  | 'humanitarian'
  | 'injury'
  | 'goal'
  | 'contract'
  | 'disappointment'
  | 'transfer'
  | 'sub'
  | 'drought'
  | 'assist'
  | 'offside'
  | 'mystery'
  | 'fan'
  | 'trophyless'
  | 'comeback'
  | 'mascot'
  | 'transferKing'
  | 'violation'
  | 'downbad';

export interface Placement {
  playerId: PlayerId | null;
  /** Optional short description / achievement shown under the name */
  note: string;
}

/** One set of results: a podium for a main award's season, or the single
 *  four-season winner of a special award (special awards use `first` only). */
export interface AwardResult {
  first: Placement;
  second: Placement;
  third: Placement;
  /** Results are only shown publicly once the admin reveals them */
  revealed: boolean;
}

/** Which results a page shows: one season of a main award, or 'all' (the
 *  combined four seasons) for a special award. */
export type ResultKey = SeasonId | 'all';

/**
 * An award category.
 *  - group 'main'    (4 awards): crowned once PER SEASON, each with a 1st/2nd/3rd
 *                    podium → results live in `seasons[s1..s4]`, one page each.
 *  - group 'special': ONE winner for all four seasons combined → results live in
 *                    the top-level `first` / `revealed` (second/third unused).
 */
export interface Award {
  id: AwardId;
  name: string;
  /** Secondary line, e.g. "Puskás Award" */
  subtitle: string;
  group: AwardGroup;
  /** What the award celebrates (category description, not a result) */
  description: string;
  trophy: TrophyKind;
  /** Special awards: the four-season winner (second/third are not used) */
  first: Placement;
  second: Placement;
  third: Placement;
  /** Special awards: results only shown publicly once revealed */
  revealed: boolean;
  /** Main awards: one podium per season */
  seasons: Record<SeasonId, AwardResult>;
}

export type TotySlot = 'gk' | 'defL' | 'defR' | 'cm' | 'lw' | 'rw' | 'cf';

export interface Message {
  headline: string;
  body: string;
  signature: string;
}

/** The closing section ("Full Time"): editable sign-off copy. */
export interface ClosingContent {
  headline: string;
  message: string;
  signoff: string;
}

export interface PageSetting {
  hidden: boolean;
}

export interface Content {
  /** Content format version (see the migrations in src/lib/content.ts):
   *  2 = renamed to Ballon d'Or, ceremony set for 26 Dec 2026 12:00 Chicago;
   *  3 = default copy rewritten in plain football language. */
  version: 3;
  event: EventInfo;
  about: AboutContent;
  players: Player[];
  seasons: Season[];
  statDefs: StatDef[];
  stats: StatsTable;
  awards: Award[];
  toty: Record<TotySlot, PlayerId | null>;
  totyTitle: string;
  messages: Record<PlayerId, Message>;
  closing: ClosingContent;
  /** keyed by story id (see src/stories/registry.tsx) */
  pages: Record<string, PageSetting>;
  updatedAt: string; // ISO
  publishedAt: string; // ISO or ''
}
