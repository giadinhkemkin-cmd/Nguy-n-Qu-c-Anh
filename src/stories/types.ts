import type { ReactNode } from 'react';
import type { Content, SectionId } from '../types';

/** Everything a story needs to render itself. */
export interface StoryCtx {
  content: Content;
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
  title: string; // "Welcome to BALLON D'LOVE 2026"
}

export const SECTIONS: SectionDef[] = [
  { id: 'home', num: '01', label: 'Home', title: "Welcome to BALLON D'LOVE 2026" },
  { id: 'about', num: '02', label: 'About', title: "What Is BALLON D'LOVE?" },
  { id: 'nominees', num: '03', label: 'Nominees', title: 'Meet the Players' },
  { id: 'stats', num: '04', label: 'Statistics', title: 'Four Seasons of Romance' },
  { id: 'toty', num: '05', label: 'Team of the Year', title: 'The Ultimate Seven' },
  { id: 'awards', num: '06', label: 'Awards', title: 'The Golden Night' },
  { id: 'messages', num: '07', label: 'Messages', title: 'A Message from the Players' },
  { id: 'closing', num: '08', label: 'Full Time', title: 'Until Next Season' },
];

export const sectionById = (id: SectionId) => SECTIONS.find((s) => s.id === id)!;
