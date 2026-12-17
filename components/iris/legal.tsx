import { CONTACT_URL } from "@/lib/iris/links";

// The same words are shown inside Iris and on /terms and /privacy. Keep them true: change them when what Iris stores or charges changes.

type DocId = "terms" | "privacy";
interface Doc {
  title: string;
  intro: string;
  parts: { title: string; text?: string; list?: string[] }[];
}

const UPDATED = "17 December 2026";

const DOCS: Record<DocId, Doc> = {
  terms: {
    title: "Terms of Service",
    intro: "These are the rules for using Iris. By using Iris, you agree to them.",
    parts: [
      {
        title: "Who runs Iris",
        text: "Iris is made and run by the OnFRA team. You may open it inside MiniPay, but Iris is a separate service. It isn't run by MiniPay or Opera, and they aren't responsible for it.",
      },
      {
        title: "What Iris does",
        text: "Iris reads the public activity of a Celo wallet and answers questions about it in plain words. Iris can't move your money. Nothing leaves your wallet unless you approve a payment there yourself.",
      },
      {
        title: "Not financial advice",
        text: "Iris explains what happened. It doesn't tell you what to buy, sell or invest in, and a statement from Iris isn't a bank document or a tax document. Please decide for yourself, or ask a professional.",
      },
      {
        title: "Answers can be wrong",
        text: "Figures are worked out from public records. The wording is written by AI, which can make mistakes, and the records can be late or incomplete. Check anything important on a block explorer before you act on it.",
      },
      {
        title: "Your AI balance",
        list: [
          "Every answer uses up some of your AI balance. How much depends on how long the question and answer are.",
          "A new wallet gets a small free balance. It has no cash value.",
          "You can add to it with USDT, USDC or USDm. The minimum is shown before you pay.",
          "It only pays for answers from Iris. It can't be sent to someone else or taken back out to your wallet.",
          "If you paid and it wasn't added, or you think you were charged wrongly, contact us and we'll look into it.",
        ],
      },
      {
        title: "Keep your wallet safe",
        text: "You're responsible for your wallet and phone. We will never ask for your PIN, password or recovery phrase, in Iris or on Telegram.",
      },
      {
        title: "Please don't",
        list: [
          "Use Iris for anything illegal, or to harass or track someone.",
          "Try to break Iris, get around its limits, or use someone else's balance.",
        ],
      },
      {
        title: "When something goes wrong",
        text: "We work to keep Iris running and correct, but we can't promise it will always be available or free of mistakes. As far as the law allows, we aren't responsible for losses that come from relying on an answer, from your wallet or network, or from Iris being unavailable. Nothing here takes away rights that the law gives you.",
      },
      {
        title: "Changes",
        text: "Iris will change, and these terms may too. The date at the top shows the latest version. If a change is important, we'll say so in Iris.",
      },
    ],
  },
  privacy: {
    title: "Privacy Policy",
    intro: "What Iris knows about you, why, and how to remove it.",
    parts: [
      {
        title: "What we save",
        list: [
          "Your wallet address, when you joined and when you last used Iris.",
          "Your questions and Iris's answers, so you can find them again and we can make Iris better.",
          "Your AI balance, what you added and what each answer cost.",
          "Whether you use MiniPay or a browser, and a random code for that device. The code stops other people from using your balance.",
          "If you sign in with Google or email: your email address.",
        ],
      },
      {
        title: "What stays on your phone",
        text: "The names you give people, your settings and a copy of your first scan. A name only leaves your phone if you type it in a question.",
      },
      {
        title: "What we never see",
        text: "Your PIN, password, recovery phrase, private keys, contacts or messages.",
      },
      {
        title: "What is already public",
        text: "Payments on Celo are public. Anyone can look up a wallet address and see them, with or without Iris. Iris reads the same public records.",
      },
      {
        title: "Who helps us run Iris",
        text: "We don't sell your information or use it for ads. These services handle some of it so that Iris can work:",
        list: [
          "OpenAI writes the answers. It gets your question, recent messages in that chat and the wallet activity needed to answer.",
          "Privy handles sign-in and wallets outside MiniPay.",
          "Vercel, Render and Neon host Iris and its database. Like any website host, they see your internet address. We use it to prevent misuse and don't keep it with your account.",
          "Blockscout and Celo's public network give us the wallet records.",
        ],
      },
      {
        title: "Statements",
        text: "Statements are made when you ask, and we don't keep a copy. In MiniPay you also get a link that works for one day. Anyone who has the link can open the statement, so share it with care.",
      },
      {
        title: "Your 2026 recap",
        text: "A recap is only shared if you share it. The link itself holds what the card says, such as your number of payments and busiest month, and the amounts only if you switch them on. It never holds your wallet address or anyone's name. We don't store it, so we can't take back a link you have already sent.",
      },
      {
        title: "Deleting your information",
        text: "In Settings, \"Delete my names and chats\" erases the names on your phone and the words of your questions and answers on our server. If this device hasn't been confirmed as yours, it erases only what was asked from it. We keep your balance and payment history so your money stays correct. To see or delete anything else, such as your email, contact us.",
      },
      {
        title: "Cookies",
        text: "Iris uses one cookie of its own, for the device code above. Outside MiniPay, Privy may use its own to keep you signed in. There are no advertising cookies.",
      },
      {
        title: "Changes",
        text: "If we change what we collect, we'll update this page and its date.",
      },
    ],
  },
};

export const legalTitle = (id: DocId) => DOCS[id].title;

export function LegalText({ id }: { id: DocId }) {
  const doc = DOCS[id];
  return (
    <div className="type-body text-text-muted">
      <p className="type-small">Last updated {UPDATED}</p>
      <p className="mt-3 text-text">{doc.intro}</p>
      {doc.parts.map((p) => (
        <section key={p.title} className="mt-7">
          <h2 className="type-headline text-text">{p.title}</h2>
          {p.text && <p className="mt-1.5">{p.text}</p>}
          {p.list && (
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              {p.list.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
      <section className="mt-7">
        <h2 className="type-headline text-text">Support</h2>
        <p className="mt-1.5">
          Questions or problems? Message us on{" "}
          <a href={CONTACT_URL} className="font-semibold text-accent underline underline-offset-4">
            Telegram
          </a>
          . Other people are in the group too, so don&apos;t post anything private there.
        </p>
      </section>
    </div>
  );
}
