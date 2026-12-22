import type { Content, TotySlot } from '../../types';
import { TOTY_FORMATION_DEFAULT } from '../../data/defaults';
import { parseFormation } from '../../lib/content';

/* ============================================================================
 * TEAM OF THE YEAR — formations.
 * content.totyFormation lists the outfield lines from defence to attack
 * ('2-1-3' = 2 defenders, 1 midfielder, 3 forwards; the goalkeeper is always
 * added in front of it, so '2-1-3' is the "1-2-1-3" of the seven-a-side
 * sheet). The seven slot ids never change: the six outfield slots fill the
 * lines in OUTFIELD_ORDER, left to right, so the default 2-1-3 keeps its
 * classic LCB · RCB / CM / LW · CF · RW and every saved pick stays put.
 * Each position gets a default code + label from its line; the admin can
 * override the label per slot (content.totyLabels).
 * ========================================================================== */

/** Outfield slots in fill order (defence → attack, left → right inside a line). */
export const OUTFIELD_ORDER: TotySlot[] = ['defL', 'defR', 'cm', 'lw', 'cf', 'rw'];

/** Formations offered in the admin (outfield lines, goalkeeper not counted). */
export const FORMATION_PRESETS: { f: string; name: string }[] = [
  { f: '2-1-3', name: 'Classic' },
  { f: '3-2-1', name: 'Christmas Tree' },
  { f: '2-3-1', name: 'Midfield Diamond' },
  { f: '3-1-2', name: 'Anchor' },
  { f: '2-2-2', name: 'Box' },
  { f: '1-3-2', name: 'Sweeper' },
  { f: '3-3', name: 'Two Banks' },
  { f: '1-2-3', name: 'All-Out Attack' },
  { f: '2-1-2-1', name: 'Pyramid' },
  { f: '1-2-1-2', name: 'Double Diamond' },
];

export interface TotyPosition {
  slot: TotySlot;
  /** 0 = goalkeeper, 1..n = outfield lines from defence to attack */
  line: number;
  /** position inside the line, left → right (from the team's point of view) */
  index: number;
  /** players in this line */
  count: number;
  /** number of outfield lines */
  lines: number;
  /** default short code, e.g. "LCB" */
  short: string;
  /** default label, e.g. "Defender" */
  label: string;
}

const LABELS: Record<string, string> = {
  GK: 'Goalkeeper',
  CB: 'Defender',
  LCB: 'Defender',
  RCB: 'Defender',
  LB: 'Left Back',
  RB: 'Right Back',
  LWB: 'Left Wing-Back',
  RWB: 'Right Wing-Back',
  CM: 'Central Midfielder',
  LCM: 'Central Midfielder',
  RCM: 'Central Midfielder',
  LM: 'Left Midfielder',
  RM: 'Right Midfielder',
  CDM: 'Defensive Midfielder',
  LDM: 'Defensive Midfielder',
  RDM: 'Defensive Midfielder',
  CAM: 'Attacking Midfielder',
  LAM: 'Attacking Midfielder',
  RAM: 'Attacking Midfielder',
  CF: 'Center Forward',
  LS: 'Striker',
  RS: 'Striker',
  LW: 'Left Winger',
  RW: 'Right Winger',
};

type Role = 'def' | 'mid' | 'dm' | 'am' | 'fwd';
const CODES: Record<Role, string[][]> = {
  def: [[], ['CB'], ['LCB', 'RCB'], ['LCB', 'CB', 'RCB'], ['LB', 'LCB', 'RCB', 'RB'], ['LWB', 'LCB', 'CB', 'RCB', 'RWB']],
  mid: [[], ['CM'], ['LCM', 'RCM'], ['LM', 'CM', 'RM'], ['LM', 'LCM', 'RCM', 'RM'], ['LM', 'LCM', 'CM', 'RCM', 'RM']],
  dm: [[], ['CDM'], ['LDM', 'RDM'], ['LDM', 'CDM', 'RDM'], ['LM', 'LDM', 'RDM', 'RM'], ['LM', 'LDM', 'CDM', 'RDM', 'RM']],
  am: [[], ['CAM'], ['LAM', 'RAM'], ['LAM', 'CAM', 'RAM'], ['LW', 'LAM', 'RAM', 'RW'], ['LW', 'LAM', 'CAM', 'RAM', 'RW']],
  fwd: [[], ['CF'], ['LS', 'RS'], ['LW', 'CF', 'RW'], ['LW', 'LS', 'RS', 'RW'], ['LW', 'LS', 'CF', 'RS', 'RW']],
};
function role(line: number, lines: number): Role {
  if (line === 1) return 'def';
  if (line === lines) return 'fwd';
  if (lines === 4) return line === 2 ? 'dm' : 'am';
  return 'mid';
}

/** Outfield line sizes of the content's formation (falls back to the default). */
export function formationLines(f: string | undefined): number[] {
  return parseFormation(f) ?? parseFormation(TOTY_FORMATION_DEFAULT)!;
}
export const formationText = (f: string | undefined) => formationLines(f).join('-');

/** Every position of a formation: goalkeeper first, then line by line. */
export function totyPositions(f: string | undefined): TotyPosition[] {
  const lines = formationLines(f);
  const n = lines.length;
  const out: TotyPosition[] = [{ slot: 'gk', line: 0, index: 0, count: 1, lines: n, short: 'GK', label: LABELS.GK }];
  let k = 0;
  lines.forEach((count, li) => {
    const codes = CODES[role(li + 1, n)][count] ?? [];
    for (let i = 0; i < count; i++) {
      const short = codes[i] ?? '';
      out.push({ slot: OUTFIELD_ORDER[k++], line: li + 1, index: i, count, lines: n, short, label: LABELS[short] ?? 'Player' });
    }
  });
  return out;
}

/** The label shown for a slot: the admin's custom label, or the formation default. */
export function positionLabel(c: Pick<Content, 'totyLabels'>, p: TotyPosition): string {
  return c.totyLabels?.[p.slot]?.trim() || p.label;
}
