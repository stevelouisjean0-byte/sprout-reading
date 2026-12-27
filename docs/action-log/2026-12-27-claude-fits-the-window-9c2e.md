# December 27, 2026, afternoon and evening | Claude | Every activity page fits its window, merged; the build is not pushed

Claude worked in a cloud workspace with GitHub push access. No physical device was available, the owner's computer could not be reached, and no browser on it was connected. Every saved record in a test is made up. No price, payment setting, privacy text, saved-data field, recording or story was changed. No provider was called and nothing was spent. Nothing was deployed and nothing was sent to Apple.

The owner asked by voice whether every revision to Sprout was done, heard that three screens were still longer than the window and that no build had been pushed, and then said to finalize the process so the app can be submitted for approval. On December 26 the owner had said to merge and push the build once the layout work was done.

## Steps

1. Read the December 26 record and confirmed on GitHub that `release/testflight-v9` was still at `a7eab65`, with #35 and #36 open as drafts.
2. Cloned the repository, ran the type check and `npm test` on the release branch (363 of 363) and served a web export.
3. Measured the three open screens and found the cause: the December 26 pass measured at the size of the whole phone, and the app draws between the status bar and the home bar. An iPhone 14 gives it 390 by 763, not 390 by 844. Measured again at the room each device gives, far more than three pages were too long.
4. Added `src/useRoom.ts`, which gives every layout rule the room the app draws in, and moved the existing height rules onto it.
5. Practice (Word families, Sentence studio, Word detective): redrew the first page, all three question kinds, clues, found answers and the finish page for a phone and for a tablet on its side. The way forward sits under the page. The clue and the explanation take the coach's place. A found answer stands alone. Stop sits in the header while a voice plays.
6. Word lesson: redrew all four steps and the finish. Español sits beside the steps, Clear beside Undo, Show me beside Hear word, and the tip is its own speaker.
7. Games and number rounds: the short card and the learning line use the same room, a clue is set closer, and the finish page's buttons and **Next card** sit under the page.
8. Stories: the first page's labels are counted when the picture is sized, the word guide lives in the hint's row, a long phone page keeps a small picture, the question's speaker sits beside it, and the finish page's words sit side by side over two buttons in one row.
9. Today: on a short phone the picture gives way so the yellow button is on screen under the parent card.
10. Paper activity: **We did it** sits under the page and the two ways to do it share a row.
11. Looked at the grown-up area, the subscription page and iPad sizes. The subscription page needs the App Store, so it was looked at in a private web build with a stand-in store that was deleted before any commit. Folded **What each activity teaches** behind a button in Family settings.
12. Wrote `tests/check-fits-whole.cjs` and `docs/FITS-THE-WINDOW.md`, and updated `docs/ACTIVITY-GUIDE.md`.
13. Opened draft #42 against `release/testflight-v9`, marked it ready, merged it, and ran the type check and `npm test` on the merged branch.
14. Tried twice to reach the owner's computer, and once to find a connected browser, to start the TestFlight build. Neither was connected.

## Failed attempts and corrections

| What failed | What was done |
| --- | --- |
| A speaker beside each answer on the meaning questions | Single answers have no recording (3 of 60 do). **Hear the choices**, which is recorded, was kept |
| Hiding **Look back in the story** after a miss, to make room for the clue | The story check expects it after two misses, so it stays. The clue state is still longer than the window on the smaller iPhones |
| The first run of the new check failed: the story finish page was 3 points too long on an iPhone SE | Two margins were trimmed on the shortest phone |
| A story's picture could not go below 30 percent of the room, so a five-line first page scrolled 23 points on an iPhone mini | On a phone the smallest picture is 80 points. The narrator's name gives way when the first page is five lines or more |
| The games' learning line was meant for a window of 700 points, but showed on a real iPhone 14, whose window is 844 and whose room is 763, and made the first card 47 points too long | It waits for 820 points of room |
| Count to 20's finish page was 39 to 69 points too long after five misses | Its review list is set closer on a phone and its button sits under the page |
| Vocabulary builder's third answer was cut by 14 points under a clue on an iPhone SE | Answers are set closer on a short phone |
| The local web server was stopped at its time limit in the middle of a measuring run | Started again and the run repeated |
| The first call to mark the pull request ready was refused | Used the route this workspace is given for it |
| Starting the TestFlight build | The owner's computer and browser were not connected, and this workspace cannot reach Expo. Not done |

## Measured results, browser only

How far a page scrolls, in points, at the room each device gives the app. Zero means it fits whole.

| Page | iPhone SE, before | after | iPhone 14, before | after | iPad on its side, before | after |
| --- | --- | --- | --- | --- | --- | --- |
| Practice first page | 302 to 331 | 0 | 157 to 186 | 0 | 55 to 103 | 0 |
| Practice first question | 343 to 355 | 0 | 210 to 233 | 0 | 133 to 228 | 0 |
| Practice after a miss, found, and finish | not measured | 0 | not measured | 0 | not measured | 0 |
| Word lesson, Listen | 247 | 0 | 131 | 0 | 125 | 0 |
| Word lesson, Build | 174 | 0 | 58 | 0 | 59 | 0 |
| Word lesson, Try, Read and finish | not measured | 0 | not measured | 0 | not measured | 0 |
| ABCs first card | 11 | 0 | 47 | 0 | 43 | 0 |
| Story first page (The Red Kite) | 44 | 0 | 44 | 0 | 0 | 0 |
| The same page once the narration stops | 108 | 0 | 85 | 0 | 0 | 0 |
| Story question, found | 200 | 0 | 222 | 0 | 198 | 0 |
| Story finish page | 446 | 0 | 350 | 0 | 358 | 0 |
| Paper activity | 142 | 0 | 26 | 0 | not measured | 0 |

Every page of the 21 Starting stories (88 pages): all fit on an iPhone mini, 14 and Pro Max. On an iPhone SE 80 fit and 8 are up to 31 points longer.

## Still longer than the window

| Where | How much |
| --- | --- |
| Story question after one miss | 63 on an iPhone SE, 30 on a mini, 0 from an iPhone 14 up |
| Story question after two misses | 111 on an SE, 78 on a mini, 43 on an iPhone 14, 6 on an iPad on its side |
| Stretching stories on a phone | 104 of 117 pages on an iPhone 14, up to 174. All fit on an iPad |
| Growing stories on a phone | 14 of 98 pages on an iPhone 14, up to 46. All fit on an iPad |
| Starting stories on an iPhone SE | 8 of 88 pages, up to 31 |
| Little books after an answer, on an iPhone SE | 91, with **Next card** on screen |
| Paper activity with **Use any paper** opened, on an iPhone SE | 64 |
| Family settings | About 8,500 points long on an iPhone SE, down from about 11,500. `docs/FITS-THE-WINDOW.md` first rounded this to 8,000 and is corrected in #43 |
| Today, Library, Practice and Progress | Shelves to browse, several screens long |

## Merge record

Merged on the owner's spoken instruction. `release/testflight-v9` moved from `a7eab65` to `a5331f3`.

| Pull request | Branch | Head merged | Merge commit |
| --- | --- | --- | --- |
| #42 | `fix/fits-the-window` | `f2eb41a` | `03bacc8` |
| #43, one line of `docs/FITS-THE-WINDOW.md` | `docs/fits-the-window-figure` | `3afe2bb` | `a5331f3` |

Commits on the #42 branch: `6e184d5`, `da474c0`, `a33277c`, `f14009c`, `f2eb41a`. The tree at `03bacc8` is identical to `f2eb41a`, and `a5331f3` differs from it by that one documentation line. #35 and #36 are still open drafts.

## Tests

Cloud workspace and headless Chromium. None is a device result.

| Where | Type check | Unit tests | Browser checks |
| --- | --- | --- | --- |
| `release/testflight-v9` at `a7eab65`, before | Pass | 363 of 363 | Not run |
| `fix/fits-the-window` at `f2eb41a` | Pass | 363 of 363 | Fits whole (new): 15 start screens on 9 device sizes, and full walks on 4. Web, fit, activity guide, story, names, reading modes, groups: all pass |
| `release/testflight-v9` at `03bacc8`, after the merge | Pass | 363 of 363 | Same tree as above |
| `release/testflight-v9` at `a5331f3` | Not run again | Not run again | One documentation line differs from `03bacc8` |

The accessibility scan reports ten name mismatches, all on the four tab pages, whose controls this work did not change, and none on the story page. It was not run on the release build first, so that count has no before figure from this session.

## Unresolved

1. No TestFlight build holds this work. The last build Apple has is older than everything merged on December 26 and 27.
2. Nothing here was seen on a physical iPhone or iPad. The sizes above stand in for the safe areas.
3. The story question after a miss, and long pages of Growing and Stretching stories on a phone, are still longer than the window.
4. Family settings is still one long list.
5. From December 26 and still open: recordings for 18 learning lines and five worked examples, fluent Spanish review of 64 lines, and drafts #35 and #36.
6. Larger system text sizes and a screen reader were not run again.

## Next actions

1. Owner: open the Claude desktop app on the computer that has the Sprout folder, or run the build there: `git checkout release/testflight-v9 && git pull && npx eas-cli build --platform ios --profile testflight --auto-submit`. Claude has not run this command.
2. Owner: on an iPhone and an iPad with the new build, read one story, do one practice activity and one word lesson, buy each plan in the sandbox, tap Restore purchases, and record the screen for Apple.
3. Owner: submit 1.0.1 for review in App Store Connect. Release stays manual.
4. Claude, when asked: sections that open one at a time in Family settings, and a closer clue on story questions.
