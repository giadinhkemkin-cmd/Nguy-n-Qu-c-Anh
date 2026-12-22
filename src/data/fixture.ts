import type { Content } from '../types';
import { defaultContent } from './defaults';

/* ============================================================================
 * DEV-ONLY test fixture. Used by #/render/<id>/fixture in `npm run dev` to check
 * layouts with every field filled in. It is never used by the real site, and
 * none of these values are real data.
 * ========================================================================== */

const portrait = (hue: number, label: string) =>
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000" viewBox="0 0 800 1000">
      <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue},45%,38%)"/><stop offset="1" stop-color="hsl(${(hue + 40) % 360},40%,14%)"/></linearGradient></defs>
      <rect width="800" height="1000" fill="url(#g)"/>
      <circle cx="400" cy="380" r="170" fill="hsl(${hue},25%,72%)"/>
      <path d="M90 1000 C110 720 250 610 400 610 C550 610 690 720 710 1000Z" fill="hsl(${hue},30%,24%)"/>
      <text x="400" y="960" font-family="sans-serif" font-size="44" fill="rgba(255,255,255,.4)" text-anchor="middle">${label}</text>
    </svg>`,
  );

export function fixtureContent(): Content {
  const c = defaultContent();
  const nick = ['The Maestro', 'The Engine', 'The Wall', 'Golden Boy', 'El Mago', 'The Captain', 'The Phantom'];
  const pos = ['Striker', 'Playmaker', 'Defender', 'Winger', 'Midfielder', 'Goalkeeper', 'Winger'];
  c.players.forEach((p, i) => {
    p.nickname = nick[i];
    p.number = String([9, 10, 4, 7, 8, 1, 11][i]);
    p.position = pos[i];
    p.photo = i === 6 ? '' : portrait(i * 47, `TEST ${i + 1}`);
    p.bio = 'TEST BIO. A long-winded test biography to check wrapping and overflow behaviour across two to four lines of text in the card layout, with extra words.';
    p.achievements = ['Test achievement one', 'A slightly longer test achievement line', 'Third test item'];
    p.nominations = c.awards.filter((_, j) => (j + i) % 5 === 0).map((a) => a.id);
  });
  c.event.date = '2026-12-31';
  c.event.time = '19:30';
  c.event.venue = 'Test Venue Ballroom';
  // Career stats: a mix of numbers and text, In / Out, one player without data.
  const goals = ['14', 'No goal', '7', '23', '1', 'Too many to count, honestly', ''];
  const situation = ['In', 'Out', 'In', 'Out', 'In', '', 'Out'];
  const transfers = ['3', '0', 'Too many', '5', 'Free agent', '2', ''];
  const assists = ['Too many', '11', '2', 'No assist', '38', '4', ''];
  const injury = ['127', '0', '45', '1460', '9', '', ''];
  c.players.forEach((p, i) => {
    const row: Record<string, string> = { goals: goals[i], situation: situation[i], transfers: transfers[i], assists: assists[i], injuryDays: injury[i] };
    c.stats[p.id] = Object.fromEntries(Object.entries(row).filter(([, v]) => v !== ''));
  });
  const ids = c.players.map((p) => p.id);
  c.awards.forEach((a, i) => {
    if (i % 4 === 3) return; // some awards without results
    a.first = { playerId: ids[i % 7], note: 'Test note for the winner.' };
    a.second = { playerId: ids[(i + 2) % 7], note: '' };
    a.third = { playerId: ids[(i + 4) % 7], note: 'Third place test note' };
    a.revealed = i % 2 === 0;
    if (a.group === 'main')
      c.seasons.forEach((season, si) => {
        if ((i + si) % 5 === 4) return; // some seasons without results
        a.seasons[season.id] = {
          first: { playerId: ids[(i + si) % 7], note: si % 2 ? '' : 'Test note for the season winner.' },
          second: { playerId: ids[(i + si + 2) % 7], note: '' },
          third: { playerId: ids[(i + si + 4) % 7], note: 'Third place test note' },
          revealed: (i + si) % 2 === 0,
        };
      });
  });
  // One special award switched off: it must disappear from every page and count.
  c.awards.find((a) => a.id === 'most-offsides')!.enabled = false;
  c.totyLabels = { cm: 'Deep-Lying Playmaker', gk: 'Sweeper Keeper' };
  c.toty = { gk: ids[5], defL: ids[2], defR: ids[4], cm: ids[1], lw: ids[3], rw: ids[6], cf: ids[0] };
  c.players.forEach((p, i) => {
    c.messages[p.id] = {
      headline: i % 2 ? 'Test headline for the letter' : '',
      body:
        'TEST MESSAGE. Dear fans, this is placeholder test copy used only to check layout. '.repeat(i % 3 === 0 ? 6 : 2) +
        '\n\nSecond paragraph of the test letter to check paragraph spacing.',
      signature: i % 3 === 2 ? '' : p.name,
    };
  });
  return c;
}
