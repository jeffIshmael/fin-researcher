export interface Period {
  from: number;
  to: number;
}

const DAY = 86_400_000;

/** Accepts the same formats as OnFRA: 30d, 1y, all, 2026-11 or 2026-11-01/2026-11-30 (UTC). Null when not understood. */
export function parsePeriod(raw: string, now = Date.now()): Period | null {
  const s = raw.trim().toLowerCase();
  let m: RegExpMatchArray | null;
  if (/^all(-time)?$/.test(s)) return { from: 0, to: now };
  if ((m = s.match(/^(\d{1,4})d$/))) return { from: now - Number(m[1]) * DAY, to: now };
  if ((m = s.match(/^(\d{1,2})y$/))) return { from: now - Number(m[1]) * 365 * DAY, to: now };
  if ((m = s.match(/^(\d{4})$/))) return { from: Date.UTC(+m[1], 0, 1), to: Math.min(now, Date.UTC(+m[1] + 1, 0, 1) - 1) };
  if ((m = s.match(/^(\d{4})-(\d{2})$/)) && +m[2] >= 1 && +m[2] <= 12) {
    return { from: Date.UTC(+m[1], +m[2] - 1, 1), to: Math.min(now, Date.UTC(+m[1], +m[2], 1) - 1) };
  }
  if ((m = s.match(/^(\d{4}-\d{2}-\d{2})\/(\d{4}-\d{2}-\d{2})$/))) {
    const from = Date.parse(`${m[1]}T00:00:00Z`);
    const to = Date.parse(`${m[2]}T23:59:59.999Z`);
    if (Number.isFinite(from) && Number.isFinite(to) && from <= to) return { from, to: Math.min(now, to) };
  }
  return null;
}
