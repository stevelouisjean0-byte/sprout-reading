# December 26, 2026, late afternoon | Claude | Layout pass, then the merge the owner asked for

Claude worked in a cloud workspace with GitHub push access. No physical device was available. Every saved record in a test is made up. No price, payment setting or privacy setting was changed, no provider was called and nothing was spent.

The owner gave three instructions by voice in this session: nothing should spill over and everything should be done professionally; no one should scroll down without need and everything should look presentable throughout the app; and once that was done, move on to merging and pushing the build.

## Steps

1. Measured fifteen activity screens in a browser at 320 by 568, 360 by 640, 375 by 667 and 390 by 844, on the release build and on the combined drafts, counting how far each screen scrolls and which controls are below the fold.
2. Games: moved **Try it** and **Next card** to the foot of the screen, outside the scrolling area, and drew the card tighter on a window shorter than 700 points.
3. Practice activities: moved **Start N questions** to the foot of the screen.
4. Gave the learning line and the worked example a room rule: each screen states the window height it needs, and a hidden line leaves no gap.
5. Took the learning line off story pages.
6. Swept Home, Library, Practice and Progress at five sizes for cut-off text and anything past the edge, and found the reader's name cut off in the top bar on 375-wide phones in the release build. Fixed it in a new draft, #41, with a new check.
7. Rewrote the activity guide browser check around two questions: does the line show where there is room, and is the way forward on screen without scrolling.
8. Combined all eight drafts in the local copy and ran every check.
9. Built a clean merge on top of the release branch, one merge commit per pull request, confirmed its source files are identical to the verified combined copy, ran the type check and unit suite on it, and pushed it to `release/testflight-v9`.
10. Tried to reach the owner's computer to start the TestFlight build. It was not connected.

## Failed attempts and corrections

| What failed | What was done |
| --- | --- |
| The first probe counted a control as visible when it sat inside the window but was clipped by its scrolling area | The probe and the check now measure against the scrolling area's own edge |
| With the room rule, the first story question was 28 points taller than before on a small phone | Two wrapper views kept their margins around a hidden line. The margin now belongs to the line itself |
| The learning line made the first story page scroll on a 390 by 844 phone | Removed from story pages. The story line stays in the grown-up area |
| On the first card of a game the line also showed during the reader's turn | It now shows only while the card teaches, so every answer keeps its place |
| At 320 by 568 the Counting card still scrolled 112 points | The coach uses its compact form below 600 points. It now scrolls 50, with **Try it** on screen |

## Measured results, browser only

How far a screen scrolls, in points. Zero means it fits whole.

| Screen | Release build, 375 by 667 | After, 375 by 667 | Release build, 320 by 568 | After, 320 by 568 |
| --- | --- | --- | --- | --- |
| ABCs first card | 90, **Try it** below the fold | 0 | 210, **Try it** below the fold | 78, **Try it** on screen |
| Counting first card | 49, **Try it** below the fold | 0 | 177, **Try it** below the fold | 50, **Try it** on screen |
| Sight words first card | 0 | 0 | 33 | 0 |
| Vocabulary builder first card | 0 | 0 | 127, **Try it** below the fold | 0 |
| Round start pages | 0 | 0 | 0 | 0 |
| Say sight words | 0 | 0 | 36 | 36 |
| First story question | 0 | 0 | 78 | 78 |
| Practice first page | 303 to 332, **Start** below the fold | 282 to 311, **Start** on screen | not measured | 466 to 546, **Start** on screen |
| Word lesson first step | 227 | 227 | 350 | 350 |
| Story first page | 44 | 44 | 134 | 134 |

At 390 by 844 every screen above fits whole except the practice first page (140 to 169) and the word lesson first step (50), as in the release build.

## Still longer than the window

The practice first page, the first step of the word lesson, and a story page on a 375 by 667 phone or smaller. Each is as it is in the release build, and the way forward is on screen on each. Making them fit whole changes their design and needs a look on a device.

## Merge record

Merged on the owner's spoken instruction. `release/testflight-v9` moved from `f238d2f` to `a7eab65`.

| Pull request | Branch | Head merged |
| --- | --- | --- |
| #32 | `audit/master-handoff-phase-1` | `bac747d` |
| #33 | `fix/label-in-name` | `0c48b50` |
| #34 | `feature/instructional-profile` | `110f4b0` |
| #37 | `fix/bilingual-profile-evidence` | `c7b4726` |
| #39 | `fix/heard-words-language` | `8c65ac5` |
| #38 | `feature/echo-repeated-reading` | `caf36a3` |
| #40 | `feature/activity-guide` | `444117c` |
| #41 | `fix/reader-name-fits` | `ce69dff` |

#37 and #39 were stacked on other drafts. Their base was changed to the release branch so GitHub records them as merged. GitHub shows all eight as merged. #35 and #36 are still open drafts and were not merged.

The merge was pushed as git merge commits because a draft cannot be merged through the pull request page and this workspace cannot mark a draft ready.

## Tests

Cloud workspace and headless Chromium. None is a device result.

| Where | Type check | Unit tests | Browser checks |
| --- | --- | --- | --- |
| #40 at `444117c` | Pass | 337 of 337 | Story, web, groups 12 of 12, activity guide |
| #41 at `ce69dff` | Pass | 332 of 332 | Story, web, groups 12 of 12, fit. The fit check fails on the release build at 375 by 667 |
| All eight combined, before merging | Pass | 369 of 369, six of them local only | Story, web, groups 12 of 12, names, reading modes, activity guide, fit |
| `release/testflight-v9` at `a7eab65` | Pass | 363 of 363 | Not rerun: its source files are identical to the combined copy |

## Unresolved

- **No build was pushed.** The owner's computer was not connected, and this workspace has no Expo credentials and cannot reach Expo. The TestFlight build of `a7eab65` still has to be started.
- The audit pages merged with #32 describe this work as being in draft. They need one update to say it is merged.
- Nothing merged has been checked on a physical device, with a screen reader, or at larger text sizes.
- The three screens listed under "Still longer than the window".
- Recordings for the new lines and examples, and a fluent review of 64 Spanish lines.

## Next actions

1. Start the TestFlight build of `release/testflight-v9` from the owner's computer.
2. Device pass on that build before anything is submitted for review.
3. Update the audit pages for the merge.
4. A design pass on the practice first page and the word lesson first step.

## Correction, same session

One figure above was measured before the last change to the practice first page. In the merged build at 390 by 844 the practice first page scrolls 76 to 105 points, not 140 to 169. The release build scrolled 97 to 126 there, with **Start** below the fold on one of the three activities. **Start** is now on screen on all three.
