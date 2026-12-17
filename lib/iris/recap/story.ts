// The words of the recap. Every sentence is built from a number in the year's records; a moment without enough behind it is left out.
import { formatFee, resolvePersonLabel } from "@/lib/iris/adapter";
import { busiestMonth, type MomentId } from "@/lib/iris/recap/eye";
import type { YearPattern, YearReview } from "@/lib/wallet-data/insights";

/** The year with cards and links to share. */
export const RECAP_YEAR = 2026;
export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const IN = "#4ADE80";
const OUT = "#FB923C";
const LEFT = "#D6C2F5";

/** Words to colour, in the order they appear in the text. */
export type Tones = [text: string, color: string][];

interface Words {
  title: string;
  body?: string;
  tones?: Tones;
  bodyTones?: Tones;
}

/** Splits a text where its colours change. */
export function toned(text: string, tones: Tones = []): { text: string; color?: string }[] {
  const parts: { text: string; color?: string }[] = [];
  let rest = text;
  for (const [word, color] of tones) {
    const at = rest.indexOf(word);
    if (at === -1) continue;
    if (at > 0) parts.push({ text: rest.slice(0, at) });
    parts.push({ text: word, color });
    rest = rest.slice(at + word.length);
  }
  if (rest) parts.push({ text: rest });
  return parts;
}

export interface Moment {
  id: MomentId;
  /** A short line above the title, where the moment needs introducing. */
  lead?: string;
  /** What Iris says. Without amounts it says something else that is true, never a row of dots. */
  say: (amounts: boolean) => Words;
  /** The same thing as the person would say it, for a picture. Absent when it is about somebody else. */
  mine?: (amounts: boolean) => string;
  /** Colours for the picture's words. */
  mineTones?: Tones;
  /** An address the person may want to name. */
  unnamed?: string;
}

const count = (n: number, word: string) => `${n.toLocaleString("en-US")} ${word}${n === 1 ? "" : "s"}`;
/** Whole dollars once there are enough of them. */
const usd = (n: number) => `$${Math.abs(n).toLocaleString("en-US", Math.abs(n) >= 100 ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const percent = (share: number) => (share > 0.99 && share < 1 ? "99%" : share < 0.01 ? "under 1%" : `${Math.round(share * 100)}%`);
const nth = (d: number) => `${d}${d % 10 === 1 && d !== 11 ? "st" : d % 10 === 2 && d !== 12 ? "nd" : d % 10 === 3 && d !== 13 ? "rd" : "th"}`;
export const dateOf = (year: number, day: number) => new Date(Date.UTC(year, 0, 1 + day)).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });

function patternWords(p: YearPattern, y: YearReview, own: boolean, name: (address: string, own: string | null) => string | null): Pick<Moment, "say" | "mine"> {
  const on = (d: number) => dateOf(y.year, d);
  switch (p.kind) {
    case "early_money": {
      const when = p.fromDay === p.toDay ? `on the ${nth(p.fromDay)}` : `between the ${nth(p.fromDay)} and the ${nth(p.toDay)}`;
      return {
        say: () => ({ title: `Money tends to ${own ? "reach you" : "arrive"} ${when}.`, body: `${percent(p.share)} of everything that came in arrived then, across ${count(p.months, "different month")}.` }),
        mine: () => `Money finds me ${when} of the month.`,
      };
    }
    case "recurring": {
      const who = name(p.address, p.name) ?? "the same address";
      const way = p.direction === "out" ? `to ${who}` : `from ${who}`;
      return {
        say: (amounts) => ({ title: "One payment kept coming back.", body: `${amounts ? `About ${usd(p.typicalUsd)} ` : "It went "}${way}, ${p.rhythm}. It happened ${p.times} times.` }),
        mine: () => `One payment came back ${p.times} times in my ${y.year}.`,
      };
    }
    case "pace": {
      const faster = p.after > p.before;
      return {
        say: () => ({
          title: faster ? `${own ? "You" : "It"} picked up speed in July.` : `Most of ${own ? "your" : "its"} year happened before July.`,
          body: `${count(p.before, "payment")} in the first half of the year, and ${p.after.toLocaleString("en-US")} since.`,
        }),
        mine: () => (faster ? `My ${y.year} picked up speed in July.` : `Most of my ${y.year} happened before July.`),
      };
    }
    case "streak":
      return {
        say: () => ({ title: `${p.length} days in a row.`, body: `From ${on(p.from)}, ${own ? "your " : ""}money moved every single day. That was ${own ? "your" : "its"} longest streak.` }),
        mine: () => `${p.length} days in a row: my longest streak of ${y.year}.`,
      };
    case "quiet":
      return {
        say: () => ({ title: `Then it went quiet for ${p.length} days.`, body: `From ${on(p.from)} to ${on(p.to)}, nothing came in and nothing went out.` }),
        mine: () => `My ${y.year} had a ${p.length}-day break in it.`,
      };
  }
}

/** The habit behind a personality is written for its owner. About another wallet it is told from the outside. */
export const whyOf = (why: string, own: boolean) =>
  own ? why : why.replace("what you sent", "what it sent").replace("payments you sent", "payments it sent").replace("of your ", "of its ").replace(/^You /, "It ");

/**
 * The year as a story. For somebody else's wallet (`viewer` is then whoever is watching) it says "this wallet" instead
 * of "you", and nothing can be shared as if it were theirs.
 */
export function momentsOf(y: YearReview, labels: Record<string, string>, viewer: string | null = null): Moment[] {
  const own = viewer === null;
  const nameOf = (address: string, own: string | null) => (labels[address.toLowerCase()] || own ? resolvePersonLabel(address, own ?? undefined, labels) : null);
  const first = y.days.findIndex((d) => d[2] > 0);
  const moments: Moment[] = [
    {
      id: "open",
      say: () => ({
        title: `${own ? "Your" : "This wallet's"} ${y.year}, through the eyes of Iris.`,
        body: `Every line is a day. ${own ? "Your money" : "Money"} moved on ${y.activeDays} of them.${first > 30 ? ` It all starts on ${dateOf(y.year, first)}.` : ""}`,
      }),
    },
  ];

  if (y.received + y.sent > 0) {
    const net = y.received - y.sent;
    const ratio = y.received > 0 ? y.sent / y.received : null;
    const perDollar = ratio === null ? "" : ratio < 1 ? `${Math.max(1, Math.round(ratio * 100))} cents` : `$${ratio.toFixed(2)}`;
    const plain = y.sent === 0 ? "This year, money only came in." : ratio === null ? "This year, money only went out." : ratio > 100 ? "Far more went out than came in." : `For every dollar in, ${perDollar} went out.`;
    moments.push({
      id: "flow",
      say: (amounts) =>
        amounts
          ? {
              title: `${usd(y.received)} came in. ${usd(y.sent)} went out.`,
              body: Math.abs(net) < 0.01 ? "In and out came to the same." : net > 0 ? `That's ${usd(net)} more in than out.` : `That's ${usd(net)} more out than in${own ? ", so some of it was already yours" : ""}.`,
              tones: [[usd(y.received), IN], [usd(y.sent), OUT]],
              bodyTones: [[usd(net), LEFT]],
            }
          : { title: plain, body: "Green lines are days money came in. Orange lines are days it went out.", bodyTones: [["Green lines", IN], ["Orange lines", OUT]] },
      mine: (amounts) => (amounts ? `${usd(y.received)} came in and ${usd(y.sent)} went out in my ${y.year}.` : plain),
      mineTones: [[usd(y.received), IN], [usd(y.sent), OUT]],
    });
  }

  if (y.biggestDay && y.activeDays >= 3) {
    const b = y.biggestDay;
    const date = dateOf(y.year, b.day);
    moments.push({
      id: "day",
      say: (amounts) => ({
        title: `${date} was ${own ? "your" : "its"} biggest day.`,
        body: !amounts
          ? "More money moved than on any other day."
          : b.in > 0 && b.out > 0
            ? `${usd(b.in)} came in and ${usd(b.out)} went out, all in one day.`
            : b.payments === 1
              ? `One payment of ${usd(b.in + b.out)} ${b.in > 0 ? "came in" : "went out"}.`
              : `${usd(b.in + b.out)} ${b.in > 0 ? "came in" : "went out"}, over ${b.payments} payments.`,
      }),
      mine: (amounts) => (amounts ? `${usd(b.in + b.out)} moved on ${date}, the biggest day of my ${y.year}.` : `${date} was the biggest day of my ${y.year}.`),
    });
  }

  const month = busiestMonth(y);
  if (month !== null && y.monthPayments.filter((c) => c > 0).length >= 3) {
    const worth = (m: number) => y.months[m].in + y.months[m].out;
    const richest = y.busiestMonth;
    moments.push({
      id: "month",
      say: (amounts) => ({
        title: `${MONTHS[month]} was ${own ? "your" : "its"} busiest month.`,
        body:
          `${count(y.monthPayments[month], "payment")}${amounts ? `, worth ${usd(worth(month))}` : ""}.` +
          (richest !== null && richest !== month ? ` ${MONTHS[richest]} had fewer, but moved more money${amounts ? `: ${usd(worth(richest))}` : ""}.` : ""),
      }),
      mine: () => `${MONTHS[month]} was the busiest month of my ${y.year}.`,
    });
  }

  if (y.tokens.length > 0) {
    const [a, b] = y.tokens;
    moments.push({
      id: "token",
      say: () => ({
        title: `${a.token} was ${own ? "your" : "its"} go-to.`,
        body: b ? `It made up ${percent(a.share)} of the value ${own ? "you moved" : "that moved"}. ${b.token} came next with ${percent(b.share)}.` : own ? "Every payment you sent or received was in it." : "Every payment was in it.",
      }),
      mine: () => (b ? `${a.token} was my go-to in ${y.year}: ${percent(a.share)} of all I moved.` : `${a.token} did all the work in my ${y.year}.`),
    });
  }

  const weekday = y.busiestWeekday;
  if (weekday !== null && y.payments >= 10 && y.weekdays[weekday] / y.payments >= 0.2) {
    moments.push({
      id: "weekday",
      say: () => ({ title: `${own ? "Your money" : "This wallet"} loves a ${WEEKDAYS[weekday]}.`, body: `${y.weekdays[weekday]} of ${own ? "your" : "its"} ${y.payments.toLocaleString("en-US")} payments landed on one.${y.lateNight >= 3 ? ` And ${y.lateNight} happened after midnight.` : ""}` }),
      mine: () => `My money loves a ${WEEKDAYS[weekday]}.`,
    });
  }

  // The pattern may be about the same address. Then once is enough.
  if (y.top && y.top.times >= 3 && !(y.pattern?.kind === "recurring" && y.pattern.address === y.top.address)) {
    const t = y.top;
    const isViewer = viewer !== null && t.address.toLowerCase() === viewer.toLowerCase();
    const name = isViewer ? "You" : nameOf(t.address, t.name);
    moments.push({
      id: "person",
      say: (amounts) => ({
        title: name ? `${name} ${isViewer ? "were" : "was"} ${own ? "your" : "its"} number one.` : "One address stood out.",
        body: `${own ? `You sent ${name ? "" : "it "}` : isViewer ? "It sent you " : `It sent ${name ? "" : "that address "}`}${amounts ? `${usd(t.usd)} in ` : ""}${count(t.times, "payment")}, ${percent(t.share)} of all ${own ? "you" : "it"} sent.${
          name ? "" : ` The last one was ${amounts ? `${usd(t.lastUsd)} ` : ""}on ${new Date(t.lastAt).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}.`
        }`,
      }),
      unnamed: !own || name || t.isApp ? undefined : t.address,
    });
  }

  if (y.fees.transactions > 0) {
    const f = y.fees;
    const eachOne = formatFee(f.usd / f.transactions, false);
    moments.push({
      id: "fees",
      say: (amounts) => ({
        title: amounts ? `Moving it all cost ${own ? "you " : ""}${formatFee(f.usd, false)}.` : `Each move cost ${own ? "you " : ""}${eachOne}.`,
        body: `That's the network fee for ${count(f.transactions, "transaction")}${f.transactions === 1 ? "" : amounts ? `, ${eachOne} each on average` : ", on average"}. Swap and app fees aren't part of it.`,
      }),
      mine: (amounts) => (amounts ? `Moving my money all year cost me ${formatFee(f.usd, false)}.` : `${count(f.transactions, "transaction")}, ${f.transactions === 1 ? eachOne : `${eachOne} each`}. That's what it cost to move my money.`),
    });
  }

  if (y.pattern) moments.push({ id: "pattern", lead: "One thing I noticed", ...patternWords(y.pattern, y, own, nameOf) });
  // Pictures say "my" and lead to the 2026 card, so they are only for the person whose year that is.
  return own && y.year === RECAP_YEAR ? moments : moments.map((m) => ({ ...m, mine: undefined }));
}
