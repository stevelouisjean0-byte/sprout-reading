# December 26, 2026, afternoon | Claude | Activity guide completed: every learning line and the five missing worked examples

Claude worked in a cloud workspace with GitHub push access to draft branches only. No physical device was available. Nothing was merged or deployed. No price, payment setting, privacy setting or release branch was changed. Every saved record in a test is made up. No sound was made and nothing was spent.

Before starting, the open drafts and the release branch were rechecked. Nothing had moved since the morning entry, and `release/testflight-v9` is still at `f238d2f`.

## Steps

1. Added a worked example in words for story questions, Count to 20, Number patterns, Add to 10 and My word quiz, in English and Spanish, in `src/activity-guide.ts`.
2. Added a control that opens, closes and reopens an example: **See an example** and **Hide the example**. Its spoken name is its printed words.
3. Showed the example, open, on the start page of the four rounds. On the first story question it starts closed, so the question and its answers keep their place.
4. Showed the learning line on the first story page, the first story question, the first step of the word lesson, the paper activity and the first card of the four games.
5. Measured the first card of each game at 320 by 568 and 390 by 844, before and after, then limited the games line to screens 700 points tall or more.
6. Extended the unit test and the browser check, ran every check on the draft alone, then combined all seven drafts again in the local copy that is never pushed.
7. Updated the audit and the review plan in #32.

## Failed attempts and corrections

| What failed | What was done |
| --- | --- |
| With the line on the first card, **Try it** on Sight words moved below the fold at 320 by 568 (561 to 623 points) | The four games leave the line out on a screen shorter than 700 points. At 320 by 568 each first card measures exactly as before. At 390 by 844 everything stays on screen |
| The first version of the new unit test called a function with the wrong arguments inside a guard, so it proved nothing | Rewritten to build the real rounds and assert that none asks the example's own sum or pattern |
| The first version of the story part of the browser check guessed at button names | Rewritten to open a story the way the existing story check does |
| Combined with #33, the browser check timed out looking for **Open word lesson** | #33 gives that control a longer spoken name. The first correction assumed the old words were still in it and failed again. The check now matches both names. The app was not changed |

## Rationale

- A child should not have to scroll to find the way forward, so the line gives way to the control on a short phone.
- An example must not hand over an answer, so each uses numbers or words no round asks, and a test holds that.
- No new sound: the examples and lines are text, and they are listed as needing recordings.
- Under Spanish directions nothing new shows, because no Spanish line is reviewed. English is never shown in its place.

## Affected files

| Draft | Files |
| --- | --- |
| #40 | `src/activity-guide.ts`, `src/LearningGoal.tsx`, `src/Workshop.tsx`, `src/ReaderScreen.tsx`, `src/WordPath.tsx`, `src/LearningGames.tsx`, `tests/activity-guide.test.ts`, `tests/check-activity-guide.cjs`, `docs/ACTIVITY-GUIDE.md` |
| #32 | `docs/audit/audit-matrix.json`, `docs/audit/BUILD-AUDIT.md`, `docs/planning/LITERACY-AND-LANGUAGE-REVIEW.md` |

## Commits

| Draft | Branch | Head | Commits in this session |
| --- | --- | --- | --- |
| #40 | `feature/activity-guide` | `7b03301` | `855ef83`, `29a7478`, `7b03301` |
| #32 | `audit/master-handoff-phase-1` | `bac747d` | `606323a`, `bac747d` |

## Tests and results, from pull request evidence

Cloud workspace and headless Chromium. None is a device result.

| Where | Type check | Unit tests | Browser checks against the web export |
| --- | --- | --- | --- |
| #40 alone | Pass | 337 of 337 | Story, web, groups 12 of 12, activity guide at 320 by 568 and 390 by 844 |
| #32 alone | Pass | 345 of 345 | Not rerun: documents only |
| #32, #33, #34, #37, #38, #39 and #40 combined, never pushed | Pass | 369 of 369 | Story, web, groups 12 of 12, names (10 of 10 and no others), reading modes, activity guide |

The combined merge of the story screen from #38 and #40 was clean.

## Unresolved

- 18 English learning lines and five worked examples need recordings. A child who cannot read yet does not hear them.
- 64 Spanish lines wait for a fluent review and are hidden.
- The games line does not show on a phone shorter than 700 points.
- The paper activity line was not checked in a browser.
- No Spanish stories, questions, vocabulary or narration exist. No AI tutor exists in either language.

## Pending device checks

Unchanged from the morning entry, plus: the new example control with VoiceOver and TalkBack, and the first story page and first question at large text sizes on a small phone.

## Next actions

1. Owner: merge or decline #32, #33, #34, #37, #38, #39 and #40.
2. Owner: name a fluent Spanish reviewer and approve recordings.
3. Device pass, recorded against plan step 0.4.
4. A shorter first game card or a spoken line, so the games line can show on a short phone.
