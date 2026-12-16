// Dates the way people mean them: "today" and "November" start at midnight where the person is.
export interface Period {
  from: number;
  to: number;
}

const DAY = 86_400_000;

/** How far a place's clock is ahead of UTC at a given moment. */
function offsetAt(t: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }).formatToParts(t);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second")) - Math.floor(t / 1000) * 1000;
}

/** Midnight at the start of a day, in a place. Months and days may run over, as in Date.UTC. */
export function startOf(year: number, month: number, day: number, timeZone: string): number {
  const utc = Date.UTC(year, month, day);
  const guess = utc - offsetAt(utc, timeZone);
  return utc - offsetAt(guess, timeZone);
}

/** "2026-12-16", where the person is. */
export const dayIn = (t: number, timeZone: string) => new Date(t + offsetAt(t, timeZone)).toISOString().slice(0, 10);

/** Today, yesterday, 2026-12-16, 30d, 1y, all, 2026, 2026-11 or 2026-11-01/2026-11-30. Null when not understood. */
export function parsePeriod(raw: string, now = Date.now(), timeZone = "UTC"): Period | null {
  const s = raw.trim().toLowerCase().replace(/[\s_]+/g, " ");
  const [y, m, d] = dayIn(now, timeZone).split("-").map(Number);
  const between = (from: number, next: number): Period => ({ from, to: Math.min(now, next - 1) });
  const day = (yy: number, mm: number, dd: number) => between(startOf(yy, mm - 1, dd, timeZone), startOf(yy, mm - 1, dd + 1, timeZone));
  const month = (yy: number, mm: number) => between(startOf(yy, mm - 1, 1, timeZone), startOf(yy, mm, 1, timeZone));
  const year = (yy: number) => between(startOf(yy, 0, 1, timeZone), startOf(yy + 1, 0, 1, timeZone));
  const real = (date: string) => !Number.isNaN(Date.parse(`${date}T00:00:00Z`)) && new Date(`${date}T00:00:00Z`).toISOString().startsWith(date);

  if (/^all([- ]?time)?$/.test(s)) return { from: 0, to: now };
  if (s === "today") return day(y, m, d);
  if (s === "yesterday") return day(y, m, d - 1);
  if (s === "this month") return month(y, m);
  if (s === "last month") return month(y, m - 1);
  if (s === "this year") return year(y);
  let p: RegExpMatchArray | null;
  if ((p = s.match(/^(\d{1,4}) ?d(ays)?$/))) return { from: now - Number(p[1]) * DAY, to: now };
  if ((p = s.match(/^(\d{1,2}) ?y(ears?)?$/))) return { from: now - Number(p[1]) * 365 * DAY, to: now };
  if ((p = s.match(/^(\d{4})$/))) return year(+p[1]);
  if ((p = s.match(/^(\d{4})-(\d{2})$/)) && +p[2] >= 1 && +p[2] <= 12) return month(+p[1], +p[2]);
  if ((p = s.match(/^(\d{4})-(\d{2})-(\d{2})$/)) && real(s)) return day(+p[1], +p[2], +p[3]);
  if ((p = s.match(/^(\d{4}-\d{2}-\d{2}) ?(?:\/|to) ?(\d{4}-\d{2}-\d{2})$/)) && real(p[1]) && real(p[2]) && p[1] <= p[2]) {
    const [a, b] = [p[1], p[2]].map((x) => x.split("-").map(Number));
    return { from: day(a[0], a[1], a[2]).from, to: day(b[0], b[1], b[2]).to };
  }
  return null;
}
