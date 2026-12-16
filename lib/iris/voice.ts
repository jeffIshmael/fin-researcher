// How Iris introduces herself, and the questions she suggests.
export const INTRO_TITLE = "I'm Iris, your personal financial agent.";
export const INTRO_BODY = "I help you understand your money. Ask me anything about your:";
export const INTRO_PROMISE = "I can look, but I can never move your money.";

/** Shows that Iris can look beyond the person's own wallet. She asks for the address after. */
export const EXTERNAL_WALLET_QUESTION = "What's the monthly income of an external wallet?";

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
