# Groups for today

**Review draft for Sprout Reading · Task 5**

A grown-up with two or more readers on one device can see who could work together, on which pattern and why. The page needs no account, microphone or internet service. It reads saved practice and never saves a group.

## Try it

Use invented nicknames.

1. Add at least two readers in **Family settings**, behind the grown-up PIN. **Groups for today** appears at the top.
2. Finish a word lesson with one reader and use spelling help. That reader appears under **Teach together** for the pattern.
3. Finish the same pattern correctly on two different days with another reader. That reader appears under **Check on paper**.
4. Choose **Print** or **Copy**. Check that only nicknames, facts and the plan come through.

| Family settings | Groups | Check on paper | Every other reader |
| --- | --- | --- | --- |
| ![Groups for today at the top of Family settings](screenshots/groups-settings-390.jpg) | ![A Teach together card with two readers and a three-step plan](screenshots/groups-today-390.jpg) | ![A Check on paper card with a worksheet note beside one reader](screenshots/groups-check-390.jpg) | ![Not in a group today and No evidence yet](screenshots/groups-lists-390.jpg) |

## What decides a suggestion

| Shown under | Fact on the card | Saved record behind it |
| --- | --- | --- |
| Teach together | Needed help to spell the word last time | The newest finished word lesson on this pattern used spelling help. |
| Teach together · preview only | Not yet reading or spelling a new word on paper | The newest reading or spelling observation is **Not yet**. |
| Check on paper | Correct on two days with both word sets | The first tries on two days were right, with both word sets. |
| Check on paper · preview only | Last paper check was four or more weeks ago | Both tasks were independent and the older one is at least 28 days old. The 28 days are a design choice, not a research finding. |
| Not in a group today | The newest result | The reader has practice on record and none of the rules above apply. |
| No evidence yet | No finished word lessons yet | Nothing to go on. These readers are never placed in a group. |

- Each line shows the source, the word and the date.
- A reader can be on more than one card. Names keep the order of the reader list, so the order says nothing about ability.
- Teaching comes first, then larger groups, then lesson order. Three cards show at first. The page names any reader who is only on a hidden card.
- A card holds up to five readers. Six to eight readers on one pattern split evenly into two cards.
- Two readers with the same nickname appear as “Sam (profile 1)” and “Sam (profile 3)”, matching the reader list.
- Both suggestions share one color. There are no scores, percentages, levels or rankings.
- Stories, games, reading time and listening practice are not used.

## The plans

**Teach together** follows the owner’s wording. Tap and blend the first word, build the second with letters, then each child writes the third. **Check on paper** uses the directions already on the family worksheet. Cover the screen, say the last word, then each child taps the sounds and writes it alone.

| Page | Pattern | Tap and blend | Build | Write or say |
| --- | --- | --- | --- | --- |
| 1 | Short a | mat | sat | tap |
| 2 | Short i | sit | fit | pin |
| 3 | Short o | hot | pot | mop |
| 4 | Short u | run | sun | bun |
| 5 | Short e | pet | net | web |
| 6 | The sh sound | shop | shut | shed |
| 7 | The ch sound | chat | chin | chop |
| 8 | The ng sound | sing | ring | bang |
| 9 | The ck ending | back | pack | sock |
| 10 | Blend s and t | stop | step | stick |
| 11 | Long e with ee | feet | meet | peel |
| 12 | Long a with ai | rain | pain | wait |
| 13 | Long o with oa | boat | goat | soap |
| 14 | Long oo | moon | soon | pool |
| 15 | Blend s and l | slam | slip | slim |

A literacy specialist should review the **Check on paper** steps together with the Task 4 word bank.

## Standard and preview builds

The Task 4 paper check is still waiting for review. This page follows the same build switch, `EXPO_PUBLIC_PAPER_CHECK_PREVIEW=1`.

- **Switch off (standard).** Paper-check results are ignored even if a preview build saved some. The page says that paper results do not change the groups yet. A worksheet note from Family settings appears beside the reader as context.
- **Switch on (preview).** Paper checks count. The **Check on paper** plan sends the grown-up to the paper check for one reader at a time, because its words differ by reader.

![The same readers in the preview build. A paper reading marked Not yet moves one reader to Teach together.](screenshots/groups-preview-390.jpg)

## Corrections to the starter helper

`src/small-groups.ts` arrived with the starter package and had no screen. Testing it with realistic results showed four problems. Each now has a test.

| Before | Now | Affects the standard build |
| --- | --- | --- |
| Readers six to eight on one pattern were dropped without a message. | The group splits evenly and everyone appears. | Yes |
| A reader hidden by the three-group limit, or with practice but no suggestion, was not mentioned. | Every reader appears in a group, under **Not in a group today** or under **No evidence yet**. | Yes |
| Reading marked **Not yet** was missed because the paper check saves spelling second. | The newest reading and the newest spelling observation both count. | No |
| A reader who read and spelled alone on paper still appeared under **Teach together** because of an older lesson. | Independent work on paper replaces a spelling miss from that day or earlier. A newer miss counts again. | No |

## Decisions for the owner

1. **With help on paper.** Today a reader who needed help on paper is listed under **Not in a group today** with that fact. The starter rule only groups **Not yet**. Should **With help** also mean **Teach together**?
2. **Worksheet notes.** In the standard build a reader stays under **Check on paper** after a grown-up saves a worksheet note. The note shows beside the name. Should a note clear the suggestion?
3. **Wording.** Please approve the **Check on paper** steps, **Not in a group today** and the two explanations at the bottom of the page.

## Combining with the other drafts

This branch starts from Task 1 (#8), which holds the helper and the saved fields it reads. The pull request targets that branch, so it shows Task 5 only.

- It adds no saved fields, so rolling it back cannot affect a save.
- `expo-print` is the same version and lockfile entry as Task 3 (#10). Printing on a phone or tablet needs a new app build.
- It merged into a local copy of #6, #8, #9, #10 and #11 without conflicts. The four existing drafts still need the three known resolutions in `App.tsx`, `src/types.ts` and `src/data-schema.ts`.

## Checks completed

Node 24.24.0. Browser previews with invented readers. No physical devices.

- `npm ci`, type checking and **149 of 149 tests** on this branch. The combined copy passed **201 of 201**.
- Fifteen deliberate mistakes in the grouping, privacy and print code. The tests caught all fifteen.
- Web, iPhone and Android exports, with all 224 recordings in both mobile bundles.
- **Eleven Chromium checks** in the standard and preview builds, on this branch and in the combined copy. They cover one and eight readers, a wrong PIN, keyboard use, focus returning to the same button, print, blocked copying, a day change, resetting the device, the worksheet link and 320, 390, 768 and 1366 pixel widths plus landscape, each repeated with 130% text.
- One check plays a real lesson and, in the combined preview, a real paper check. The groups change right away.
- **WebKitGTK 2.52.6** on Linux, the same engine family as Safari, for PIN, keyboard, layout, copy and a real print job.
- axe-core found no accessibility violations on the page at 390 and 1366 pixels.
- The save was identical before and after viewing, printing and copying. No outside requests and no microphone requests.
- About 25 milliseconds to work out groups at the largest possible save.
- The phone and tablet print and share code ran against stand-ins for the system dialogs only.

![Printed page](screenshots/groups-print.jpg)

![Groups for today at 1366 by 768](screenshots/groups-today-1366.jpg)

## Still to check

- Safari on a real Mac and iPad, a Chromebook, an iPhone and an Android device.
- Printing to a real printer, the iPhone print window and the share sheet in a new app build.
- VoiceOver, TalkBack and system text size.
- Whether a teacher can explain each suggestion from the card alone, without coaching.

## Run the checks again

```sh
npm ci && npm run typecheck && npm test
npm run build
python3 -m http.server 8081 --bind 127.0.0.1 --directory dist
```

With Playwright and its browsers available to Node, run this in a second terminal.

```sh
node tests/check-groups.cjs http://127.0.0.1:8081/
BROWSER=webkit node tests/check-groups.cjs http://127.0.0.1:8081/
```

For the preview, build with `EXPO_PUBLIC_PAPER_CHECK_PREVIEW=1 npm run build -- --clear` and add `PAPER=1` before `node`. Add `SHOTS=folder` to save screenshots.

## Noticed nearby and left alone

The accessibility check also flagged two older items in **Family settings**. The panel has no spoken name, and the reader buttons have a spoken label that differs from the visible text. Both are small fixes for a later change.
