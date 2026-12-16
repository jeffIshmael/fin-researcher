// Turns a ledger into what the menu pages show. Plain arithmetic, run in the browser, so dates follow the person's clock.
import { counted, findRecurring } from "@/lib/wallet-data/insights";
import type { Ledger, Payment } from "@/lib/wallet-data/ledger";

const DAY = 86_400_000;
const total = (ps: Payment[]) => ps.reduce((s, p) => s + (p.usd ?? 0), 0);
const pad = (n: number) => String(n).padStart(2, "0");

/** "2026-12", on the person's own calendar. */
export function monthOf(at: number): string {
  const d = new Date(at);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}
const dayOf = (at: number) => `${monthOf(at)}-${pad(new Date(at).getDate())}`;

export function recentMonths(n: number, now: number): string[] {
  const d = new Date(now);
  return Array.from({ length: n }, (_, i) => monthOf(new Date(d.getFullYear(), d.getMonth() - (n - 1 - i), 1).getTime()));
}

// ---------- Transactions ----------

/** One line in the list. A swap is one line, even though the records hold both sides of it. */
export interface Entry {
  payment: Payment;
  got: { token: string; amount: number } | null;
}

export function entriesOf(payments: Payment[]): Entry[] {
  const swaps = new Map<string, Payment[]>();
  for (const p of payments) if (p.swap) swaps.set(p.hash, [...(swaps.get(p.hash) ?? []), p]);
  const done = new Set<string>();
  return payments.flatMap((p): Entry[] => {
    if (!p.swap) return [{ payment: p, got: null }];
    if (done.has(p.hash)) return [];
    done.add(p.hash);
    const legs = swaps.get(p.hash) ?? [];
    const biggest = (d: "in" | "out") => legs.filter((l) => l.direction === d).sort((a, b) => (b.usd ?? b.amount) - (a.usd ?? a.amount))[0];
    const gave = biggest("out");
    const got = legs.filter((l) => l.direction === "in" && l.token !== gave?.token).sort((a, b) => (b.usd ?? b.amount) - (a.usd ?? a.amount))[0];
    return gave && got ? [{ payment: gave, got: { token: got.token, amount: got.amount } }] : [{ payment: p, got: null }];
  });
}

// ---------- Money Flow ----------

export interface Stream {
  id: string;
  /** Null for everyone who does not have a stream of their own. */
  address: string | null;
  name: string | null;
  isApp: boolean;
  /** How many people and apps are in this stream. */
  members: number;
  usd: number;
  times: number;
  biggest: number;
  lastAt: number;
}

export interface Flow {
  received: number;
  sent: number;
  sources: Stream[];
  places: Stream[];
  swaps: number;
  /** Transfers of tokens with no trusted price. They are never in the totals. */
  unpriced: number;
}

const STREAMS = 4;

function streams(payments: Payment[]): Stream[] {
  const groups = new Map<string, Payment[]>();
  for (const p of payments) groups.set(p.other, [...(groups.get(p.other) ?? []), p]);
  const make = (id: string, ps: Payment[], members: number): Stream => ({
    id,
    address: members === 1 ? ps[0].other : null,
    name: members === 1 ? ps[0].otherName : null,
    isApp: members === 1 && ps[0].otherIsApp,
    members,
    usd: total(ps),
    times: ps.length,
    biggest: Math.max(...ps.map((p) => p.usd ?? 0)),
    lastAt: Math.max(...ps.map((p) => p.at)),
  });
  const ranked = [...groups].map(([id, ps]) => make(id, ps, 1)).sort((a, b) => b.usd - a.usd);
  if (ranked.length <= STREAMS) return ranked;
  const rest = ranked.slice(STREAMS - 1);
  return [...ranked.slice(0, STREAMS - 1), make("others", rest.flatMap((r) => groups.get(r.id) ?? []), rest.length)];
}

export function flowOf(ledger: Ledger, month: string): Flow {
  const all = ledger.payments.filter((p) => monthOf(p.at) === month);
  const real = all.filter(counted);
  const ins = real.filter((p) => p.direction === "in");
  const outs = real.filter((p) => p.direction === "out");
  return {
    received: total(ins),
    sent: total(outs),
    sources: streams(ins),
    places: streams(outs),
    swaps: new Set(all.filter((p) => p.swap).map((p) => p.hash)).size,
    unpriced: all.filter((p) => !p.swap && p.usd === null).length,
  };
}

// ---------- People ----------

export interface Contact {
  address: string;
  name: string | null;
  isApp: boolean;
  sent: number;
  received: number;
  times: number;
  firstAt: number;
  lastAt: number;
  lastUsd: number;
  lastDirection: "in" | "out";
  /** First seen in the last 30 days. */
  isNew: boolean;
  /** Used to come up often, then stopped. */
  quiet: boolean;
  /** "monthly", "weekly", … when the payments keep a steady pace. */
  rhythm: string | null;
}

export function contactsOf(ledger: Ledger, now: number): Contact[] {
  const rhythms = new Map(findRecurring(ledger, now).filter((r) => r.next_expected !== null).map((r) => [r.address, r.rhythm]));
  const groups = new Map<string, Payment[]>();
  for (const p of ledger.payments) if (counted(p)) groups.set(p.other, [...(groups.get(p.other) ?? []), p]);
  return [...groups.values()]
    .map((ps): Contact => {
      const [last] = ps; // newest first
      const firstAt = ps[ps.length - 1].at;
      return {
        address: last.other,
        name: last.otherName,
        isApp: last.otherIsApp,
        sent: total(ps.filter((p) => p.direction === "out")),
        received: total(ps.filter((p) => p.direction === "in")),
        times: ps.length,
        firstAt,
        lastAt: last.at,
        lastUsd: last.usd ?? 0,
        lastDirection: last.direction,
        isNew: now - firstAt <= 30 * DAY,
        quiet: ps.length >= 3 && now - last.at > 45 * DAY,
        rhythm: rhythms.get(last.other) ?? null,
      };
    })
    .sort((a, b) => b.sent + b.received - (a.sent + a.received));
}

// ---------- Tokens ----------

export interface TokenUse {
  token: string;
  moved: number;
  times: number;
  /** Where most of it went when sent. Null when it was only received or swapped. */
  mostlyTo: "people" | "apps" | null;
}

export interface SwapPair {
  from: string;
  to: string;
  times: number;
  /** Of what was given, when it has a trusted price. */
  usd: number;
}

export function tokenUseOf(ledger: Ledger): TokenUse[] {
  const groups = new Map<string, Payment[]>();
  for (const p of ledger.payments) if (counted(p)) groups.set(p.token, [...(groups.get(p.token) ?? []), p]);
  return [...groups]
    .map(([token, ps]): TokenUse => {
      const outs = ps.filter((p) => p.direction === "out");
      const toApps = outs.filter((p) => p.otherIsApp).length;
      return { token, moved: total(ps), times: ps.length, mostlyTo: outs.length === 0 ? null : toApps > outs.length / 2 ? "apps" : "people" };
    })
    .sort((a, b) => b.moved - a.moved);
}

export function swapPairsOf(ledger: Ledger): SwapPair[] {
  const pairs = new Map<string, SwapPair>();
  for (const { payment, got } of entriesOf(ledger.payments)) {
    if (!got) continue;
    const key = `${payment.token}>${got.token}`;
    const pair = pairs.get(key) ?? { from: payment.token, to: got.token, times: 0, usd: 0 };
    pair.times++;
    pair.usd += payment.usd ?? 0;
    pairs.set(key, pair);
  }
  return [...pairs.values()].sort((a, b) => b.times - a.times);
}

// ---------- Your Iris ----------

export interface EyeDay {
  at: number;
  usd: number;
  /** The token that moved most that day. Null on a quiet day. */
  token: string | null;
}

/** The last days of activity, oldest first: one fibre of the eye each. */
export function eyeDaysOf(ledger: Ledger, days: number, now: number): EyeDay[] {
  const byDay = new Map<string, Payment[]>();
  for (const p of ledger.payments) if (p.usd !== null) byDay.set(dayOf(p.at), [...(byDay.get(dayOf(p.at)) ?? []), p]);
  const today = new Date(now);
  return Array.from({ length: days }, (_, i) => {
    const at = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (days - 1 - i), 12).getTime();
    const ps = byDay.get(dayOf(at)) ?? [];
    const tokens = new Map<string, number>();
    for (const p of ps) tokens.set(p.token, (tokens.get(p.token) ?? 0) + (p.usd ?? 0));
    return { at, usd: total(ps), token: [...tokens].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null };
  });
}

/** Payments by weekday (Monday first) and part of the day (night, morning, afternoon, evening). */
export function rhythmOf(payments: Payment[]): number[][] {
  const grid = Array.from({ length: 4 }, () => Array<number>(7).fill(0));
  for (const p of payments) {
    if (!counted(p)) continue;
    const d = new Date(p.at);
    grid[Math.floor(d.getHours() / 6)][(d.getDay() + 6) % 7]++;
  }
  return grid;
}

export interface Changes {
  sent: { now: number; before: number };
  received: { now: number; before: number };
  newContacts: number;
  quiet: number;
}

/** This month so far, against the same days of last month. */
export function changesOf(ledger: Ledger, contacts: Contact[], now: number): Changes {
  const d = new Date(now);
  const start = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
  const lastStart = new Date(d.getFullYear(), d.getMonth() - 1, 1).getTime();
  const lastEnd = Math.min(start - 1, lastStart + (now - start));
  const sumOf = (direction: "in" | "out", from: number, to: number) =>
    total(ledger.payments.filter((p) => counted(p) && p.direction === direction && p.at >= from && p.at <= to));
  return {
    sent: { now: sumOf("out", start, now), before: sumOf("out", lastStart, lastEnd) },
    received: { now: sumOf("in", start, now), before: sumOf("in", lastStart, lastEnd) },
    newContacts: contacts.filter((c) => c.firstAt >= start).length,
    quiet: contacts.filter((c) => c.quiet && now - c.lastAt <= 90 * DAY).length,
  };
}
