// Plain arithmetic over a ledger. No language model, no network, no guesses about what a payment was for.
import type { Fee, Ledger, Payment } from "@/lib/wallet-data/ledger";
import { dayIn, startOf, type Period } from "@/lib/wallet-data/period";

export const round2 = (n: number) => Math.round(n * 100) / 100;
const DAY = 86_400_000;
/** Fees are often fractions of a cent, so they keep more detail. */
const round4 = (n: number) => Math.round(n * 10_000) / 10_000;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** Under a cent. Nearly always an automatic payout or spam. */
export const tiny = (p: Payment) => p.usd !== null && p.usd < 0.01;
/** Real money in or out: priced, at least a cent, and not one leg of a swap. */
export const counted = (p: Payment) => p.usd !== null && !p.swap && !tiny(p);
const within = <T extends { at: number }>(xs: T[], p: Period) => xs.filter((x) => x.at >= p.from && x.at <= p.to);

export function summarizeFees(ledger: Ledger, period: Period) {
  const fees = within(ledger.fees, period);
  const priced = fees.filter((f): f is Fee & { usd: number } => f.usd !== null);
  const sent = sum(within(ledger.payments, period).filter((p) => p.direction === "out" && counted(p)).map((p) => p.usd as number));
  const total = sum(priced.map((f) => f.usd));
  return {
    total_usd: round4(total),
    transactions: fees.length,
    average_usd: priced.length ? round4(total / priced.length) : 0,
    highest_usd: priced.length ? round4(Math.max(...priced.map((f) => f.usd))) : 0,
    failed_transactions: fees.filter((f) => f.failed).length,
    percent_of_money_sent: sent > 0 ? round2((total / sent) * 100) : null,
  };
}

export interface Recurring {
  address: string;
  name: string | null;
  is_app: boolean;
  direction: "in" | "out";
  typical_usd: number;
  same_amount: boolean;
  times: number;
  every_days: number;
  rhythm: string;
  last: string;
  /** Null when it seems to have stopped. */
  next_expected: string | null;
}

const isoDay = (t: number) => new Date(t).toISOString().slice(0, 10);

function rhythmOf(days: number): string {
  if (days <= 1.5) return "daily";
  if (days >= 5.5 && days <= 8.5) return "weekly";
  if (days >= 12.5 && days <= 16.5) return "every two weeks";
  if (days >= 26 && days <= 35) return "monthly";
  return `about every ${Math.round(days)} days`;
}

/** Monthly payments follow the calendar; everything else follows its usual gap. */
function nextDate(last: number, gapDays: number): number {
  if (rhythmOf(gapDays) !== "monthly") return last + gapDays * DAY;
  const d = new Date(last);
  const lastDayOfNext = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 2, 0)).getUTCDate();
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, Math.min(d.getUTCDate(), lastDayOfNext));
}

/** The same person or app, at least three times, at a steady pace. */
export function findRecurring(ledger: Ledger, now = Date.now()): Recurring[] {
  const groups = new Map<string, Payment[]>();
  for (const p of ledger.payments) {
    if (!counted(p)) continue;
    const key = `${p.direction}:${p.other}`;
    groups.set(key, [...(groups.get(key) ?? []), p]);
  }
  const found: Recurring[] = [];
  for (const group of groups.values()) {
    // Several payments on one day are one occasion.
    const days = new Map<string, { at: number; usd: number }>();
    for (const p of group) {
      const d = days.get(isoDay(p.at));
      if (d) d.usd += p.usd as number;
      else days.set(isoDay(p.at), { at: p.at, usd: p.usd as number });
    }
    const visits = [...days.values()].sort((a, b) => a.at - b.at);
    if (visits.length < 3) continue;
    const gaps = visits.slice(1).map((v, i) => (v.at - visits[i].at) / DAY);
    const gap = median(gaps);
    const steady = gaps.filter((g) => Math.abs(g - gap) <= Math.max(1, gap * 0.35)).length / gaps.length;
    if (gap < 1 || gap > 100 || steady < 0.7) continue;

    const typical = median(visits.map((v) => v.usd));
    const last = visits[visits.length - 1].at;
    found.push({
      address: group[0].other,
      name: group[0].otherName,
      is_app: group[0].otherIsApp,
      direction: group[0].direction,
      typical_usd: round2(typical),
      same_amount: visits.every((v) => Math.abs(v.usd - typical) <= typical * 0.05),
      times: visits.length,
      every_days: Math.round(gap),
      rhythm: rhythmOf(gap),
      last: isoDay(last),
      next_expected: now - last <= gap * 1.6 * DAY ? isoDay(nextDate(last, gap)) : null,
    });
  }
  return found.sort((a, b) => b.typical_usd / b.every_days - a.typical_usd / a.every_days).slice(0, 8);
}

export function monthlyHistory(ledger: Ledger, months: number, now = Date.now(), timeZone = "UTC") {
  const [year, month] = dayIn(now, timeZone).split("-").map(Number);
  const rows = Array.from({ length: months }, (_, i) => {
    const start = startOf(year, month - 1 - (months - 1 - i), 1, timeZone);
    const next = startOf(year, month - (months - 1 - i), 1, timeZone);
    const list = within(ledger.payments, { from: start, to: next - 1 }).filter(counted);
    const total = (d: "in" | "out") => round2(sum(list.filter((p) => p.direction === d).map((p) => p.usd as number)));
    return { month: dayIn(start, timeZone).slice(0, 7), in_usd: total("in"), out_usd: total("out"), finished: next <= now };
  });
  // The month still running, and months the wallet was not used, would say nothing about a typical one.
  const full = rows.filter((r) => r.finished && r.in_usd + r.out_usd > 0);
  const typical = (pick: (r: (typeof rows)[number]) => number) => (full.length ? round2(median(full.map(pick))) : null);
  return {
    months: rows,
    typical_month_in_usd: typical((r) => r.in_usd),
    typical_month_out_usd: typical((r) => r.out_usd),
    typical_is_based_on: `${full.length} finished ${full.length === 1 ? "month" : "months"} with activity`,
  };
}

// ---------- 2026 Wrapped ----------

export interface YearReview {
  year: number;
  payments: number;
  received: number;
  sent: number;
  people: number;
  activeDays: number;
  fees: { usd: number; transactions: number; percentOfSent: number | null };
  top: { address: string; name: string | null; isApp: boolean; usd: number; times: number; lastUsd: number; lastAt: number; share: number } | null;
  biggest: { usd: number; at: number; address: string; name: string | null; isApp: boolean } | null;
  months: { in: number; out: number }[];
  busiestMonth: number | null;
  /** Payments per weekday, Sunday first, in the person's own time zone. */
  weekdays: number[];
  busiestWeekday: number | null;
  lateNight: number;
  tiny: number;
  tinyUsd: number;
  personality: { name: string; why: string } | null;
  complete: boolean;
}

function localClock(timeZone: string) {
  const format = new Intl.DateTimeFormat("en-GB", { timeZone, year: "numeric", month: "numeric", day: "numeric", hour: "numeric", hourCycle: "h23", weekday: "short" });
  return (at: number) => {
    const parts = format.formatToParts(at);
    const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
    return {
      year: Number(get("year")),
      month: Number(get("month")) - 1,
      day: Number(get("day")),
      hour: Number(get("hour")),
      weekday: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday")),
    };
  };
}

const maxIndex = (xs: number[]) => (xs.some((x) => x > 0) ? xs.indexOf(Math.max(...xs)) : null);
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function reviewYear(ledger: Ledger, year: number, timeZone: string): YearReview {
  const local = localClock(timeZone);
  const list = ledger.payments.filter(counted).map((p) => ({ ...p, usd: p.usd as number, local: local(p.at) })).filter((p) => p.local.year === year);
  const fees = ledger.fees.filter((f) => local(f.at).year === year);
  const outs = list.filter((p) => p.direction === "out");
  const received = sum(list.filter((p) => p.direction === "in").map((p) => p.usd));
  const sent = sum(outs.map((p) => p.usd));
  const feeUsd = sum(fees.map((f) => f.usd ?? 0));

  // People first: an app is only number one when no person was paid.
  const byOther = new Map<string, typeof outs>();
  for (const p of outs) byOther.set(p.other, [...(byOther.get(p.other) ?? []), p]);
  const ranked = [...byOther.values()].map((g) => ({ g, usd: sum(g.map((p) => p.usd)) })).sort((a, b) => b.usd - a.usd);
  const first = ranked.find((r) => !r.g[0].otherIsApp) ?? ranked[0];
  const top = first
    ? {
        address: first.g[0].other,
        name: first.g[0].otherName,
        isApp: first.g[0].otherIsApp,
        usd: round2(first.usd),
        times: first.g.length,
        lastUsd: round2(first.g[0].usd),
        lastAt: first.g[0].at,
        share: sent > 0 ? first.usd / sent : 0,
      }
    : null;

  const big = outs.reduce<(typeof outs)[number] | null>((m, p) => (!m || p.usd > m.usd ? p : m), null);
  const months = Array.from({ length: 12 }, () => ({ in: 0, out: 0 }));
  const weekdays = Array<number>(7).fill(0);
  for (const p of list) {
    months[p.local.month][p.direction] += p.usd;
    weekdays[p.local.weekday]++;
  }
  for (const m of months) {
    m.in = round2(m.in);
    m.out = round2(m.out);
  }
  const lateNight = list.filter((p) => p.local.hour < 5).length;
  const tiny = outs.filter((p) => p.usd < 1).length;
  const busiestWeekday = maxIndex(weekdays);

  return {
    year,
    payments: list.length,
    received: round2(received),
    sent: round2(sent),
    people: new Set(list.filter((p) => !p.otherIsApp).map((p) => p.other)).size,
    activeDays: new Set(list.map((p) => `${p.local.month}-${p.local.day}`)).size,
    fees: { usd: round4(feeUsd), transactions: fees.length, percentOfSent: sent > 0 ? round2((feeUsd / sent) * 100) : null },
    top,
    biggest: big ? { usd: round2(big.usd), at: big.at, address: big.other, name: big.otherName, isApp: big.otherIsApp } : null,
    months,
    busiestMonth: maxIndex(months.map((m) => m.in + m.out)),
    weekdays,
    busiestWeekday,
    lateNight,
    tiny,
    tinyUsd: round2(sum(outs.filter((p) => p.usd < 1).map((p) => p.usd))),
    personality: personalityOf(list, timeZone),
    complete: ledger.complete,
  };
}

/** The first habit that clearly stands out. Every reason is a number from the payments given. */
export function personalityOf(payments: Payment[], timeZone: string): { name: string; why: string } | null {
  const local = localClock(timeZone);
  const list = payments.filter(counted).map((p) => ({ usd: p.usd as number, out: p.direction === "out", other: p.other, isApp: p.otherIsApp, local: local(p.at) }));
  const n = list.length;
  if (n < 5) return null;
  const outs = list.filter((p) => p.out);
  const received = sum(list.filter((p) => !p.out).map((p) => p.usd));
  const sent = sum(outs.map((p) => p.usd));
  const lateNight = list.filter((p) => p.local.hour < 5).length;
  const small = outs.filter((p) => p.usd < 1).length;
  const weekdays = Array<number>(7).fill(0);
  for (const p of list) weekdays[p.local.weekday]++;
  const busiest = maxIndex(weekdays);
  const others = new Map<string, { usd: number; times: number }>();
  for (const p of outs) {
    const o = others.get(p.other) ?? { usd: 0, times: 0 };
    others.set(p.other, { usd: o.usd + p.usd, times: o.times + 1 });
  }
  const people = new Set(outs.filter((p) => !p.isApp).map((p) => p.other));
  const top = [...others].filter(([a]) => people.has(a)).map(([, o]) => o).sort((a, b) => b.usd - a.usd)[0];

  if (lateNight / n >= 0.2) return { name: "The Night Owl", why: `${lateNight} of your ${n} payments happened after midnight and before 5am.` };
  if (outs.length >= 8 && small / outs.length >= 0.5) return { name: "The Sprinkler", why: `${small} of the ${outs.length} payments you sent were under a dollar.` };
  if (top && top.times >= 4 && top.usd / sent >= 0.5) return { name: "The Loyal One", why: `${Math.round((top.usd / sent) * 100)}% of what you sent went to one person.` };
  if (received > 0 && sent <= received * 0.6) return { name: "The Keeper", why: `You held on to ${Math.round((1 - sent / received) * 100)}% of what came in.` };
  // One busy day is not a habit: it takes three different dates.
  const dates = new Set(payments.filter((p) => counted(p) && local(p.at).weekday === busiest).map((p) => dayIn(p.at, timeZone))).size;
  if (busiest !== null && weekdays[busiest] / n >= 0.3 && dates >= 3) {
    return { name: `The ${DAYS[busiest]} Regular`, why: `${weekdays[busiest]} of your ${n} payments landed on a ${DAYS[busiest]}.` };
  }
  if (others.size >= 12) return { name: "The Connector", why: `You sent money to ${others.size} different people and apps.` };
  return { name: "The Steady Hand", why: `${n} payments, and no single habit runs the show.` };
}
