# December 26, 2026 | Claude | Phase 2 in English and Spanish: reading modes, activity guide, combined check, planning

Claude worked in a cloud workspace with GitHub push access to draft branches only. No physical device, no signed build, no App Store Connect access and no browser on the owner's computer were available. Nothing was merged or deployed. No price, payment setting, privacy setting or release branch was changed. No real child data was used: every saved record in a test is made up. No provider was called and no money was spent.

The release branch `release/testflight-v9` is still at `f238d2f`.

## Steps

1. Recorded the baseline at `f238d2f`: install, type check, 332 of 332 tests, web export, story check, groups check 12 of 12, dependency audit (7 advisories, none fixed because the only automatic fix is a breaking downgrade), and an accessibility scan of six screens.
2. Wrote the audit in draft #32: 41 master requirements, 27 supplement sections, a language matrix, 14 category scores, a corrective plan and phase reports. Added a language registry and saved language fields that nothing writes yet.
3. Narrowed the current scope in #32 to English and Spanish. The other eight languages are marked deferred. The registry, saved fields and acceptance gate were kept.
4. Fixed spoken names that left out printed words in draft #33, and wrote a names check that reads a control's printed parts with spaces.
5. Built one reading profile per reader in draft #34, with a next step and its reason.
6. Acted on the review finding on #34: removed both paths where device speech alone could pick the next step. Heard words are optional practice only. Added a 300-case test and an English and Spanish regression test.
7. Built Echo Reading and Repeated Reading in English in draft #38. Reading a story again adds no session, star, bookmark or practice round.
8. Combined #32, #33, #34, #37 and #38 in a local worktree that was never pushed, and wrote six cross-draft tests there.
9. Fixed the one gap that combination found in draft #39: words heard in one reading language were listed under a profile for the other.
10. Wrote a learning line and a next step at home for all 18 activities, in English and Spanish, in draft #40. English lines show on ten screens. Spanish lines are stored and hidden until a fluent reviewer signs off.
11. Added an ending to Words to visit again in #40: when every word on the list is marked, a finish line and Back to Practice.
12. Combined all seven drafts again (#32, #33, #34, #37, #38, #39, #40) at their latest heads and reran every check.
13. Wrote four planning documents in #32 under `docs/planning`: backend architecture, provider comparison, cost projections, and a literacy review framework with a fluent-reviewer process.
14. Updated the audit in #32 with a third phase report. Scores are unchanged at 3.4 of 10.

Draft #35 (usability protocol and observation tool) is referenced by plan step 1.11 and was not rebuilt or merged.

## Failed attempts and corrections

| What failed | What was done |
| --- | --- |
| Opening a pull request through the connector and through `gh pr create` returned 403 | Used the REST endpoint for pull requests |
| The first commit on #34 (`cb959ef`) was pushed with one existing guard test failing, and its message said all tests passed | Fixed in the next commit (`6ffa51c`) and disclosed in that commit message and the pull request. Since then nothing is committed unless the suite shows no failure |
| On #34, device speech alone could set the recommended next step | Both paths removed at `110f4b0`, with regression tests |
| The automated scanner still flagged fixed multi-part controls | The scanner joins a control's printed parts without spaces. Wrote `tests/check-names.cjs` to compare with spaces. An early version of that check wrongly flagged a radio group, and its role match was anchored |
| A new state name in the story screen clashed with an existing one | Renamed |
| The reading modes browser check could not find the search field at 320 wide, and one name matched two controls | Opened the Library tab first and matched the name exactly |
| #34 and #40 conflicted on one import line when combined | Moved the import in #40 (`e80db81`) |
| A new activity guide test failed on two words | Tightened the word list and rephrased one Spanish line |
| Cross-draft test: heard words crossed reading languages | Fixed in #39 |
| The speech provider's price page showed no figures | The price in the planning documents comes from a Microsoft Q&A answer and is marked as not confirmed |
| The owner's browser could not be reached | The App Store Connect status was not checked |

## Rationale

- Scores do not move for draft work that has not been checked on a device.
- A saved field ships one release before anything writes it, so Repeated Reading counts readings for the session only.
- No new sound was made. New child-facing lines are text only and are listed as needing recordings.
- A screen in Spanish with no reviewed Spanish line shows no line. An English line is never shown in its place.
- Spanish stays closed until its matrix row is complete, which requires original content, narration and a fluent review.

## Affected files

| Draft | Files |
| --- | --- |
| #32 | `docs/audit/*`, `docs/planning/*`, `tools/build-audit.mjs`, `src/languages.ts`, `src/types.ts`, `src/data-schema.ts`, `docs/SAVED-FIELDS.md`, `tests/audit-matrix.test.ts`, `tests/languages.test.ts`, `tests/check-accessibility.cjs` |
| #33 | `App.tsx`, `src/WelcomeScreen.tsx`, `src/ViewSwitch.tsx`, `src/DailyRoutine.tsx`, `src/LearningGames.tsx`, `src/games.ts`, `src/WordPath.tsx`, `src/ReaderScreen.tsx`, `src/Premium.tsx`, `src/Workshop.tsx`, `src/PracticeScreen.tsx`, `tests/games.test.ts`, `tests/check-groups.cjs`, `tests/check-names.cjs` |
| #34 | `src/instructional-profile.ts`, `src/ProfileCard.tsx`, `src/ParentPanel.tsx`, `tests/instructional-profile.test.ts`, `tests/practice-words.test.ts`, `docs/INSTRUCTIONAL-PROFILE.md` |
| #38 | `src/reader-turn.ts`, `src/ReadWithMe.tsx`, `src/ReaderScreen.tsx`, `tests/reader-turn.test.ts`, `tests/check-reading-modes.cjs`, `docs/READING-MODES.md` |
| #39 | `src/instructional-profile.ts`, `tests/instructional-profile.test.ts` |
| #40 | `src/activity-guide.ts`, `src/LearningGoal.tsx`, `src/Workshop.tsx`, `src/PracticeScreen.tsx`, `src/ParentPanel.tsx`, `src/SightAloud.tsx`, `src/PracticeWords.tsx`, `tests/activity-guide.test.ts`, `tests/check-activity-guide.cjs`, `docs/ACTIVITY-GUIDE.md` |

## Commits

| Draft | Branch | Head | Earlier commits in this session |
| --- | --- | --- | --- |
| #32 | `audit/master-handoff-phase-1` | `3b763b2` | `0143e11`, `3446543`, `93c30a3`, `2db0aa7` |
| #33 | `fix/label-in-name` | `0c48b50` | |
| #34 | `feature/instructional-profile` | `110f4b0` | `cb959ef`, `6ffa51c` |
| #38 | `feature/echo-repeated-reading` | `caf36a3` | |
| #39 | `fix/heard-words-language` (based on #37) | `8c65ac5` | |
| #40 | `feature/activity-guide` | `ae08a5e` | `4ca0e1f`, `e80db81` |

## Tests and results, from pull request evidence

All of these ran in a cloud workspace and a headless Chromium browser. None is a device result.

| Draft | Type check | Unit tests | Browser checks against the web export |
| --- | --- | --- | --- |
| Baseline `f238d2f` | Pass | 332 of 332 | Story pass. Groups 12 of 12. Names check fails, as expected before #33 |
| #32 | Pass | 345 of 345 | Story pass (at an earlier head) |
| #33 | Pass | 333 of 333 | Story, web, groups 12 of 12. Names: 10 of 10 scanned controls and 118 of 118 named controls on six screens |
| #34 | Pass | 340 of 340 | Story and groups 12 of 12 (at an earlier head) |
| #38 | Pass | 334 of 334 | Story, web, groups 12 of 12, reading modes |
| #39 | Pass | 342 of 342 | Not run alone |
| #40 | Pass | 336 of 336 | Story, web, groups 12 of 12, activity guide at 320 by 568 |

### Combined check

Local worktree, never pushed. Heads: #32 `3b763b2`, #33 `0c48b50`, #34 `110f4b0`, #37 `c7b4726`, #38 `caf36a3`, #39 `8c65ac5`, #40 `ae08a5e`. All merges were clean. Type check passed. 368 of 368 tests passed. The web export built. Six browser checks passed: story, web, groups 12 of 12, names (10 of 10 and no others), reading modes, activity guide.

Six cross-draft tests, kept local:

| Question | Result |
| --- | --- |
| A save from before language fields reads as English | Pass |
| The real caller passes no language, so the saved reading language decides | Pass |
| Spanish directions, report language and screen language do not change the reading language | Pass |
| Switching the reading language loses no record | Pass |
| Spanish is still closed to families | Pass |
| Heard words stay with the language they were heard in | Failed first. Passes with #39 |

Reading a story a second and third time left saved sessions, stars, bookmarks and practice rounds identical (reading modes browser check).

## Unresolved

- The learning line is missing on eight start pages: story pages, story questions, the four games, the word lesson and the paper activity.
- Five activities have no worked example: story questions, Count to 20, Number patterns, Add to 10 and My word quiz.
- 18 English learning lines need recordings in the coaches' voice. 54 Spanish lines need a fluent review.
- No Spanish stories, questions, vocabulary or narration exist. The tutor, assessments and reports have no Spanish. No AI tutor exists in either language.
- In-story word support is not started.
- The speech price and several usage figures in the cost projections are assumptions.
- The planning price of 14.99 dollars a month differs from the 6.99 dollar plan in App Store Connect. No price was changed.

## Pending device checks

None of these has been done by anyone in this session:

- iPhone, iPad and Android: every changed screen at real sizes and text sizes.
- VoiceOver, TalkBack and Voice Control on the renamed controls and the Echo choice.
- Microphone hand-off in Echo and I read: permission denied, interrupted by a call, paused and resumed. Only the turn logic is tested.
- On-device speech with Spanish, and uncertain speech from a real child.
- Sound and highlighting in step during Echo on a slow device.
- A TestFlight build of 1.0.1, and the App Store Connect status.

## Next actions

1. Owner: merge or decline #32, #33, #34, #37, #38, #39 and #40. #37 and #39 build on #34.
2. Owner: name a fluent Spanish reviewer and approve recordings for the new lines.
3. Device pass on the list above, recorded against plan step 0.4.
4. Learning line on the eight remaining start pages, each with a layout check at 320 wide.
5. Worked examples for the five activities, once their lines can be recorded.
6. Confirm the speech price, then rerun the cost projections with pilot usage.
