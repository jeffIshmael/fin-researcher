/** Networks Iris can read. Add one here and it appears in the chat header. The AI balance is shared by all of them. */
export const CHAINS = [{ id: "celo", name: "Celo", logo: "/images/celo-logo.png" }] as const;

export type Chain = (typeof CHAINS)[number];
