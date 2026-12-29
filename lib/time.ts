/* ---------------------------------------------------------------------------
   Time helpers. Suparmall operates in Africa/Nairobi (UTC+3, no DST).
   Stored timestamps are ISO-8601 UTC strings; date-only values are YYYY-MM-DD.
--------------------------------------------------------------------------- */

const NAIROBI_OFFSET_MS = 3 * 60 * 60 * 1000;

export function isValidDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export function isValidTime(value: unknown): value is string {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function isValidIsoDateTime(value: unknown): value is string {
  if (typeof value !== 'string' || value.length < 16) return false;
  const d = new Date(value);
  return !Number.isNaN(d.getTime());
}

export function addDaysToDate(date: string, days: number): string {
  const d = new Date(date + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function addMinutesIso(iso: string, minutes: number): string {
  return new Date(new Date(iso).getTime() + minutes * 60_000).toISOString();
}

/** Current date in Nairobi as YYYY-MM-DD. */
export function todayNairobi(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Nairobi' }).format(now);
}

/** Breaks a UTC ISO timestamp into Nairobi local date/time parts. */
export function nairobiParts(iso: string): { date: string; time: string; weekday: number; minutes: number } {
  const local = new Date(new Date(iso).getTime() + NAIROBI_OFFSET_MS);
  const date = local.toISOString().slice(0, 10);
  const time = local.toISOString().slice(11, 16);
  return {
    date,
    time,
    weekday: local.getUTCDay(),
    minutes: local.getUTCHours() * 60 + local.getUTCMinutes(),
  };
}

/** Converts a Nairobi local date + HH:mm into a UTC ISO timestamp. */
export function nairobiLocalToIso(date: string, time: string): string {
  return new Date(`${date}T${time}:00+03:00`).toISOString();
}

export function weekdayOfDate(date: string): number {
  return new Date(date + 'T00:00:00Z').getUTCDay();
}

export function minutesOfTime(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

export function timeFromMinutes(total: number): string {
  const h = Math.floor(total / 60) % 24;
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function addMonthsIso(months: number): string {
  const d = new Date();
  d.setMonth(d.getMonth() + months);
  return d.toISOString();
}
