# Operating cost projections

Planning only. The figures come from the stated assumptions and the prices in `PROVIDER-COMPARISON.md` and `BACKEND-ARCHITECTURE.md`, read on December 26, 2026. None is a quote, and several inputs are not yet confirmed.

**The current build costs nothing per subscriber to run.** It has no AI service, no cloud speech, no database and no accounts. These projections are for the features the owner approved for planning.

## Assumptions

| Input | Value | Standing |
| --- | --- | --- |
| Price | $14.99 a month | The owner's planning figure. The plan set up in App Store Connect is $6.99 a month and $49.99 a year. No price was changed |
| Apple's commission | 15% | Assumes the Small Business Program. Otherwise 30% |
| Readers in a paying family | 1.5 | Assumption |
| Sessions per reader each month | 16, of 10 minutes | Assumption |
| Tutor turns per session | 6, at 1,500 input and 150 output tokens | Assumption |
| Generated stories per family each month | 8, at 2,000 input and 1,200 output tokens | Assumption. Pictures are not included |
| Language model | $1 and $5 per million input and output tokens | Read on the provider's page |
| Cloud speech | $1.32 an audio hour | **Not confirmed** on the provider's price page |
| Database, auth and storage | $25 a month to 1,000 subscribers, $75 at 5,000, $150 at 10,000 | The first figure is the published plan price. The others are estimates |

## Two speech cases

| Case | What goes to cloud speech | AI and speech cost per paying family each month |
| --- | --- | --- |
| A. Device first | One five-minute assessment per reader each month. Daily reading stays on the device | **$0.55** (speech $0.17, tutor $0.32, stories $0.06) |
| B. Cloud for all read-aloud | Four in every ten session minutes | **$2.50** (speech $2.11, tutor $0.32, stories $0.06) |

Both are under the owner's target of $3 per paying customer. Case B has little room: a price rise, longer sessions or a second service would pass it. Case A is the safer plan and keeps voices on the device.

## Projections

| Paying families | Billed | After Apple at 15% | AI and speech, case A | AI and speech, case B | Fixed backend | Left, case A | Left, case B |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 100 | $1,499 | $1,274 | $55 | $250 | $25 | $1,194 | $999 |
| 500 | $7,495 | $6,371 | $276 | $1,250 | $25 | $6,069 | $5,096 |
| 1,000 | $14,990 | $12,742 | $553 | $2,500 | $25 | $12,164 | $10,217 |
| 5,000 | $74,950 | $63,708 | $2,765 | $12,500 | $75 | $60,868 | $51,133 |
| 10,000 | $149,900 | $127,415 | $5,530 | $25,000 | $150 | $121,735 | $102,265 |

"Left" is before taxes, refunds, content, narration, reviewers, legal work, support and the cost of finding customers. None of those is estimated here.

## At the price in App Store Connect

At $6.99 a month the amount after Apple's 15% is $5.94 per family. Case A leaves about $5.39 and case B about $3.44 before the fixed cost.

## What would change these numbers

- Real usage from a pilot, which replaces every assumption marked as one.
- The confirmed speech price and any minimum commitment.
- Story pictures, which are not priced.
- Free users, who cost money in case B and nothing in case A unless they use the tutor.
