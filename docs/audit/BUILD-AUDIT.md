# Sprout build audit

> Built from `docs/audit/audit-matrix.json` by `tools/build-audit.mjs`. Edit the JSON, not this page.
> Audited 2026-12-26 at `release/testflight-v9` `f238d2f`.

This audit measures the current build against two owner documents: the Sprout Master AI Agent Handoff, Revision 2, December 26, 2026, and the Advanced Product Enhancement and Corrective Action Directive (received December 26, 2026). It records what exists. It does not certify the build.

## Summary

- Master handoff, 41 requirements: 3 complete, 28 partial, 7 missing, 3 needs improvement.
- Supplemental directive, 27 sections: 4 complete, 16 partial, 6 missing, 1 needs improvement.
- Language matrix, current scope (English and Spanish), 36 cells: 3 complete, 14 partial, 19 missing. Neither passes the acceptance gate.
- Eight more languages (144 cells) are deferred by the owner. Their registry entries, saved fields and gate are kept.
- Quality scorecard: 3.4 of 10 today against a target of 9.6.

The build is a stable reading-practice app for one device, in English, with no server. Most of what the two documents add (an AI tutor, ten languages, accounts, school dashboards) is new scope that waits on owner decisions.

## Baseline

| Item | Recorded |
| --- | --- |
| Repository | stevelouisjean0-byte/sprout-reading |
| Branch | release/testflight-v9 |
| Commit | f238d2f |
| Version | 1.0.1 (app.json), package 0.3.0, Expo SDK 58, React Native 0.88.2, React 19.3 |
| Node | v22.24.0 |

| Check | Result |
| --- | --- |
| npm ci | Installed 527 packages from the committed lockfile |
| npm run typecheck | Passed, no errors |
| npm test | 332 of 332 passed |
| npm run build (web export) | Passed, one 2.2 MB bundle plus assets |
| node tests/check-story.cjs (Chromium, against the export) | Passed: first story with sound and a picture on every page, the missed-question flow, saved progress, a vocabulary card, and all 61 titles at 320 and 390 wide |
| npm audit --omit=dev | 7 advisories: 2 high (css-select, domutils) and 5 moderate (css-what, react-native-svg, minimatch, @expo/fingerprint, expo). The only automatic fix is a breaking downgrade, so none was applied |

**Not verified in this pass:**

- Behavior on a physical iPhone, iPad or Android device, including the microphone, Read With Me and purchases
- VoiceOver, TalkBack and Switch Control
- The installed TestFlight build and the App Store Connect record (App Store status was last recorded on December 25, 2026)
- An Android build. No Android artifact has been produced

## Preliminary scores

One rubric applies to every category. A score moves only when new evidence is recorded.

| Score | Meaning |
| --- | --- |
| 0 to 1 | Not built |
| 2 to 3 | Early pieces exist, but the main requirement is missing |
| 4 to 5 | The core works in English and passes automated checks, with important parts missing |
| 6 to 7 | Most parts work and are verified on devices with real users |
| 8 to 9 | Complete, with recorded user testing or measured data, in every required language where language applies |
| 10 | Validated by pilot evidence against the stated target |

| Category | Score | Evidence | What holds it down |
| --- | --- | --- | --- |
| Educational effectiveness | 3 | Practice design follows the What Works Clearinghouse foundational skills guide (docs/GARDEN.md). No specialist review and no student outcome data. | No pilot, no baseline or follow-up assessment |
| AI tutoring intelligence | 2 | Rule-based listening follows a reader and notes possible errors (tests/read-with-me.test.ts). No AI service exists. | No tutor that explains, adapts or converses |
| Reading assessment accuracy | 2 | First answers are saved correctly (tests/tries.test.ts, tests/finish-story.test.ts). The only placement tool is a six-answer check-in. | No diagnostic and nothing validated against human scoring |
| Personalized learning capabilities | 4 | Deterministic plan, recommended book, returning missed items, spaced word checks, words to visit again (tests/learning-plan.test.ts, tests/recommend.test.ts, tests/word-path.test.ts). | Records are not joined into one profile; the band changes only by an adult |
| Student independence | 5 | Every card speaks, with clues and replay; the Chromium check finished a first story with nothing tapped to start sound. One informal student try-out. | No recorded testing with representative students |
| Ease of navigation | 6 | One next step on Today; browser checks at 320, 390 and 1366 wide; TestFlight builds used by the owner. | No task-completion data; help is not reachable by the child |
| Exercise clarity | 6 | Directions, clue after one miss, answer after two, Try again and Great job everywhere (docs/READING-FLOW.md; tests/tries.test.ts). | No stated objective, completed example or practice card in every exercise |
| Multilingual functionality | 1 | English only. Spanish directions in some activities (src/Workshop.tsx). | Nine languages have nothing; no language passes the gate |
| Student engagement | 4 | Stars, streaks, goals, garden and three coaches (tests/stars.test.ts, tests/coach.test.ts). | No engagement data; no milestones, certificates or companion growth |
| Parent and educator reporting | 4 | Reading report for any span, month view, print, share, CSV; one-device small groups (tests/reading-report.test.ts, tests/small-groups.test.ts). | No baseline, trends, weaknesses, report language or educator accounts |
| Technical performance | 5 | Type check, 332 tests, web export and browser end-to-end check all pass. | No crash data, device performance data or continuous integration; no Android build |
| Accessibility | 4 | Labels, roles, scaling, themes, spacing, reduced motion (src/ui.tsx). An automated scan was run in this pass (docs/audit/ACCESSIBILITY-SCAN.md). | No WCAG 2.2 AA evaluation or device screen-reader pass |
| Security and privacy | 6 | No account or server; on-device speech; nothing heard is kept; salted PIN digest; privacy manifest; published policy. | No attorney review on record; no consent wording; 7 dependency advisories |
| Commercial readiness | 3 | Two App Store subscriptions with a trial and Restore are built and tested by rule (tests/family-plan.test.ts, tests/trial.test.ts). | Not live; untested purchases on a device; one platform; no revenue data |

## Scorecard against the targets

| Category | Target | Today | Built from |
| --- | --- | --- | --- |
| Educational effectiveness | 10 | 3 | Educational effectiveness |
| AI instructional intelligence | 10 | 2 | AI tutoring intelligence; Reading assessment accuracy |
| User experience and independence | 10 | 5.5 | Student independence; Ease of navigation; Exercise clarity; Accessibility |
| Multilingual functionality | 9.5 | 1 | Multilingual functionality |
| Student engagement | 9.5 | 4 | Student engagement |
| Parent and educator reporting | 9.5 | 4 | Parent and educator reporting |
| Technical reliability | 9.5 | 5 | Technical performance; Security and privacy |
| Commercial viability | 9 | 3 | Commercial readiness |
| **Combined** | 9.6 | 3.4 | Mean of the eight |

A high combined score never overrides a critical security, privacy, accessibility, instructional accuracy or student safety deficiency.

## Quality targets

| Indicator | Target | Status today | How it is measured | Limitation and corrective action |
| --- | --- | --- | --- | --- |
| Independent exercise completion | At least 95% in representative usability testing | Not measured | Observed sessions: exercises finished without adult help, divided by exercises started | No testing with students yet. Write the protocol and run sessions (plan 1.11) |
| Crash-free sessions | At least 99.9% | Not measured | App Store Connect crash data from users who share it, with no added tracking code | The app is not released. Read the figure after launch |
| Core workflow verification | 100% | Partly verified | A named list of core workflows, each with a passing automated or device check | Browser scripts cover the story flow, a practice card and groups. List the workflows and close the rest (plan 0.4) |
| Unresolved critical security defects | Zero | Zero known critical; 2 high advisories in dependencies | npm audit plus a security review | No security review has been done. Track the advisories and review before accounts exist |
| Required language coverage | English and Spanish verified now; eight more deferred | 0 of 2 | docs/audit/LANGUAGE-MATRIX.md and tests/languages.test.ts | See plan 1.2, 1.3 and 2.4 |
| Accessibility | Applicable WCAG 2.2 AA requirements | Not evaluated | Automated scan plus manual VoiceOver, TalkBack and keyboard passes, by screen | First automated scan run in this pass. Manual passes outstanding (plan 1.10) |
| Reading assessment scoring | Validated against qualified human scoring | No assessment exists | Agreement between app scores and a qualified scorer on the same readings | Build the diagnostic first (plan 1.5) |
| Student progress reporting | Based on verified performance data | Met for what is reported | Report figures reconcile with saved first answers and finished work (tests/reading-report.test.ts) | Keep the rule as reports grow |
| Core regression testing | All mandatory tests passing | Met | npm run typecheck and npm test on every change | Add continuous integration so the check cannot be skipped (plan 0.3) |
| Educational effectiveness | Supported by appropriate pilot evidence | No evidence | Baseline and comparable follow-up assessment in a consented pilot | Pilot after the diagnostic exists (plan 2.5) |

## Decisions for the product owner

| # | Decision | What it unlocks | Recommendation | Owner's decision, December 26 |
| --- | --- | --- | --- | --- |
| 1 | Ship 1.0.1 before any handoff feature merges | Keeps the App Store resubmission on the tested build | Yes. Build 11, the purchase and Restore tests, and the review video come first | Prepare 1.0.1 separately from the expanded work. A release readiness report comes before publication |
| 2 | Parent accounts and a backend | Sync, teacher and district dashboards, roles and school licenses (27 to 29, 34 to 36) | Approve in principle. An attorney's review of children's privacy and a parental consent flow come before any build | Approved for architecture planning and controlled development. Architecture, migration, security assessment and monthly cost come before any production infrastructure |
| 3 | Cloud AI and speech providers | The AI tutor, story generation, pronunciation feedback and speech in nine languages (18, 20, 22, 31) | Decide after a vendor review. A child's voice would leave the device, which changes the privacy promise and the App Store privacy answers | Approved for research and development with synthetic or authorized test data. No child's voice or personal information goes to a provider until privacy, consent and security are reviewed and approved |
| 4 | Scores taken from speech | Words correct per minute, accuracy and pronunciation errors (15, 18, 27, 32) | The handoff asks for them. The build keeps speech recognition out of every score and reports no words per minute. Choose which governs | Approved for controlled development and validation. No speech-based score is shown until it is checked against qualified human scoring |
| 5 | Language order and reviewers | Each language needs a fluent reviewer and original content | Start with Spanish, where Spanish directions exist. Name the order for the other eight | Narrowed the same day to English and Spanish only for active work and acceptance. The other eight are deferred in the earlier order (Haitian Creole, Portuguese, French, Arabic, Mandarin Chinese, Vietnamese, Hindi, Tagalog). The registry and the gate stay |
| 6 | A literacy specialist | Diagnostic design, benchmark labels and accuracy targets (11, 15, 16, 30) | Engage one before any placement or standards claim appears in the app | Approved for planning and for identifying reviewers. No hiring, agreement or expense without separate authorization |

## Development phases set by the owner

| Phase | Objective | State |
| --- | --- | --- |
| 1 | Current build audit and language foundation | Done, in draft pull request 32 |
| 2 | Accessibility, exercise clarity and instructional profiles | Controls fixed (33), profiles built (34, with 37 and 39 keeping languages apart), learning lines on all 18 activities and five worked examples (40), all in draft. Recordings, a fluent Spanish review and device checks remain |
| 3 | Reading modes and adaptive instruction | Echo Reading and Repeated Reading built in draft pull request 38. Adaptive instruction not started |
| 4 | Parent accounts and backend infrastructure | Architecture, migration, security assessment and cost are in docs/planning. Nothing is built |
| 5 | Advanced AI tutoring and speech recognition | Provider comparison and cost projections are in docs/planning. No provider was called |
| 6 | Validated reading assessment and progress monitoring | Approved for controlled development |
| 7 | Complete multilingual functionality | Narrowed to English and Spanish. The other eight are deferred |
| 8 | Parent reporting and personalized intervention | Not started |
| 9 | Commercial readiness and family pilot testing | Not started |
| 10 | Teacher, school and district functionality | Not started |

## Corrective action plan

Ordered by priority, then by dependency. All ten languages stay in scope.

| Step | Work | Requirements | Needs | State | Acceptance criteria | Verification |
| --- | --- | --- | --- | --- | --- | --- |
| P0 0.1 | Ship 1.0.1 on the tested build: build 11, purchase and Restore tests, iPad check, review video, resubmission | 36, 39 | Decision 1; owner device tests | Waiting on the owner | Both plans buy, renew and restore on TestFlight; iPad layout checked; Apple accepts the build | Owner device test record; App Store Connect status |
| P0 0.2 | Baseline, 41-row matrix and ten-language matrix in the repository, with a test that guards them | 04, 05, 37, 40 | None | Done, in draft pull request 32 | 41 master rows, 27 supplement rows and 180 language rows present with every field | tests/audit-matrix.test.ts |
| P0 0.3 | Run the type check and tests on every pull request | 06, 38 | Permission to add a workflow file | Ready to add | A pull request with a failing test cannot show a green check | Workflow run on a test pull request |
| P0 0.4 | Record the eight-case device matrix on iPhone, iPad and Android, with VoiceOver and TalkBack | 04, 33, 38 | A signed build; device time | Not started | All eight cases recorded per device with pass or fail and the build number | Device record in docs/ |
| P0 0.5 | Attorney review of children's privacy before accounts, cloud speech or school release | 34, 39 | Decisions 2 and 3 | Not started | Written review covering COPPA, FERPA, state law and store policy | Signed review on file |
| P1 1.1 | Ten-language registry and saved language fields, with nothing writing them yet | 07, 08, 11 | None | Done, in draft pull request 32 | Older saves load unchanged; new fields survive a save; no screen offers an unfinished language | tests/languages.test.ts; tests/saved-fields.test.ts |
| P1 1.2 | Move interface text into a catalog with English unchanged, then add the language selector | 08, 12, 33 | Step 1.1 released | Next | Every screen reads from the catalog; English screens are pixel-identical in the browser check | Browser screenshots before and after; typecheck |
| P1 1.3 | Spanish end to end: original stories, questions, narration, on-device speech, native review | 07, 09, 10, 11 | A fluent Spanish reviewer | Approved. Second in the owner's order | All 18 Spanish cells complete with recorded evidence and a reviewer sign-off | Language acceptance gate |
| P1 1.4 | Activity instruction checklist and an unscored practice card for each unfamiliar activity | 12, 13 | None | Checklist done. In draft pull request 40 every one of the 18 activities shows its learning line and the five missing worked examples are written, text only. The four games leave the line out on a short phone. Recordings and a fluent Spanish review remain | Each exercise shows objective, directions, response, example, help, feedback, completion and next step | Checklist row per exercise; browser check |
| P1 1.5 | On-device diagnostic and saved baseline, every result labeled as an estimate | 15, 16, 17, 27 | A literacy reviewer for the design | Approved for controlled development | Diagnostic covers the Section 15 skills; results saved as a baseline and labeled estimates | Scoring tests; specialist review |
| P1 1.6 | Echo Reading and Repeated Reading modes; rule-based in-story word support | 18, 19 | None for English | Echo Reading and Repeated Reading are built in English in draft pull request 38. Not checked on a device. In-story word support is not started | Both modes hand audio and microphone over cleanly and survive pause and interruption | Mode tests; device check |
| P1 1.7 | Question skill tags, true or false and short written responses; vocabulary spaced review | 23, 24 | Decision 6 for scoring | Ready in part | Every question has a skill tag and a validated key; saved words return on a schedule | Answer-key tests; tests/word-bank.test.ts |
| P1 1.8 | Integrate Story Pack 2 (40 stories) and add a language field to stories | 21 | Decision 1 | Waiting on 1.0.1 | 101 stories load with covers, narration timings, grades and benchmarks | tests/catalog.test.ts; tests/narration.test.ts |
| P1 1.9 | Parent report: baseline, trends and labeled estimates | 27, 32 | Step 1.5 | After 1.5 | Report shows baseline, current and trend, with measured data, estimates and advice labeled apart | tests/reading-report.test.ts |
| P1 1.10 | Accessibility evaluation against WCAG 2.2 AA and fixes by screen | 33 | Step 0.4 | Ten scanned controls and the other controls found on the same six screens are fixed in draft pull request 33. Full evaluation after 0.4 | No open critical or serious barrier on any screen | Automated scan and manual passes recorded |
| P1 1.11 | Usability protocol and recorded sessions with students across K to 5 | 14 | Access to students; guardian permission | Protocol and observation tool for 40 English and Spanish tasks are in draft pull request 35, from another session. No sessions with students yet | At least five students across K to 5 observed, with completion and help recorded | Usability findings record |
| P1 1.12 | One derived instructional profile per reader from existing records, with no new saved data | S03, S09, S13 | None | Done, in draft pull request 34 | Profile lists recurring words, weak patterns, vocabulary in practice and mastered skills, each traceable to saved records | Profile tests from fixed saves |
| P1 1.13 | Extend the lesson, practice, paper check and recheck cycle to the weaknesses the profile finds | S04, S05 | Step 1.12; Decision 6 | After 1.12 | A found weakness produces guided practice, independent practice, a recheck and a before and after figure | Cycle tests per skill area |
| P1 1.14 | Ninety-day program built on the diagnostic and the profile, advancing by demonstrated learning | S08 | Steps 1.5 and 1.12 | After 1.5 | A reader moves between phases only on demonstrated learning; the final report compares like with like | Program progression tests |
| P2 2.1 | Badges, certificates and a growing companion tied to effort and growth | 25 | None | Ready | Rewards follow effort, accuracy and growth; none follows speed or time spent | tests/stars.test.ts |
| P2 2.2 | AI story generation with moderation and review | 22, 31 | Decisions 2 and 3 | Waiting on decisions | Generated stories pass moderation, level and pattern checks before a child sees them | Automated checks; reviewer sample |
| P2 2.3 | Bounded AI tutor conversation with teacher-reviewed rules | 20, 31 | Decisions 2, 3 and 6 | Waiting on decisions | Tutor stays inside the lesson, in the selected language, and passes the safety set | Evaluation set results |
| P2 2.4 | Remaining eight languages, each through the acceptance gate | 07, 09, 10, 11 | An owner decision to bring a language into scope | Deferred by the owner on December 26. The registry, saved fields and gate are kept | Each language passes all 18 cells | Language acceptance gate |
| P2 2.5 | Pilot plan for 50 to 100 consenting families, with comparable first and follow-up assessments | S20, S19 | Owner approval; step 1.5; attorney review | Waiting on decisions | Approved plan with consent forms, measures and a statement of what the pilot can and cannot show | Owner approval on file |
| P2 2.6 | Personalized weekly printable packet generated on the device from the profile | S15 | Step 1.12 | After 1.12 | Packet content matches the reader's saved needs and prints on one or two pages | Packet tests; print preview |
| P2 2.7 | Written and spoken responses, first reviewed by a grown-up, then scored against set criteria | S12 | Decisions 3 and 6 | Waiting on decisions | App scores agree with human raters at the level the specialist sets | Scoring agreement study |
| P3 3.1 | Accounts, roles, consent, sync and staging | 34, 35 | Step 0.5 before production | Approved for planning and a controlled environment | Role and tenant isolation proven; consent recorded; existing device data migrates without loss | Permission and migration tests |
| P3 3.2 | Teacher dashboard, then administrator and district reporting | 28, 29 | Step 3.1 | After 3.1 | Teachers can accept, change or reject each suggestion and see its evidence | Role walkthrough; permission tests |
| P3 3.3 | Teacher-confirmed standards, Common Core and MTSS tiers | 30 | Decision 6 | Waiting on decisions | Each label confirmed by a literacy teacher; tiers documented | Reviewer sign-off; tests/book-labels.test.ts |
| P4 4.1 | Interval analytics, rostering integrations, Android and web checkout, school plans | 32, 35, 36 | Steps 3.1 and 3.2 | Later | Each integration claimed only after an authorized end-to-end test | Integration test record |
| P4 4.2 | Cost model per student and per session before any AI provider is chosen | S18, S21 | Decision 3 | With Decision 3 | Cost per student and per session estimated for each candidate provider | Cost model review |

## Corrective action reports

### Phase 1: audit and foundation (2026-12-26)

- **Existing functionality reviewed:** The whole release branch: 109 source modules, 42 test files, 28 documents, the save schema, speech, narration, payments and build configuration.
- **Identified deficiencies:** Of 68 requirements and sections, 13 are missing, 44 are partial and 4 work below the standard. 163 of 180 language cells are missing. No language passes the gate. One accessibility rule fails on ten controls.
- **Original quality assessment:** 3.4 of 10 against a target of about 9.6, on the published rubric.
- **Improvements implemented:** Audit records, a page builder and a guard test. An automated accessibility scan with its findings recorded. The ten-language registry and saved language fields, with nothing writing them yet.
- **Components and files modified:** docs/audit/*, tools/build-audit.mjs, tests/audit-matrix.test.ts, tests/check-accessibility.cjs, src/languages.ts, src/types.ts, src/data-schema.ts, docs/SAVED-FIELDS.md and tests/languages.test.ts.
- **Existing functionality preserved:** Every screen, save, story, recording, score rule and subscription rule. The release branch itself was not changed.
- **New features integrated:** None visible to a child or a parent.
- **Testing completed:** Type check, the full test suite, the web export, the Chromium end-to-end check and an automated accessibility scan.
- **Test results:** Type check passed. 344 of 344 tests passed: the 332 baseline tests and 12 new ones. The web export built. The Chromium story check passed on the changed build.
- **Remaining deficiencies:** Every plan step not marked done, including the ten accessibility findings in ACCESSIBILITY-SCAN.md.
- **Language verification status:** English: 3 cells complete, 13 partial, 2 missing. Spanish: 1 partial, 17 missing. The other eight: all missing.
- **Updated quality assessment:** Unchanged at 3.4 of 10. Foundation work does not move a score until a user-facing requirement is verified.
- **Required product owner approvals:** The six decisions in this document, and a merge of the draft pull request.

### Phase 2: accessibility, exercise clarity and instructional profiles (2026-12-26)

- **Existing functionality reviewed:** The ten scanned controls, every exercise against the owner's seven questions, and the saved records a profile can be built from.
- **Identified deficiencies:** Ten controls whose spoken name left out printed words. No joined profile of a reader. No exercise says out loud what the child is learning, and five have no worked example. A stricter check found about 16 more controls of the same kind as the ten.
- **Original quality assessment:** 3.4 of 10.
- **Improvements implemented:** Pull request 33: the ten controls say their printed words. Pull request 34: one profile per reader with a next step and its reason. EXERCISE-CHECKLIST.md: eighteen exercises against seven questions.
- **Components and files modified:** Pull request 33: App.tsx, WelcomeScreen, ViewSwitch, DailyRoutine, LearningGames, games.ts, WordPath, ReaderScreen and two test files. Pull request 34: instructional-profile.ts, ProfileCard.tsx, ParentPanel.tsx, two test files and a document.
- **Existing functionality preserved:** Every screen a child sees, every save, score rule, story and recording. The release branch is unchanged.
- **New features integrated:** A reading profile card in the grown-up area (pull request 34).
- **Testing completed:** For each pull request: type check, the full test suite, the web export, and the story and groups browser checks, compared with the baseline.
- **Test results:** Pull request 33: 333 of 333 tests, 12 of 12 groups checks. Pull request 34: 338 of 338 tests, 12 of 12 groups checks. No failures remain. One existing guard test failed on the first commit of pull request 34 and was resolved in the second.
- **Remaining deficiencies:** Learning lines and practice cards (plan 1.4). Echo Reading and Repeated Reading (plan 1.6). The planning documents the owner approved: architecture, provider comparison, cost projections, reviewer process and literacy review framework. About 16 more control names.
- **Language verification status:** Unchanged. English: 3 cells complete, 13 partial, 2 missing. No language passes the gate.
- **Updated quality assessment:** Unchanged at 3.4 of 10. The work is in draft pull requests and has not been verified on a device, so no score moves yet.
- **Accessibility results:** The ten controls pass a check that reads their printed parts with spaces. The automated scanner still flags multi-part cards because it joins their parts without spaces. No screen-reader pass on a device.
- **Estimated operating expenses:** The current build has no AI, speech, hosting or database cost per subscriber: everything runs on the device. Projections for 100 to 10,000 subscribers depend on the provider comparison and are not estimated yet.
- **Remaining technical risks:** Unverified on physical devices. New spoken lines need recordings in the coaches' voice. The profile's thresholds are starting choices, not validated ones. The planning price of 14.99 dollars a month differs from the 6.99 dollar plan set up in App Store Connect.
- **Required product owner approvals:** Merge or decline pull requests 32, 33 and 34. On 34, accept or decline the profile's place on the list of files that may read words from reading out loud.

### Phase 2 continued and phase 3: reading modes, activity guide and planning (2026-12-26)

- **Existing functionality reviewed:** The two reading modes, the first of the seven student questions on every activity, how the drafts behave when combined, and the four planning topics the owner approved.
- **Identified deficiencies:** No Echo Reading or Repeated Reading. No activity said what the child is learning. Words to visit again had no ending. Combined, the profile listed words heard in English under a Spanish profile. No architecture, provider, cost or review documents existed.
- **Original quality assessment:** 3.4 of 10.
- **Improvements implemented:** Pull request 38: Echo Reading and Repeated Reading in English. Pull request 39: heard words stay with the language they were heard in. Pull request 40: a learning line and a next step at home for all 18 activities, shown on every activity, a worked example in words for the five activities that had none, and an ending for Words to visit again. Pull request 32: four planning documents and the scope narrowed to English and Spanish.
- **Components and files modified:** Pull request 38: reader-turn.ts, ReadWithMe.tsx, ReaderScreen.tsx, two test files and a document. Pull request 39: instructional-profile.ts and its test. Pull request 40: activity-guide.ts, LearningGoal.tsx, Workshop.tsx, PracticeScreen.tsx, ParentPanel.tsx, SightAloud.tsx, PracticeWords.tsx, ReaderScreen.tsx, WordPath.tsx, LearningGames.tsx, two test files and a document. Pull request 32: docs/planning and the audit files.
- **Existing functionality preserved:** Every save, score rule, story, recording and price. Reading again adds no session, star, bookmark or practice round. The release branch is unchanged and nothing was merged.
- **New features integrated:** A third choice, Echo, beside Sprout reads and I read. Read it again after a story. A learning line on every activity. A worked example the reader can close and open again on five activities. What each activity teaches, in the grown-up area.
- **Testing completed:** Each pull request alone: type check, full test suite, web export and the browser checks. Then all drafts combined in a local worktree that was never pushed: pull requests 32, 33, 34, 37, 38, 39 and 40.
- **Test results:** Alone: 38 passed 334 of 334, 39 passed 342 of 342, 40 passed 337 of 337, 32 passed 345 of 345. Combined: clean merges, type check passed, 369 of 369 tests including six cross-draft tests, and six browser checks passed. One cross-draft test failed first (heard words crossed languages) and passes with pull request 39. One browser check failed first when combined, because pull request 33 renames a control the check looked for. The check was corrected and the app was not changed.
- **Remaining deficiencies:** Recordings of 18 English learning lines and five worked examples. A fluent review of 64 Spanish lines. The games line on a phone shorter than 700 points. In-story word support. Every device check. Spanish stories, narration and questions, which do not exist.
- **Language verification status:** Current scope, English and Spanish, 36 cells: 3 complete, 14 partial, 19 missing. The other eight languages, 144 cells, are deferred. Spanish stays closed: no language but English passes the gate.
- **Updated quality assessment:** Unchanged at 3.4 of 10. Everything new is in draft and unverified on a device.
- **Accessibility results:** The new controls have spoken names that contain their printed words, and the names check finds none that do not on the six scanned screens. The Echo choice fits one row at 320 wide. No screen-reader pass on a device.
- **Estimated operating expenses:** The current build still costs nothing per subscriber. Projected AI and speech cost per paying family is 0.55 dollars a month with speech on the device and 2.50 dollars with cloud speech for read-aloud, both under the 3 dollar target. See docs/planning/COST-PROJECTIONS.md. The speech price is not confirmed.
- **Remaining technical risks:** Unverified on physical devices. The cost projections rest on assumed usage. The cloud speech case has little room under the target. The planning price of 14.99 dollars differs from the 6.99 dollar plan in App Store Connect.
- **Required product owner approvals:** Merge or decline pull requests 32, 33, 34, 37, 38, 39 and 40. A fluent Spanish reviewer. Recordings in the coaches' voice. An attorney before any account or cloud speech.

## Related pages

- [Requirements matrix](REQUIREMENTS-MATRIX.md): every master requirement and supplement section, with all twelve fields.
- [Language matrix](LANGUAGE-MATRIX.md): ten languages by eighteen capabilities.
- [Accessibility scan](ACCESSIBILITY-SCAN.md): the automated scan of December 26, 2026.
- [Exercise checklist](EXERCISE-CHECKLIST.md): eighteen exercises against the owner's seven questions.
