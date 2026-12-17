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
  /** Every day of the year, 1 January first: dollars in, dollars out, payments. */
  days: [number, number, number][];
  /** The day the most money moved, both ways together. */
  biggestDay: { day: number; in: number; out: number; payments: number } | null;
  monthPayments: number[];
  /** Share of the dollars that moved, biggest first. */
  tokens: { token: string; share: number }[];
  /** The days money went to the number one. */
  topDays: number[];
  pattern: YearPattern | null;
  /** CELO is in the totals, at today's price. */
  usesCelo: boolean;
}

/** Something that stands out, with the days it is based on. Facts only: the words are chosen where it is shown. */
export type YearPattern =
  | { kind: "early_money"; fromDay: number; toDay: number; share: number; months: number; days: number[] }
  | { kind: "recurring"; direction: "in" | "out"; address: string; name: string | null; rhythm: string; times: number; typicalUsd: number; days: number[] }
  | { kind: "pace"; before: number; after: number; days: number[] }
  | { kind: "streak"; length: number; from: number; days: number[] }
  | { kind: "quiet"; length: number; from: number; to: number; days: number[] };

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

interface DayPayment {
  usd: number;
  direction: "in" | "out";
  other: string;
  otherName: string | null;
  day: number;
  month: number;
  date: number;
}

const unique = (xs: number[]) => [...new Set(xs)].sort((a, b) => a - b);

/** The strongest pattern the year supports, or none. Each has to clear a bar that chance would rarely reach. */
function patternOf(list: DayPayment[], ledger: Ledger, now: number): YearPattern | null {
  // Money that arrives in the same few days of most months.
  const ins = list.filter((p) => p.direction === "in");
  const total = sum(ins.map((p) => p.usd));
  let best: Extract<YearPattern, { kind: "early_money" }> | null = null;
  for (let d = 1; d <= 27; d++) {
    const hit = ins.filter((p) => p.date >= d && p.date <= d + 4);
    const share = total > 0 ? sum(hit.map((p) => p.usd)) / total : 0;
    const months = new Set(hit.map((p) => p.month)).size;
    if (months >= 4 && share >= 0.6 && (!best || share > best.share)) {
      const dates = hit.map((p) => p.date);
      best = { kind: "early_money", fromDay: Math.min(...dates), toDay: Math.max(...dates), share, months, days: unique(hit.map((p) => p.day)) };
    }
  }
  if (best) return best;

  // The same address, at a steady pace.
  for (const r of findRecurring(ledger, now)) {
    if (r.rhythm.startsWith("about")) continue;
    const hit = list.filter((p) => p.other === r.address && p.direction === r.direction && Math.abs(p.usd - r.typical_usd) <= r.typical_usd * 0.5);
    const days = unique(hit.map((p) => p.day));
    if (days.length >= 4) return { kind: "recurring", direction: r.direction, address: r.address, name: r.name, rhythm: r.rhythm, times: days.length, typicalUsd: r.typical_usd, days };
  }

  const active = unique(list.map((p) => p.day));
  if (!ledger.complete || active.length < 5) return null;

  // One half of the year at least twice as busy as the other. Only for wallets that were there for both.
  const half = 181;
  const before = list.filter((p) => p.day < half).length;
  const after = list.length - before;
  if (active[0] < 90 && active[active.length - 1] >= half && list.length >= 14 && Math.max(before, after) >= 2 * Math.min(before, after)) {
    return { kind: "pace", before, after, days: active.filter((d) => (after > before ? d >= half : d < half)) };
  }

  let run = { length: 1, from: active[0] };
  let gap = { length: 0, from: 0, to: 0 };
  for (let i = 1, start = active[0]; i < active.length; i++) {
    if (active[i] !== active[i - 1] + 1) start = active[i];
    if (active[i] - start + 1 > run.length) run = { length: active[i] - start + 1, from: start };
    if (active[i] - active[i - 1] - 1 > gap.length) gap = { length: active[i] - active[i - 1] - 1, from: active[i - 1] + 1, to: active[i] - 1 };
  }
  const span = (from: number, length: number) => Array.from({ length }, (_, i) => from + i);
  if (run.length >= 5) return { kind: "streak", ...run, days: span(run.from, run.length) };
  if (gap.length >= 30) return { kind: "quiet", ...gap, days: span(gap.from, gap.length) };
  return null;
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
  const firstDay = Date.UTC(year, 0, 1);
  const dayOf = (p: (typeof list)[number]) => Math.round((Date.UTC(year, p.local.month, p.local.day) - firstDay) / DAY);
  const days = Array.from({ length: Math.round((Date.UTC(year + 1, 0, 1) - firstDay) / DAY) }, (): [number, number, number] => [0, 0, 0]);
  const monthPayments = Array<number>(12).fill(0);
  const tokenUsd = new Map<string, number>();
  for (const p of list) {
    const d = days[dayOf(p)];
    d[p.direction === "in" ? 0 : 1] += p.usd;
    d[2]++;
    monthPayments[p.local.month]++;
    tokenUsd.set(p.token, (tokenUsd.get(p.token) ?? 0) + p.usd);
  }
  for (const d of days) {
    d[0] = round2(d[0]);
    d[1] = round2(d[1]);
  }
  const bigDay = maxIndex(days.map((d) => d[0] + d[1]));
  const moved = received + sent;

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
    days,
    biggestDay: bigDay === null ? null : { day: bigDay, in: days[bigDay][0], out: days[bigDay][1], payments: days[bigDay][2] },
    monthPayments,
    tokens: [...tokenUsd].map(([token, usd]) => ({ token, share: moved > 0 ? usd / moved : 0 })).sort((a, b) => b.share - a.share),
    topDays: top ? unique(outs.filter((p) => p.other === top.address).map(dayOf)) : [],
    pattern: patternOf(
      list.map((p) => ({ usd: p.usd, direction: p.direction, other: p.other, otherName: p.otherName, day: dayOf(p), month: p.local.month, date: p.local.day })),
      ledger,
      Date.now(),
    ),
    usesCelo: tokenUsd.has("CELO"),
  };
}

const dayName = (year: number, day: number) => new Date(Date.UTC(year, 0, 1 + day)).toISOString().slice(0, 10);

/** The recap in the few facts an answer needs. The picture of every day stays out. */
export function yearFacts(y: YearReview) {
  const p = y.pattern;
  // When two months tie, the one that moved more money, as in the recap itself.
  const worth = (m: number) => y.months[m].in + y.months[m].out;
  const most = Math.max(...y.monthPayments);
  const busiest = most > 0 ? y.monthPayments.flatMap((n, m) => (n === most ? [m] : [])).sort((a, b) => worth(b) - worth(a))[0] : null;
  return {
    year: y.year,
    payments: y.payments,
    active_days: y.activeDays,
    received_usd: y.received,
    sent_usd: y.sent,
    personality: y.personality,
    biggest_day: y.biggestDay && { date: dayName(y.year, y.biggestDay.day), in_usd: y.biggestDay.in, out_usd: y.biggestDay.out },
    busiest_month: busiest === null ? null : { month: `${y.year}-${String(busiest + 1).padStart(2, "0")}`, payments: y.monthPayments[busiest] },
    busiest_weekday: y.busiestWeekday === null ? null : { day: DAYS[y.busiestWeekday], payments: y.weekdays[y.busiestWeekday] },
    favourite_token: y.tokens[0] ? { token: y.tokens[0].token, share_percent: Math.round(y.tokens[0].share * 100) } : null,
    sent_most_to: y.top && { address: y.top.address, name: y.top.name, usd: y.top.usd, times: y.top.times },
    network_fees_usd: y.fees.usd,
    pattern: !p
      ? null
      : p.kind === "early_money"
        ? { seen: "money arrives on the same days of the month", from_day: p.fromDay, to_day: p.toDay, share_percent: Math.round(p.share * 100), months: p.months }
        : p.kind === "recurring"
          ? { seen: "a payment that repeats", direction: p.direction, with: p.address, rhythm: p.rhythm, times: p.times, typical_usd: p.typicalUsd }
          : p.kind === "pace"
            ? { seen: "one half of the year was much busier", payments_january_to_june: p.before, payments_since_july: p.after }
            : { seen: p.kind === "streak" ? "longest run of days in a row" : "longest quiet stretch", days: p.length, from: dayName(y.year, p.from) },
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
  if (top && top.times >= 4 && top.usd / sent >= 0.5) return { name: "The Loyal One", why: `${Math.round((top.usd / sent) * 100)}% of what you sent went to one address.` };
  if (received > 0 && sent <= received * 0.6) return { name: "The Keeper", why: `You held on to ${Math.round((1 - sent / received) * 100)}% of what came in.` };
  // One busy day is not a habit: it takes three different dates.
  const dates = new Set(payments.filter((p) => counted(p) && local(p.at).weekday === busiest).map((p) => dayIn(p.at, timeZone))).size;
  if (busiest !== null && weekdays[busiest] / n >= 0.3 && dates >= 3) {
    return { name: `The ${DAYS[busiest]} Regular`, why: `${weekdays[busiest]} of your ${n} payments landed on a ${DAYS[busiest]}.` };
  }
  if (others.size >= 12) return { name: "The Connector", why: `You sent money to ${others.size} different people and apps.` };
  return { name: "The Steady Hand", why: `${n} payments, and no single habit runs the show.` };
}
