# Sprout Family, the monthly and yearly plans

The iPhone and iPad app sells **Sprout Family** for $6.99 a month or $49.99 a year. Both start with 7 free days for new subscribers. Both open the same things. Apple takes the payment. Sprout has no account, server or payment code of its own, and it passes nothing about a reader to the App Store.

## What is free and what the plan opens

| Always free | With the plan |
| --- | --- |
| 12 stories, four in each reading group | All 61 stories |
| Every word lesson and game, sight words, little books, the word bank, worksheets, the ten-minute routine, reports and stories a family writes | The same, for every reader on the device |

The free stories are listed in `src/family-plan.ts`. Changing that list is the whole change. Word lessons stay free because the ten-minute routine starts Growing and Stretching readers in the middle of them.

**The browser version and Android sell nothing, so every story is open there.** That was a choice to keep this first release small. Decide on it before the browser version is shared widely.

## What people see

- **A child** sees a small lock on a cover. Tapping it shows the story, "A grown-up can open this story for you" and **Pick another story** first. There is no price and nothing to buy.
- **A grown-up** finds **Parents, start here: Open all 61 stories** first on Today and in the Library, and **Parents, start here** on the welcome page. It shows no price. A tap leads to one multiplication question, then the plan page. **I’m a grown-up** on a waiting story leads the same way, and that story opens by itself once the plan is on. No PIN has to be made first. Settings and reports stay behind the PIN, and Family settings still has the plan page. It shows both of the App Store's own prices, the free days, what is included, the terms of the chosen plan, **Restore purchases**, and **Switch or cancel the plan** once it is on. The card at the top of Family settings names both prices.
- Buying and every web link wait for that question. It is asked once, and it comes first because a PIN can be made by whoever holds the device.
- The card is gone when the plan is on, when the App Store has not answered, in a browser and on Android.

## The free days, from start to lock

1. **Three steps on the plan page:** choose a plan, tap the yellow button, confirm on Apple's screen.
2. **A small timer** then sits at the top of Today and the Library, such as "Free trial: 5 days left". It turns yellow for the last two days and counts hours on the last one. It has no price. A tap leads to the grown-up question and the plan page.
3. **Two reminders** come on the device, three days and two days before the end, at the time of day the trial began. iOS asks for permission once, right after a grown-up starts the trial. They are local notices. No server sends them and nothing is collected. They are set again whenever the plan changes, so none comes after a payment.
4. **At the end** Apple charges for the plan, unless it was canceled, and the timer goes away. If it was canceled, 49 stories lock at once, even while Sprout is open. 12 stories, all practice, stars and saved work stay. The timer's place says **Free trial ended** for 30 days.

Apple can report that a plan will not renew just after it is bought, so the page never promises that nothing will be charged. The rules are in `src/trial.ts`.

## Ways to pay

Apple takes the payment, and Apple Pay is only one of the ways it accepts. For the United States it lists credit and debit cards, PayPal, Apple Pay, Apple Cash and Apple Account balance from a gift card ([Apple's list](https://support.apple.com/111741)). The plan page names them and links to Apple's page on adding one. The names are in `waysToPay`. Check them before selling in another country.

Paying on the Sprout website is not built. It needs a payment company, family accounts and a server that tells the app who has paid.
- Stories that can be opened come first in the Library. Everything Sprout suggests, the ten-minute routine and **Surprise me** use only those.

## Rules in the code

- **A story is locked only after the App Store has said the plan is not active.** No answer yet, or an error, locks nothing.
- A story that is open stays open. A reader can finish a story they started, even if the plan ends that day.
- A story a family wrote is never locked. Stars, reports and saved work never depend on the plan.
- The App Store is asked each time the app opens or comes back. Sprout saves no copy of the answer. It works without internet, because Apple keeps the record on the device.
- No price is written in the app. A test looks for one.

| File | Job |
| --- | --- |
| `src/family-plan.ts` | The product, the free stories, the lock rule, the price and terms wording |
| `src/useFamilyPlan.ts` | Asks the App Store and handles buying, restoring and managing |
| `src/store.ts` | The link to the iPhone code. It is `null` anywhere else |
| `modules/sprout-store/` | About 120 lines of Swift on Apple's StoreKit 2. Its folder is named `apple` because Git and EAS leave out folders named `ios` |
| `src/FamilyPlanPage.tsx`, `src/GrownUpQuestion.tsx` | The screens |

## In App Store Connect

| Setting | Value |
| --- | --- |
| Subscription group | Sprout Family |
| Product IDs | `com.stevenlouisjean.sproutreading.family.monthly` and `com.stevenlouisjean.sproutreading.family.yearly`. They can never be changed or used again |
| Length and price | 1 month, $6.99. 1 year, $49.99. United States |
| Free trial | 7 days on each, for new subscribers. Apple gives one free trial for the whole group, not one per plan. The page shows whatever App Store Connect offers |
| Family Sharing | On for both. It cannot be turned off again. Apple lists a shared plan among the family member's own, so the app needs no extra code |
| Level | The same for both, so a family can switch |

Until a product exists, the plan page says it is not available and the other 49 stories stay locked on an iPhone. **Create it before testing a build that contains this code.** The first subscription goes to Apple together with the app version.

## Checks

`tests/family-plan.test.ts` covers the free list, the lock rule, the wording and the match between the app and the Swift code. The screens were driven in Chromium with a stand-in App Store: buying, waiting for approval, canceling, a purchase that cannot be confirmed, purchases turned off, an error, restoring with and without a plan, a plan that ends in the middle of a story, no answer, no product and a free trial. The Swift file was type-checked against copies of Apple's and Expo's declarations.

**Still needs an iPhone with TestFlight, where purchases are free:** the real price, Apple's payment sheet, canceling, restoring after a reinstall, Ask to Buy, and a second device.

[Today](screenshots/plan-today-390.jpg) · [Today on an iPad size](screenshots/plan-today-820.jpg) · [Library](screenshots/plan-library-390.jpg) · [What a child sees](screenshots/plan-ask-390.jpg) · [Plan page](screenshots/plan-page-390.jpg) · [Desktop size](screenshots/plan-page-1366.jpg)

## Website lines to change before release

| Page | What it says now | What will be true |
| --- | --- | --- |
| Privacy | The app has no purchases, subscriptions or billing | The iPhone and iPad app sells one subscription. Apple handles the payment, and Sprout receives no card or name |
| Home, "How much will Sprout Reading cost?" | Not for sale yet, planned at $6.99 a month | 12 stories and all word practice are free. $6.99 a month opens all 61 stories |
