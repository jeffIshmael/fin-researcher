// How Iris introduces herself, and the questions she suggests.
export const INTRO_TITLE = "Your money has a story. Let's understand it.";
export const INTRO_BODY = "I'm Iris. Ask me anything about your wallet, and I'll help you make sense of it.";
/** An example, always shown as one. It promises an answer without pretending to know the wallet already. */
export const INTRO_EXAMPLE = {
  ask: "Where did my money go last month?",
  answer: "Let's look at what came in, what went out and where most of it went.",
};
export const INTRO_PROMISE = "I can look, but I can never move your money.";

/** Shows that Iris can look beyond the person's own wallet. She asks for the address after. */
export const EXTERNAL_WALLET_QUESTION = "What's the 2026 Wrapped of an external wallet?";

/** Every question here is one Iris can really answer. */
export function startersFor(token: string | undefined, pick: number): string[] {
  const from = (xs: string[]) => xs[pick % xs.length];
  return [
    from(["Find a payment I can't remember", "What were my biggest transactions?", token ? `Find my last ${token} payment` : "What was my last payment?"]),
    from(["How much did I send this month?", "How much did I receive this month?", "What's a normal month for me?"]),
    from(["Where does most of my money go?", "Do I pay anyone regularly?", "Get me a statement for this month", "What's my money personality?", "How much have I paid in network fees?", "Who do I send the most money to?", "Roast my spending"]),
    EXTERNAL_WALLET_QUESTION,
  ];
}
