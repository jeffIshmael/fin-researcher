# Iris: Product Positioning, Onboarding & UX Copy Brief

## Purpose

Refine the **wording, product messaging, onboarding experience, and post-scan experience** across Iris.

The existing UI and visual design are in a good place. **Do not redesign the interface or change the established visual direction.** Focus on how Iris introduces itself, how it explains its value, what it says to users, and how it makes the experience feel useful, personal, and engaging.

The goal is for a new user to quickly understand that Iris is their **personal financial agent**: they can ask questions about their wallet and money, retrieve specific transactions, understand their activity, and request useful financial information in plain language.

## 1. Product positioning

Iris is a personal financial agent that helps people understand their money and wallet activity.

It is not just a chatbot, a generic AI assistant, or a transaction list. Users should feel that they have an intelligent assistant that can investigate wallet activity, find specific information, explain what happened, and turn raw transaction data into clear answers.

**Core positioning**

> Iris is your personal financial agent. Ask about your money, find transactions, understand your spending, and make sense of your wallet activity.

**Tagline**

> Understand your money.

Keep the language approachable, confident, intelligent, and human. Avoid making Iris sound overly technical, corporate, robotic, or like a crypto analytics dashboard.

## 2. Introducing Iris

The onboarding should make it immediately clear what Iris does and why someone would want to use it.

**Suggested headline**

> Meet Iris, your personal financial agent.

**Suggested supporting copy**

> Understand your money without digging through transaction lists. Ask Iris about your wallet, find specific transactions, track your spending, and get clear answers about where your money goes.

A more conversational alternative:

> Hi, I'm Iris. I help you make sense of your money. Ask me what you received, what you sent, where your money went, or find a transaction you can't remember.

Use the version that best fits the existing onboarding layouts. Keep it concise enough for mobile screens. Do not add unnecessary onboarding steps just to fit more explanation.

## 3. The chat homepage

The homepage is primarily the **chat experience**. It should not be redesigned into a financial dashboard or filled with financial figures and insight cards.

Its job is to make users curious about what they can ask Iris.

Possible chat invitation:

> What would you like to know about your money?

Or:

> Ask Iris anything about your wallet.

Show a carefully selected set of sample questions. These should feel like real things a person would want Iris to do, not generic chatbot prompts.

### Suggested sample questions

**Find a transaction**
- "Find the transaction where I sent 50 USDC."
- "Show me the last USDC payment I made."
- "Find the transaction where I received $100."

**Understand my money**
- "How much money did I send this month?"
- "How much did I receive this week?"
- "What's my net cash flow this month?"

**Explore my activity**
- "Where does most of my money go?"
- "Which token do I use most?"
- "Have I been sending more money than last month?"

**Fees and recurring activity**
- "How much have I paid in network fees this month?"
- "Do I regularly send money to the same address?"
- "Which address have I sent the most money to?"

Select a small number of prompts for the actual homepage, based on the available space. Rotate or vary them if the existing design supports it. Prioritise prompts that demonstrate Iris's range and make users think, "I didn't know I could ask that."

Do not show all these examples at once.

## 4. Make transaction retrieval a standout capability

This is an important part of Iris's identity and should be visible in onboarding, sample prompts, and relevant post-scan suggestions.

Users should be able to describe a transaction naturally and have Iris find the matching record.

For example:

> Find the transaction where I sent 50 USDC.

When a matching transaction is found, Iris should present a clear transaction result with relevant details, such as:
- Token and amount
- Whether it was sent or received
- Date and time
- Sender and recipient addresses, where available
- Transaction hash
- Network
- Transaction status
- Network fee, where available
- A link to view the transaction on the relevant block explorer, where supported

The result should make it easy to identify the exact transaction and inspect its details. Do not merely respond with a paragraph saying that a transaction was found.

Other useful examples:
- "Get me my transaction history for this month."
- "Show me all the USDC transactions from last week."
- "Find the transaction where I received 25 USDC."
- "Get me a transaction statement for this month."

Only advertise transaction statements, exports, or downloadable formats if that functionality is actually implemented. If supported, make it feel like a useful action Iris can perform, not just another analytics answer.

## 5. Onboarding and post-scan experience

Review the wording across the onboarding screens and the screens users see after their wallet has been scanned.

These moments should feel like Iris has started understanding the user's wallet and is ready to help. Avoid generic success messages such as "Scan complete" or "Your wallet has been analysed" as the only communication.

### Before or during the scan

Keep the messaging reassuring and clear. Explain what Iris is doing without exposing implementation details or making unsupported promises.

Possible direction:

> Let's get to know your wallet.

> Iris is looking through your wallet activity so it can help you understand your transactions and money movements.

Use progress messages only when they correspond to real stages or work being performed. Do not imply that a scan is complete before it is.

### After the scan

The post-scan experience should feel like a small reveal: Iris has prepared the user to start exploring their wallet.

**Possible headline**

> Your wallet, understood.

**Possible supporting copy**

> Your wallet is ready to explore. Ask Iris about your transactions, spending, incoming funds, network fees, or anything you want to understand.

**Possible prompts**
- "Give me an overview of my wallet."
- "What were my biggest transactions?"
- "How much did I send and receive?"
- "Find my most recent USDC transfer."
- "What patterns can you see in my activity?"

Use the existing design to present a few engaging starting points. Do not invent wallet statistics or personalised observations. Any amount, trend, token insight, or transaction shown must come from actual scan results. If the scan does not provide enough data for a particular insight, do not show it.

The experience should invite the user into the chat, rather than feel like a static report they have to interpret alone.

## 6. How Iris should speak

Use a personal, clear, conversational voice.

Prefer:
- "You sent $120 this month."
- "You received $340 this week."
- "You've sent money to this address 8 times."
- "Your network fees came to $2.40 this month."

Avoid unnecessarily technical language:
- "Your outgoing transfer volume was $120."
- "Your wallet recorded an increase in outbound transaction activity."
- "The queried address appears in eight outbound transfer events."

Technical details still matter when the user asks for them or when presenting a transaction record. Make explanations easy to understand without hiding useful information.

### Voice principles

1. **Personal:** Speak directly to the user and their wallet activity.
2. **Clear:** Prefer everyday language over blockchain jargon.
3. **Useful:** Give the answer first, then supporting detail.
4. **Specific:** Include relevant amounts, dates, tokens, and transaction references when available.
5. **Non-judgmental:** Describe activity without criticising how someone uses their money.
6. **Honest:** Distinguish verified wallet data from estimates, interpretations, or possible explanations.
7. **Concise:** Avoid long introductions and repetitive disclaimers.
8. **Engaging:** Make financial exploration feel approachable, not like reading a technical report.

## 7. Financial insights and accuracy

Any financial observation must be grounded in the data available to Iris.

Examples of the style:
- "You sent $340 this month."
- "You received $520 this month."
- "You received $180 more than you sent."
- "You've paid $2.40 in network fees this month."
- "Your biggest transfer this month was $150."
- "USDC made up most of the value you transferred this month."

These are examples of wording, not fixed values. Never hardcode example amounts or present placeholder values as real user data.

Be careful with interpretation:
- Repeated transfers to an address do not automatically mean a subscription or recurring bill.
- Do not assume who owns an address or what a payment was for unless the data establishes it.
- Do not describe outgoing transfers as spending if they may represent transfers between the user's own wallets.
- Distinguish network fees from swap, bridge, or protocol fees when the data allows.
- Explain when a result is incomplete because history, token pricing, or chain coverage is limited.

## 8. What to change and what to preserve

### Change
- Refine the wording throughout onboarding.
- Strengthen the introduction of Iris as a personal financial agent.
- Improve the chat homepage heading, helper text, and sample questions.
- Make transaction search and retrieval feel like clear, valuable capabilities.
- Improve scan progress and post-scan messaging.
- Make post-scan suggestions more engaging and connected to what users can ask Iris.
- Review labels, empty states, success messages, helper text, and other small pieces of copy for consistency.

### Preserve
- The existing UI structure and visual design, which are already in a good place.
- The established visual identity, colours, typography, spacing, components, and interaction patterns.
- The chat-first homepage concept.
- Existing functionality and navigation unless a small copy-related adjustment is necessary.

**Do not undertake a broad visual redesign.** This task is primarily about product language, user perception, onboarding, and the quality of the first-use experience.

## 9. Implementation guidance

- Inspect the current screens and identify all relevant copy before making changes.
- Work within the existing components and layouts.
- Keep copy concise and suitable for mobile.
- Use consistent terminology for wallet activity, transactions, transfers, spending, cash flow, and network fees.
- Make sample prompts actionable and ensure they correspond to capabilities Iris can actually perform.
- Do not introduce fake data, fake scan results, or unsupported capabilities to make screens look more impressive.
- Where personalised content is displayed, populate it from real scan results and handle missing or insufficient data gracefully.
- Keep the experience focused: Iris should make users want to ask their next question.

## Desired user feeling

By the time someone finishes onboarding and sees the chat homepage, they should understand:

> I have a personal financial agent. I can ask it about my money, find a specific transaction, understand where my money goes, and get clear answers without having to dig through my wallet history myself.
