import { useEffect, useState } from 'react';

/* ============================================================================
 * Countdown helpers (no libraries).
 * The admin enters the event as a local wall-clock date/time in an IANA zone
 * (America/Chicago). We convert that wall time into a UTC instant with
 * Intl.DateTimeFormat, so DST transitions are handled by the browser's tz data.
 * ========================================================================== */

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_RE = /^(\d{1,2}):(\d{2})$/;

export interface YMD {
  y: number;
  m: number;
  d: number;
}

export function parseDate(date: string | null | undefined): YMD | null {
  const m = DATE_RE.exec(String(date ?? '').trim());
  if (!m) return null;
  const y = +m[1];
  const mo = +m[2];
  const d = +m[3];
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  // reject impossible days (e.g. 2026-02-31)
  const t = new Date(Date.UTC(y, mo - 1, d));
  if (t.getUTCMonth() !== mo - 1) return null;
  return { y, m: mo, d };
}

export function parseTime(time: string | null | undefined): { h: number; min: number } | null {
  const m = TIME_RE.exec(String(time ?? '').trim());
  if (!m) return null;
  const h = +m[1];
  const min = +m[2];
  if (h > 23 || min > 59) return null;
  return { h, min };
}

function validZone(tz: string | null | undefined): string {
  const z = String(tz ?? '').trim() || 'America/Chicago';
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: z });
    return z;
  } catch {
    return 'America/Chicago';
  }
}

const fmtCache = new Map<string, Intl.DateTimeFormat>();
function partsFormatter(tz: string) {
  let f = fmtCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    fmtCache.set(tz, f);
  }
  return f;
}

/** Offset (ms) of `tz` from UTC at the given instant: wallClockAsUTC − instant. */
export function zoneOffset(instant: number, tz: string): number {
  const parts = partsFormatter(tz).formatToParts(new Date(instant));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  const hour = get('hour') % 24;
  const asUTC = Date.UTC(get('year'), get('month') - 1, get('day'), hour, get('minute'), get('second'));
  return asUTC - (instant - (((instant % 1000) + 1000) % 1000));
}

/** Convert a local wall time in an IANA zone to a UTC instant (ms). */
export function zonedTimeToUtc(y: number, m: number, d: number, h: number, min: number, tz: string): number {
  const zone = validZone(tz);
  const guess = Date.UTC(y, m - 1, d, h, min, 0);
  // two-pass: the offset at the guessed instant may differ across a DST switch
  const o1 = zoneOffset(guess, zone);
  let utc = guess - o1;
  const o2 = zoneOffset(utc, zone);
  if (o2 !== o1) utc = guess - o2;
  return utc;
}

/** Short zone label, e.g. "CT" (generic) or "CST"/"CDT" as a fallback. */
export function zoneAbbr(instant: number, tz: string): string {
  const zone = validZone(tz);
  const pick = (opt: Intl.DateTimeFormatOptions['timeZoneName']) => {
    try {
      const p = new Intl.DateTimeFormat('en-US', { timeZone: zone, timeZoneName: opt }).formatToParts(new Date(instant));
      return p.find((x) => x.type === 'timeZoneName')?.value ?? '';
    } catch {
      return '';
    }
  };
  const generic = pick('shortGeneric' as Intl.DateTimeFormatOptions['timeZoneName']);
  if (generic && !/^GMT|^UTC/.test(generic)) return generic;
  const short = pick('short');
  return short || zone.split('/').pop()!.replace(/_/g, ' ');
}

/** Generic long zone name, e.g. "Central Time". */
export function zoneLongName(instant: number, tz: string): string {
  const zone = validZone(tz);
  try {
    const p = new Intl.DateTimeFormat('en-US', { timeZone: zone, timeZoneName: 'longGeneric' as Intl.DateTimeFormatOptions['timeZoneName'] }).formatToParts(new Date(instant));
    const v = p.find((x) => x.type === 'timeZoneName')?.value ?? '';
    if (v && !/^GMT/.test(v)) return v;
  } catch {
    /* fall through */
  }
  return zone.split('/').pop()!.replace(/_/g, ' ') + ' time';
}

export interface EventMoment {
  /** null = date not set (placeholder) */
  target: number | null;
  hasTime: boolean;
  /** "Thursday" */
  weekday: string;
  /** "December 31" */
  monthDay: string;
  /** "2026" */
  year: string;
  /** "Dec 31, 2026" */
  short: string;
  /** "7:30 PM CT" or '' */
  timeLabel: string;
  /** "Central Time" (generic zone name) */
  zoneName: string;
}

export function eventMoment(date: string, time: string, tz: string): EventMoment {
  const zone = validZone(tz);
  const ymd = parseDate(date);
  if (!ymd) return { target: null, hasTime: false, weekday: '', monthDay: '', year: '', short: '', timeLabel: '', zoneName: '' };
  const t = parseTime(time);
  const target = zonedTimeToUtc(ymd.y, ymd.m, ymd.d, t?.h ?? 0, t?.min ?? 0, zone);
  const noonUtc = new Date(Date.UTC(ymd.y, ymd.m - 1, ymd.d, 12));
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', { ...o, timeZone: 'UTC' }).format(noonUtc);
  let timeLabel = '';
  if (t) {
    const h12 = t.h % 12 === 0 ? 12 : t.h % 12;
    timeLabel = `${h12}:${String(t.min).padStart(2, '0')} ${t.h < 12 ? 'AM' : 'PM'} ${zoneAbbr(target, zone)}`;
  }
  return {
    target,
    hasTime: !!t,
    weekday: f({ weekday: 'long' }),
    monthDay: f({ month: 'long', day: 'numeric' }),
    year: String(ymd.y),
    short: f({ month: 'short', day: 'numeric', year: 'numeric' }),
    timeLabel,
    zoneName: zoneLongName(target, zone),
  };
}

export type CountdownState =
  | { kind: 'unset' }
  | { kind: 'future'; days: number; hours: number; minutes: number; seconds: number }
  /** the ceremony is under way (within LIVE_WINDOW of kick-off) */
  | { kind: 'live' }
  /** the night is over: show a "thank you" state, not "is here" */
  | { kind: 'over' };

/** How long after kick-off the poster says "the Golden Night is here". With no
 *  time set the target is local midnight, so this covers the whole event day. */
export const LIVE_WINDOW = 24 * 3600 * 1000;

export function countdownAt(target: number | null, now: number): CountdownState {
  if (target === null) return { kind: 'unset' };
  const diff = target - now;
  if (diff <= 0) return -diff < LIVE_WINDOW ? { kind: 'live' } : { kind: 'over' };
  const s = Math.floor(diff / 1000);
  return {
    kind: 'future',
    days: Math.floor(s / 86400),
    hours: Math.floor((s % 86400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
  };
}

/** Ticks every second while `live` (i.e. !ctx.still). Still renders compute once. */
export function useCountdown(target: number | null, live: boolean): CountdownState {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!live || target === null) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [live, target]);
  return countdownAt(target, now);
}
