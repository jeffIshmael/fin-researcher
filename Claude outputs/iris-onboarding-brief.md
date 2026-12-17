# Iris: onboarding, scanning and connected screens

This describes the first-time experience in Iris as it is built today (17 December 2026). Use it to suggest a better version. The numbers match the attached image, `iris-onboarding-screens.png`.

## What Iris is

Iris is a chat app that answers questions about a crypto wallet on the Celo network, in plain language. "How much did I send last month?" "Who do I pay most?" "Get me a statement." It reads public records only. It can never move money.

Most people will open it inside **MiniPay**, a stablecoin wallet app on phones. Others open it in a normal browser. The audience is worldwide, mostly on Android phones, often on slow connections, and many are not crypto experts.

**What onboarding has to do:** make someone understand Iris in seconds, trust it with their wallet, and ask a first question.

## The flow today

| Where | Path |
|---|---|
| MiniPay | Opening (1) → three intro pages (2, 3, 4) → scanning (8) → up to three results (10, 11, 12) → ready (13) → chat (14) |
| Browser | Opening (1) → three intro pages (2, 3, 4) → sign in (5, 6, 7) → scanning (8) → results → ready → chat |

In MiniPay, someone who reads everything taps **7 buttons** before the chat: Next, Next, Proceed, Next, Next, Next, Start asking. They can leave earlier only by tapping one of the suggested questions on a result or on the ready screen. There is no Skip on the intro pages.

The intro is shown once on each device. The scan and its results are shown once for each wallet. After that, Iris opens straight into the chat and refreshes quietly in the background.

## Look and feel

- **Character:** Iris is an eye. A lavender iris with uneven fibres, a black pupil and one white highlight. She speaks as "I".
- **Her moods:** waking (opens from closed), idle (blinks), listening (looks down at what is typed), thinking (looks side to side), happy (lids soften into a smile).
- **Charts:** results are drawn as an iris too. The fibres around the pupil are the chart, and the number sits in the pupil.
- **Colours, dark theme (default):** background `#101010`, surface `#211E27`, lavender `#D6C2F5`, deeper lavender `#BDA5E5`, text white, quiet text `#A9A5AD`, money in `#4ADE80`, money out `#FB923C`, question bubble `#46308A`. A light theme exists.
- **Topic colours:** orange `#F9C07A`, mint `#93E3B0`, blue `#9CCBF7`, yellow `#F2E08A`, pink `#F5AFC9`.
- **Type:** the phone's own font (Roboto or San Francisco). Headline 36px bold, result sentence 28px bold, body 16px.
- **Layout:** one column, up to 430px wide. Everything is left-aligned. The eye or chart sits in the upper part, the words below it, and one large rounded button at the bottom.
- **Voice:** short, warm and a little playful. No crypto jargon.

## The screens

### 1. Opening

- **Shows:** only the eye, centred, on black. No words and no logo.
- **Moves:** the eye opens from closed in just under a second, then looks around while the app gets ready.
- **Leaves:** by itself, as soon as Iris is ready.

### 2. Intro, page 1 of 3

- **Shows:** a large eye (168px) that blinks and follows the finger.
- **Headline:** "I'm Iris, your personal financial agent."
- **Text:** "I help you understand your money. Ask me anything about your:"
- **List with coloured icons:** Spending, Cash flow, Recurring payments, Transactions, Fees.
- **Button:** Next. Three dots show the page. Swiping works too.

### 3. Intro, page 2 of 3

- **Headline:** "Just ask me."
- **Shows:** a drawing of a phone in which someone chats with Iris. It types and answers by itself once, for about 14 seconds, and can then be scrolled.
- **The three examples:**
  1. "Get me the transaction where I sent 50 USDC" → "Found it. You sent 50 USDC on 12 November at 14:32." with a card of details and a block explorer link.
  2. "How much have I spent on fees this month?" → "12 cents so far, across 23 transactions."
  3. "Give me this month's transaction statement" → "Here's December, with all 23 transactions in it." with a PDF.
- **Button:** Next. It works at any time, so people can leave before the examples finish.

### 4. Intro, page 3 of 3

- **Shows:** a full lavender ring chart with "?" and "your wallet" in the middle.
- **Headline:** "Now, let's see what your wallet says about you."
- **Text:** "I'll go through your last 90 days and show you what stands out. You might be surprised."
- **Small text:** "I can look, but I can never move your money."
- **Button:** Proceed.

### 5. Sign in (browser only)

MiniPay users never see this, because MiniPay already shares their wallet.

- **Headline:** "Let's get to know your wallet."
- **Text:** "Connect the one you use, then ask me anything about it."
- **Choices:** Connect a wallet (main button), then "No wallet yet? I'll make you one." above Continue with Google and an email field with Submit.
- **Small text:** "I can look, but I can never move your money." and a line agreeing to the Terms and Privacy Policy.

### 6. Email code (browser only)

- **Headline:** "Check your email."
- **Text:** "I sent a 6-digit code to jane@example.com."
- **Shows:** six boxes. The code checks itself after the last digit.
- **Below:** "Send a new code in 30s", then "Send a new code". Also "Use another way to sign in".

### 7. Wallet setup (browser only, new wallets)

- **Headline:** "Getting your wallet ready"
- **Text:** "This only takes a moment."
- **After 10 seconds:** "This is taking longer than usual." with Try again and Sign in another way.

### 8. Scanning the wallet

- **Shows:** the large eye (168px), looking from side to side as if reading.
- **Headline:** "Let me get to know your wallet."
- **Text:** "I'm going through your activity, so you can ask me anything about it."
- **One lavender line that changes as the work really progresses:**
  1. "Going through your last 90 days…"
  2. "Adding up what came in and went out…"
  3. "Seeing who you send to…"
  4. "Counting your network fees…"
- **No button,** progress bar or percentage.
- **How long:** from a few seconds to about 20 for a busy wallet. It can be longer when the server has been asleep.

### 9. Slow scan

The same screen. If nothing has come back after 8 seconds, the lavender line becomes: "I'm just waking up. This can take a minute."

### 10, 11, 12. Wallet connected: the results

Up to three results, one per screen. Each has an iris-shaped chart, one large sentence, a Next button and a quiet link with a question. Tapping the link opens the chat and asks it.

Iris picks them in this order and stops at three:

| Result | Example sentence | Chart | Question link |
|---|---|---|---|
| Money in and out, 30 days | "You sent $86.40 more than you received in the last 30 days." | Green and orange ring, "$86.40 more out" in the middle, totals underneath | "Ask: Where did it go?" or "Ask: What was the biggest payment in?" |
| Main contact, 90 days | "About a third of the money you moved in 90 days was with one contact." | Ring filled to 34% | "Ask: Who is it?" |
| Network fees, 90 days | "Your network fees came to $0.12 in 90 days." | One line per transaction, "$0.12" in the middle | "Ask: Is that a lot?" |
| Active days, 90 days | "You moved money on 17 of the last 90 days, mostly on weekdays." | Ring with 90 lines | "Ask: What patterns can you see?" |
| Main token, 90 days | "USDT made up about three quarters of the value you moved in 90 days." | Ring filled to the share | "Ask: How else do I use my wallet?" |

The last two appear only when one of the first three has nothing to show. Every sentence is a fixed template filled with real numbers. No AI writes them.

### 13. Ready

- **Shows:** a smaller eye (96px), smiling.
- **Headline:** "I know my way around your wallet now."
- **Text:** "Ask me about any payment, any month, or where it all goes."
- **Four suggested questions:** "What were my biggest transactions?", "Find my last USDT payment", "Find a payment I can't remember", "What's my money personality?"
- **Small text:** "Your first $1.00 of questions is on me." The amount depends on how active the wallet is: $1.00, $0.50, $0.25 or $0.10.
- **Button:** Start asking.

### 14. Chat home, where onboarding ends

A greeting, "What would you like to know about your money?", a "Your 2026 Wrapped" card, four suggested questions and the text box.

### 15. Empty wallet

Instead of results: a smiling eye, "I'm ready when you are.", "I couldn't find any activity here yet. Once money moves, I'll have answers for you.", "Your first $0.10 of questions is on me." and Start asking.

### 16. Scan failed

"I couldn't get to your activity just now." "Your money is fine. Try again, or go to the chat and ask me there." Buttons: Try again, Skip to the chat. Iris first retries by herself for about 80 seconds.

### 17. MiniPay didn't share the wallet

"I can't see your wallet yet." "MiniPay didn't share it with me. Try again, or close Iris and open it from MiniPay." Button: Try again.

## Weak spots to think about

1. **It's long.** Seven taps before the chat, and three of them come before Iris has shown anything about the person's own wallet.
2. **Screen 2 is a list of topics,** not a benefit someone feels. "Personal financial agent" may mean little to a first-time user.
3. **Screen 3 takes about 14 seconds** to play, in small text. The examples are useful but not exciting, and transaction details such as a hash are technical.
4. **Screens 4 and 8 say nearly the same thing:** "let's see what your wallet says", then "let me get to know your wallet". In the browser, screen 5 says it a third time.
5. **The scan is a wait.** The eye moves and one line changes, but nothing appears on screen that builds anticipation or shows progress.
6. **The results are correct, but not all are surprising.** Screen 4 promises "You might be surprised", and then one of the three is usually network fees of a few cents.
7. **The ready screen and the chat home nearly repeat each other.** Both show an eye, a headline and four suggested questions.
8. **The free balance is easy to miss,** and it doesn't say what happens when it runs out.
9. **The 2026 Wrapped is the most exciting thing in Iris,** and onboarding never mentions it.

## What must stay true

**MiniPay rules**
- Never show a Connect button or ask for a signature inside MiniPay. The wallet is already connected.
- Never show wallet addresses inside MiniPay. Use "Contact 4821" or a name the person chose.
- Links must open in the same window.

**Iris's own rules**
- Keep the eye as the character, and the black and lavender look.
- Never promise what Iris can't do. She can't send, swap, earn, or give investment advice.
- "I can look, but I can never move your money" must be clear before the scan.
- Examples must be clearly examples until the person's own wallet has been read.
- Iris can't know **why** a payment was made, or who is behind an address.
- Must work on a small phone (360 × 640), with the text enlarged, and for people who turn animations off.
- Keep it light. Large videos and heavy 3D are out, because many people have slow connections.
- Simple English that is easy to translate.

**What a scan knows, so a new result can use it**
- 90 days: number of transactions, active days, wallet age, money in and out, main token and its share, weekday or weekend habit, the top five contacts with amounts, and network fees.
- 30 days: money in and out.
- Available with an extra lookup: month by month, a typical month, payments that repeat and the next due date, biggest payments, longest streak, money personality such as "The Night Owl", and the 2026 Wrapped.

## What I want from you

Suggest a better version of these screens. I'll give your answer to my developer as a markdown file, so please be specific:

1. **The new flow** for MiniPay and for the browser, with the number of taps to the first question. Say which screens you removed or merged, and why.
2. **Each screen, in order:** its one job, the exact words (headline, text, buttons), what is drawn, what moves and for how long, and what each tap does.
3. **The scanning screen in detail:** what people see at 0, 3, 8 and 20 seconds, and what happens when it finishes early.
4. **The results:** which ones to show, in which order, the exact sentence for each, and what to show when there is little activity.
5. **The special cases:** empty wallet, failed scan, slow scan, and MiniPay not sharing the wallet.
6. **One idea that makes it memorable,** built from the eye.

Keep every sentence short. Where you're unsure, give two options and say which you prefer.
