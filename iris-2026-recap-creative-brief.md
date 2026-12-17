# Iris 2026 Recap — Creative Direction

## The idea

Explore a **2026 Recap** for Iris: a personal, visually engaging story that helps someone look back at their year of money activity on Celo.

Think of the feeling of Spotify Wrapped or an Instagram story recap, but interpreted through Iris's identity and purpose. This should feel like a story about someone's financial activity, not a blockchain explorer report or a dashboard full of charts.

Iris scans a user's Celo wallet activity and turns it into financial intelligence. The recap is an opportunity to make that intelligence feel personal, surprising, understandable, and worth sharing.

The central thought:

> Your 2026, through the eyes of Iris.

Or:

> A year of your money in motion.

This is a creative direction, not a rigid screen specification. Use the existing Iris product, visual language, components, and your understanding of the app as the foundation. Be creative with the storytelling, pacing, visualisations, transitions, and presentation.

## Possible story moments

The recap could be a sequence of roughly six to nine story moments. These are ideas to explore, not a fixed checklist. Find the strongest way to bring them together.

### Your year in money
Open with a compelling introduction to the user's financial year. Make it feel like Iris is opening a personal story about their activity on Celo.

### Money in and money out
Show the overall movement of money:
- Total value received.
- Total value sent.
- Net movement: the difference between the two.

Iris already has a visual concept around the iris and the flow of money, where lines represent money coming in. Explore how that existing idea could become part of the recap's visual identity. It could be a recognisable visual signature rather than a generic inflow/outflow chart.

### Your biggest day
Reveal the day when the user moved the greatest combined value. Make the discovery feel significant, perhaps showing how much came in and how much went out on that day.

### Your busiest month
Reveal the month when the user's wallet was most active. Consider showing both the number of qualifying transfers and the value moved, so activity and volume are not confused.

### Your go-to token
Show which token represented the largest share of the user's qualifying transfer value. For example:

> USDC was your go-to. It made up 68% of the value you moved.

Make this feel like a personal discovery, not just a token statistics screen.

### Your money's favourite day
Reveal the weekday on which the user made the most qualifying transfers. It is a small, relatable detail that can add personality to the story.

### What it cost to move money
Show the network fees the user paid across the year. Where possible, include the number of transactions those fees covered. Keep network fees distinct from swap, bridge, or protocol fees.

### A pattern Iris noticed
This is potentially the most distinctive part of the recap.

Go beyond totals and counts. Look for an interesting, data-supported pattern in the user's activity, such as:
- A tendency to receive money around a particular time of the month.
- A recurring pattern in outgoing transfers.
- A weekday or period when activity tends to increase.
- Repeated transfers to the same address.
- A noticeable change in activity between two periods.

The point is to make the user feel that Iris has noticed something meaningful about their financial activity. Don't force an insight if the available data does not support one. Be careful not to assume what a transfer represents or who controls an address.

### Other possible discoveries
Consider whether there are other genuinely interesting details worth including, such as the user's largest single transfer, the number of days they were active on Celo, or the address they interacted with most often. These should be optional discoveries, not reasons to make the recap unnecessarily long.

## Make it a story, not a report

The experience should have a sense of progression. Each moment should reveal something new about the user's year.

I want the user to feel curious about what comes next. Some moments can be bold and celebratory; others can be quiet, thoughtful, or surprising. Use concise, human language. Let the data and visual storytelling do the work.

Avoid making every screen look like the same statistic repeated with a different number. Vary the storytelling and visual treatment in ways that feel natural to Iris.

The recap should feel personal without judging the user's financial behaviour. It should help people understand their activity, not tell them whether they were good or bad with money.

## The shareable ending

Sharing should be part of the experience, not an afterthought.

I like the idea of two ways to share:

- **Individual moments:** A user can share a particular discovery, such as their busiest month, biggest day, or go-to token.
- **A final recap card:** At the end, Iris creates one polished summary image that brings together a few of the most meaningful details from the user's year.

The final card should work as a standalone social image. Someone seeing it on X, WhatsApp, or Instagram should understand that it is their 2026 money recap from Iris, even without seeing the rest of the story.

Explore a simple sharing experience using the platform's native share options. A suggested caption could accompany the image, but the user should remain free to edit it.

The shareable design should be attractive and distinctive, while avoiding unnecessary exposure of private information. Do not put full wallet addresses, transaction hashes, or identifiable counterparties on public share cards by default.

## Accuracy and trust

The recap is based on Celo blockchain activity, so the distinction between transactions and actual money movement matters.

Use financial activity rather than blindly treating every on-chain transaction as spending:
- Count successful qualifying transfers for received and sent amounts.
- Do not count approvals or unrelated contract interactions as money received or sent.
- Avoid double-counting swaps as separate incoming and outgoing financial volume.
- Exclude known self-transfers from income or spending interpretations.
- Keep network fees separate from transfer value.
- Use historical token prices for USD conversions where reliable data is available.
- Be transparent if the wallet's available history does not cover the full year.

All displayed amounts, percentages, dates, rankings, and observations must come from the user's actual data. Treat examples in this brief as inspiration, not fixed values. If there isn't enough data to support a card or observation, adapt the story rather than inventing one.

## Creative freedom

Use this as a starting point, not a strict design specification.

You understand the existing Iris app, its visual identity, components, and implementation far better than this brief can describe. Explore how the recap can feel unmistakably like Iris. In particular, consider how the iris-inspired money-flow visualisation could become a recurring motif or evolve throughout the story.

Feel free to improve the sequence, combine ideas, introduce better discoveries, or find a more compelling way to tell the story. Keep the experience focused and shareable. Don't force every possible metric into it.

**The outcome I want:** users finish their recap feeling that Iris helped them see their year on Celo in a way they hadn't considered before — and they have a beautiful, personal result they genuinely want to share.
