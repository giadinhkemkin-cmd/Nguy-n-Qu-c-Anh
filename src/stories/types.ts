import type { ReactNode } from 'react';
import type { Content, SectionId } from '../types';

/** Page orientation. 'portrait' = 1080×1920 (9:16 Instagram Story),
 *  'landscape' = 1920×1080 (16:9 slideshow / presentation). */
export type Orientation = 'portrait' | 'landscape';

/** Real canvas size of a story, in CSS pixels, per orientation. */
export const STORY_SIZES: Record<Orientation, { w: number; h: number }> = {
  portrait: { w: 1080, h: 1920 },
  landscape: { w: 1920, h: 1080 },
};
export const storySize = (o: Orientation | undefined) => STORY_SIZES[o === 'landscape' ? 'landscape' : 'portrait'];
export const isLandscape = (ctx: Pick<StoryCtx, 'orientation'>) => ctx.orientation === 'landscape';
/** Pick a value per orientation: pick(ctx, portraitValue, landscapeValue). */
export const pick = <T,>(ctx: Pick<StoryCtx, 'orientation'>, portrait: T, landscape: T): T => (ctx.orientation === 'landscape' ? landscape : portrait);

/** Everything a story needs to render itself. */
export interface StoryCtx {
  content: Content;
  /**
   * Which canvas to lay out for. Every story must render a real layout for
   * both: portrait 1080×1920 and landscape 1920×1080 (see the SAFE ZONES in
   * src/components/story.tsx). StoryShell adds `story--portrait` /
   * `story--landscape` to the root, so CSS can branch on it too.
   */
  orientation: Orientation;
  /**
   * true only on screen in the live viewer / presentation, where a person can
   * click (e.g. "tap the seal to reveal the winner"). false / undefined in
   * image exports, thumbnails, admin previews and the render route: then show
   * the final, static state. Interactive elements must carry the class
   * `story-interactive` (or the attribute `data-interactive`) so the viewer's
   * own click / swipe / keyboard navigation ignores them.
   */
  interactive?: boolean;
  /**
   * true in the live viewer's thumbnails (the desktop filmstrip): a static
   * frame that must not spoil a click-to-reveal. Award pages show their closed
   * envelope and the programme marks results "Revealed" without naming the
   * winner. (Interactive renders conceal winners in the same way.)
   */
  concealWinners?: boolean;
  /** true = render the final frame with no animation (image export, thumbnails) */
  still: boolean;
  /**
   * 'public' → the published site. Unrevealed award results must not show.
   * 'admin'  → admin preview / ceremony mode. Everything entered is visible.
   */
  audience: 'public' | 'admin';
  /**
   * Ceremony reveal step for stories that declare `revealSteps`.
   * undefined = show the final state. 0 = nothing revealed yet, then 1..revealSteps.
   */
  revealStep?: number;
  /** true while the admin's live ceremony presentation is running */
  ceremony?: boolean;
  /** 1-based index of this story inside its section and the section's story count */
  index: number;
  total: number;
}

export interface StoryDef {
  /** Unique, stable id, used in URLs, page settings and file names */
  id: string;
  section: SectionId;
  /** Human title for navigation and file names */
  title: string;
  render: (ctx: StoryCtx) => ReactNode;
  /** Number of reveal steps this story supports in ceremony mode (award pages = 3) */
  revealSteps?: number;
}

export interface SectionDef {
  id: SectionId;
  num: string; // "01"
  label: string; // "Home"
  title: string; // "Welcome to BALLON D'OR 2026"
}

export const SECTIONS: SectionDef[] = [
  { id: 'home', num: '01', label: 'Home', title: "Welcome to BALLON D'OR 2026" },
  { id: 'about', num: '02', label: 'About', title: "What Is BALLON D'OR?" },
  { id: 'nominees', num: '03', label: 'Nominees', title: 'Meet the Players' },
  { id: 'stats', num: '04', label: 'Statistics', title: 'Four Seasons of Futbol' },
  { id: 'toty', num: '05', label: 'Team of the Year', title: 'The Ultimate Seven' },
  { id: 'awards', num: '06', label: 'Awards', title: 'The Golden Night' },
  { id: 'messages', num: '07', label: 'Messages', title: 'A Message from the Players' },
  { id: 'closing', num: '08', label: 'Full Time', title: 'Until Next Season' },
];

export const sectionById = (id: SectionId) => SECTIONS.find((s) => s.id === id)!;
