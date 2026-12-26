# Requirements matrix

> Built from `docs/audit/audit-matrix.json` by `tools/build-audit.mjs`. Edit the JSON, not this page.
> Audited 2026-12-26 at `release/testflight-v9` `f238d2f`.

Status key: COMPLETE, PARTIAL, NONFUNCTIONAL, MISSING, NEEDS IMPROVEMENT, BLOCKED. Each row carries the twelve fields the handoff names.

## Master handoff at a glance

| ID | Requirement | Status | Priority |
| --- | --- | --- | --- |
| 01 | Role, objective and ownership | PARTIAL | P0 |
| 02 | Preserve and enhance the current product | COMPLETE | P0 |
| 03 | Product scope | PARTIAL | P1 |
| 04 | Mandatory discovery and baseline | PARTIAL | P0 |
| 05 | Requirements traceability and status | COMPLETE | P0 |
| 06 | Change controls | PARTIAL | P0 |
| 07 | Required language coverage | PARTIAL | P1 |
| 08 | Language selection and independent navigation | MISSING | P1 |
| 09 | Full capability parity | MISSING | P1 |
| 10 | Speech, text and cultural quality | PARTIAL | P1 |
| 11 | Mandatory language acceptance gate | PARTIAL | P1 |
| 12 | Ease of use is a release requirement | NEEDS IMPROVEMENT | P1 |
| 13 | Activity instruction standard | NEEDS IMPROVEMENT | P1 |
| 14 | Usability acceptance | PARTIAL | P1 |
| 15 | Onboarding, placement and baseline | PARTIAL | P1 |
| 16 | Science of Reading and learning pathways | PARTIAL | P1 |
| 17 | Daily learning session | PARTIAL | P1 |
| 18 | Core AI reading tutor | PARTIAL | P1 |
| 19 | Required reading modes | PARTIAL | P1 |
| 20 | AI instructional interaction | MISSING | P1 |
| 21 | Digital library | PARTIAL | P1 |
| 22 | AI personalized story generation | MISSING | P2 |
| 23 | Interactive vocabulary | PARTIAL | P1 |
| 24 | Comprehension engine | PARTIAL | P1 |
| 25 | Motivation and gamification | PARTIAL | P2 |
| 26 | Student dashboard | NEEDS IMPROVEMENT | P1 |
| 27 | Parent dashboard | PARTIAL | P1 |
| 28 | Teacher dashboard | MISSING | P3 |
| 29 | Administrator and district dashboard | MISSING | P3 |
| 30 | MTSS and academic alignment | PARTIAL | P3 |
| 31 | Specialized AI agents | MISSING | P2 |
| 32 | Analytics and outcomes | PARTIAL | P4 |
| 33 | Accessibility and design consistency | PARTIAL | P1 |
| 34 | Security and child privacy | PARTIAL | P0 |
| 35 | Technical architecture and integrations | PARTIAL | P3 |
| 36 | Commercial functionality | PARTIAL | P4 |
| 37 | Prioritized implementation sequence | COMPLETE | P0 |
| 38 | Testing and evidence | PARTIAL | P0 |
| 39 | Production and store acceptance | PARTIAL | P0 |
| 40 | Required deliverables and status report | PARTIAL | P0 |
| 41 | Immediate execution directive | PARTIAL | P0 |

## Supplemental directive at a glance

| ID | Section | Status | Priority |
| --- | --- | --- | --- |
| S01 | Governing instructions | COMPLETE | P0 |
| S02 | Advanced product audit with category scores | COMPLETE | P0 |
| S03 | Advanced reading intelligence system | PARTIAL | P1 |
| S04 | Proactive intervention specialist | PARTIAL | P1 |
| S05 | Enhanced AI reading tutor | PARTIAL | P1 |
| S06 | Multilingual instructional intelligence | MISSING | P1 |
| S07 | Signature AI companion | PARTIAL | P2 |
| S08 | Personalized 90-day reading program | MISSING | P1 |
| S09 | Intelligent daily learning sessions | PARTIAL | P1 |
| S10 | Independent student usability | NEEDS IMPROVEMENT | P1 |
| S11 | Intelligent story generation | MISSING | P2 |
| S12 | Writing and oral response component | MISSING | P2 |
| S13 | Enhanced parent reporting | PARTIAL | P1 |
| S14 | Teacher and school leadership capabilities | MISSING | P3 |
| S15 | Premium supplemental learning resources | PARTIAL | P2 |
| S16 | Student engagement and retention | PARTIAL | P2 |
| S17 | Accessibility and inclusive design | PARTIAL | P1 |
| S18 | AI performance and operating costs | PARTIAL | P4 |
| S19 | Advanced product quality targets | PARTIAL | P0 |
| S20 | Pilot testing program | MISSING | P2 |
| S21 | Commercial readiness | PARTIAL | P4 |
| S22 | Advanced product quality scorecard | COMPLETE | P0 |
| S23 | Comprehensive regression testing | PARTIAL | P0 |
| S24 | Corrective action report | COMPLETE | P0 |
| S25 | Final product acceptance requirements | PARTIAL | P0 |
| S26 | Immediate execution directive | PARTIAL | P0 |
| S27 | Final governing directive | PARTIAL | P0 |

## Master handoff in full

### 01. Role, objective and ownership

**PARTIAL** · P0 · Executive mandate

- **Existing implementation:** The README and docs avoid growth promises. Competitor notes cover Readability, Duolingo ABC, Khan Academy Kids and Epic.
- **Evidence:** README.md; docs/READABILITY-PARITY-AND-IMPROVEMENTS.md; docs/GARDEN.md
- **Affected files or services:** docs/
- **Gap:** No benchmark of Amira, Ello, Google Read Along, Lalilo, Reading Eggs or Lexia Core5. No student-performance evidence yet.
- **Planned change:** Add a benchmark note for the six unreviewed products before P1 design work. Keep every efficacy statement tied to pilot data.
- **Dependencies:** None
- **Test case:** Document review
- **Acceptance result:** Open

### 02. Preserve and enhance the current product

**COMPLETE** · P0 · Executive mandate

- **Existing implementation:** Baseline recorded at f238d2f. The release branch was read and tested and was not changed. New work sits on isolated branches as draft pull requests.
- **Evidence:** This audit; 332 tests before and after
- **Affected files or services:** docs/audit/
- **Gap:** Applies again to every later task.
- **Planned change:** Repeat the baseline comparison in each pull request.
- **Dependencies:** None
- **Test case:** npm run typecheck; npm test; npm run build
- **Acceptance result:** Met for the audit phase. Re-verify per task

### 03. Product scope

**PARTIAL** · P1 · Executive mandate

- **Existing implementation:** Serves K to 5 readers and families on one device, with up to eight nickname profiles, a grown-up area and one-device small groups.
- **Evidence:** README.md; src/types.ts (Grade K to 5); src/GroupsToday.tsx
- **Affected files or services:** App.tsx; src/ParentPanel.tsx
- **Gap:** No middle school content, no material for older struggling readers, and no teacher, tutor, administrator or district role.
- **Planned change:** Extend by role after accounts exist (P3). Add older-reader intervention texts in P1 library work.
- **Dependencies:** Decision 2 (accounts and backend)
- **Test case:** Role walkthrough per audience
- **Acceptance result:** Open

### 04. Mandatory discovery and baseline

**PARTIAL** · P0 · Current build audit

- **Existing implementation:** Repository, branch, commit, version, architecture, schema, speech, narration, payments and deployment configuration were inspected. The app was built and run in a browser.
- **Evidence:** docs/audit/BUILD-AUDIT.md; type check, 332 tests, web export and the Chromium end-to-end check
- **Affected files or services:** docs/audit/
- **Gap:** Live behavior on physical devices and the TestFlight build were not inspected in this pass.
- **Planned change:** Run the eight-case device matrix in docs/MOBILE-HANDOFF.md on an iPhone, an iPad and an Android device and record the results.
- **Dependencies:** Owner device time; a signed build
- **Test case:** docs/MOBILE-HANDOFF.md eight-case matrix
- **Acceptance result:** Open: device evidence outstanding

### 05. Requirements traceability and status

**COMPLETE** · P0 · Current build audit

- **Existing implementation:** This matrix: 41 requirement rows and 180 language-capability rows, with the required fields and the six statuses.
- **Evidence:** docs/audit/audit-matrix.json; tests/audit-matrix.test.ts
- **Affected files or services:** docs/audit/; tests/audit-matrix.test.ts
- **Gap:** Must be updated after every completed task.
- **Planned change:** Each pull request edits audit-matrix.json and regenerates the Markdown.
- **Dependencies:** None
- **Test case:** tests/audit-matrix.test.ts
- **Acceptance result:** Met. The test fails if a row, field or status is missing

### 06. Change controls

**PARTIAL** · P0 · Current build audit

- **Existing implementation:** Work ships as draft pull requests on isolated branches. New saved fields ship before anything writes them. Production release is manual and owner-approved.
- **Evidence:** docs/SAVED-FIELDS.md; docs/EDITING.md; pull request history
- **Affected files or services:** .github/ (absent)
- **Gap:** No continuous integration runs the checks on pull requests. No per-task rollback note template. Few feature flags.
- **Planned change:** Add a pull-request workflow for the type check and tests. Add a rollback line to the pull request description template.
- **Dependencies:** Repository permission to add a workflow file
- **Test case:** A failing test blocks a pull request
- **Acceptance result:** Open

### 07. Required language coverage

**PARTIAL** · P1 · Multilingual platform

- **Existing implementation:** English is the only reading and tutoring language. Spanish exists as optional spoken and written directions in word lessons, games and little books.
- **Evidence:** src/useReadingVoice.ts (lang en-US); src/ParentPanel.tsx (Spanish help); src/Workshop.tsx; src/WordPath.tsx
- **Affected files or services:** src/languages.ts (new)
- **Gap:** Nine of ten languages have no instruction. No language registry existed.
- **Planned change:** Add the ten-language registry (done in this pass, unused by screens). Build each language behind the acceptance gate.
- **Dependencies:** Decisions 3 and 5; fluent reviewers
- **Test case:** tests/languages.test.ts
- **Acceptance result:** Open: 1 of 10 languages has instruction

### 08. Language selection and independent navigation

**MISSING** · P1 · Multilingual platform

- **Existing implementation:** One saved switch per reader, spanish, turns Spanish directions on. Interface text is written directly in the screens.
- **Evidence:** src/types.ts; src/data-schema.ts; grep shows no string catalog
- **Affected files or services:** src/types.ts; src/data-schema.ts; every screen
- **Gap:** No language selector, no separate interface or report language, no home-language option, no string catalog, and results carry no language.
- **Planned change:** Saved language fields (done in this pass, nothing writes them). Next: move interface text into a catalog with English unchanged, then add the selector.
- **Dependencies:** Requirement 07
- **Test case:** tests/languages.test.ts; tests/saved-fields.test.ts
- **Acceptance result:** Open

### 09. Full capability parity

**MISSING** · P1 · Multilingual platform

- **Existing implementation:** None outside English.
- **Evidence:** docs/audit/LANGUAGE-MATRIX.md
- **Affected files or services:** Content, audio, speech and practice modules
- **Gap:** No diagnostics, oral reading, decoding, comprehension, narration or tutoring in any other language.
- **Planned change:** Deliver one language end to end (Spanish) before widening, each with original content and native review.
- **Dependencies:** Decisions 3, 5 and 6
- **Test case:** Language acceptance gate
- **Acceptance result:** Open

### 10. Speech, text and cultural quality

**PARTIAL** · P1 · Language engineering

- **Existing implementation:** English matching compares sounds, accepts dialect and home-language pronunciation patterns, and never records an uncertain word as an error. Retry and a model reading are offered.
- **Evidence:** src/word-sounds.ts; src/read-with-me.ts; tests/word-sounds.test.ts (160 accepted pronunciations, 68 misreads); docs/READ-WITH-ME.md
- **Affected files or services:** src/useReadingVoice.ts; src/reading-engine.ts
- **Gap:** No right-to-left layout, no script or segmentation handling beyond English, no speech or narration evaluation for other languages, no child-speech accuracy measured on devices.
- **Planned change:** Evaluate on-device speech per language first. Add direction and script handling with the string catalog.
- **Dependencies:** Decision 3; device testing
- **Test case:** Per-language speech fixtures
- **Acceptance result:** Open

### 11. Mandatory language acceptance gate

**PARTIAL** · P1 · Language engineering

- **Existing implementation:** The ten-by-eighteen matrix now exists, and a test stops the app from offering a language whose cells are not all complete.
- **Evidence:** docs/audit/LANGUAGE-MATRIX.md; tests/languages.test.ts
- **Affected files or services:** docs/audit/; src/languages.ts
- **Gap:** No reading samples, targets or measured results. No language passes, English included.
- **Planned change:** Define accuracy, latency and content targets with the literacy specialist. Build consented or synthetic fixtures per language.
- **Dependencies:** Decision 6
- **Test case:** tests/languages.test.ts
- **Acceptance result:** Open: 0 of 10 languages pass

### 12. Ease of use is a release requirement

**NEEDS IMPROVEMENT** · P1 · Independent experience

- **Existing implementation:** Every page, question and card speaks when it opens. One main action per card, try-again flow with a clue, visible microphone state, pause, resume and a way home. Progress survives interruption.
- **Evidence:** docs/READING-FLOW.md; tests/check-story.cjs (passed); tests/tries.test.ts; tests/page-opening.test.ts
- **Affected files or services:** src/ReaderScreen.tsx; src/Workshop.tsx; src/LearningGames.tsx; src/WordPath.tsx
- **Gap:** No practice item before scoring begins. Directions are English only apart from Spanish help. Independent use is not yet shown with representative students.
- **Planned change:** Add an unscored practice card to each unfamiliar activity. Verify each exercise against the Section 13 checklist.
- **Dependencies:** None for English
- **Test case:** Extend tests/check-story.cjs per activity
- **Acceptance result:** Open

### 13. Activity instruction standard

**NEEDS IMPROVEMENT** · P1 · Independent experience

- **Existing implementation:** Start pages state the direction, cards speak it, clues and replay are available, and each activity has a completion state and a next step.
- **Evidence:** docs/READING-FLOW.md; docs/COACH-LINES.md; commit 2d9495f (say what to do and why)
- **Affected files or services:** src/coach.ts; src/CoachBubble.tsx; activity screens
- **Gap:** No per-exercise record that all eight elements are present. Worked examples are not present in every activity.
- **Planned change:** Create an exercise checklist table and close each gap with the smallest change.
- **Dependencies:** None
- **Test case:** Checklist row per exercise
- **Acceptance result:** Open

### 14. Usability acceptance

**PARTIAL** · P1 · Independent experience

- **Existing implementation:** One informal student try-out on December 25 produced fixes for soft voices, missed words and directions.
- **Evidence:** docs/READ-WITH-ME.md (changes from the December 25 student try-out); commit 2d9495f
- **Affected files or services:** docs/
- **Gap:** No observation protocol, no recorded task completion or assistance, and no coverage of ages, devices, languages or accessibility settings.
- **Planned change:** Write a one-page observation protocol and record sessions with at least five students across K to 5 before any independence claim.
- **Dependencies:** Owner access to students; guardian permission
- **Test case:** Usability findings record
- **Acceptance result:** Open

### 15. Onboarding, placement and baseline

**PARTIAL** · P1 · Instructional foundations

- **Existing implementation:** Profiles hold a nickname, avatar, grown-up-chosen grade and band, goal and comfort settings. A grown-up check-in uses up to six comprehension answers to suggest a band, and the adult decides.
- **Evidence:** src/growth.ts (checkInResult); src/Garden.tsx (CheckIn); src/ReaderCards.tsx
- **Affected files or services:** src/growth.ts; src/ParentPanel.tsx
- **Gap:** No phonemic awareness, phonics, decoding, vocabulary or oral reading diagnostic. No saved baseline or comparable reassessment. No interests or language at onboarding.
- **Planned change:** Design an on-device diagnostic with the literacy specialist and label every result as an estimate.
- **Dependencies:** Decisions 4 and 6
- **Test case:** Diagnostic scoring tests with fixed fixtures
- **Acceptance result:** Open

### 16. Science of Reading and learning pathways

**PARTIAL** · P1 · Instructional foundations

- **Existing implementation:** Letter sounds, word lessons with build and spell, sight words, word families, vocabulary and comprehension. Missed items return, spaced checks recur, and a deterministic plan explains each suggestion.
- **Evidence:** docs/WORD-LESSONS.md; src/word-path.ts; src/learning-plan.ts; tests/word-path.test.ts; tests/learning-plan.test.ts
- **Affected files or services:** src/word-path.ts; src/phonics-content.ts; src/learning-plan.ts
- **Gap:** A small practice bank, no phonemic awareness strand, no literacy-specialist review, no older-reader materials, and the band never adapts without an adult.
- **Planned change:** Review scope and sequence with the specialist, then widen the item bank and the mastery rules.
- **Dependencies:** Decision 6
- **Test case:** Mastery and retention rule tests
- **Acceptance result:** Open

### 17. Daily learning session

**PARTIAL** · P1 · Instructional foundations

- **Existing implementation:** Start my reading runs a word lesson, a story and a paper activity. A grown-up sets 5, 10, 15 or 20 minutes.
- **Evidence:** docs/DAILY-READING.md; src/daily-reading.ts; tests/daily-reading.test.ts
- **Affected files or services:** src/DailyRoutine.tsx; src/useDailyReading.ts
- **Gap:** The plan comes from saved work, not assessment data. No weekly plan and no adult-set instructional priorities.
- **Planned change:** Feed diagnostic results into the routine once Requirement 15 exists. Add a weekly view.
- **Dependencies:** Requirement 15
- **Test case:** tests/daily-reading.test.ts
- **Acceptance result:** Open

### 18. Core AI reading tutor

**PARTIAL** · P1 · Real-time reading

- **Existing implementation:** Read With Me listens on the device, follows the place, lights words, notes words not heard, misheard or after a long pause, clears words read correctly later, and says any tapped word.
- **Evidence:** docs/READ-WITH-ME.md; src/read-with-me.ts; tests/read-with-me.test.ts (606 straight readings collect nothing; 600 of 604 planted errors noticed)
- **Affected files or services:** src/useReadingVoice.ts; src/ReadWithMe.tsx; src/read-with-me.ts
- **Gap:** No AI coaching, no decoding breakdown inside a story, no pronunciation teaching beyond word audio, English only, no browser listening, and device accuracy with children is unmeasured.
- **Planned change:** Add rule-based in-story support first (word parts, reread prompt). Treat cloud AI coaching as a separate approved change.
- **Dependencies:** Decision 3 for any cloud service
- **Test case:** Device reading samples; tests/read-with-me.test.ts
- **Acceptance result:** Open

### 19. Required reading modes

**PARTIAL** · P1 · Real-time reading

- **Existing implementation:** Read to Me with synchronized highlighting and speed control, Read With Me, independent reading (I read), word-by-word Guide me, and vocabulary practice.
- **Evidence:** docs/RECORDED-AUDIO.md; docs/READ-WITH-ME.md; tests/narration.test.ts; tests/reader-turn.test.ts
- **Affected files or services:** src/ReaderScreen.tsx; src/ReadWithMe.tsx; src/reader-turn.ts
- **Gap:** No named Echo Reading, Repeated Reading or Timed Fluency Practice modes. Five of eight modes exist.
- **Planned change:** Add Echo Reading from the existing sentence focus and narration. Add Repeated Reading with a non-speech progress record. Timed practice waits on Decision 4.
- **Dependencies:** Decision 4
- **Test case:** Mode tests for audio hand-off and pause
- **Acceptance result:** Open: 5 of 8 modes

### 20. AI instructional interaction

**MISSING** · P1 · Real-time reading

- **Existing implementation:** Scripted coach lines and authored clues only.
- **Evidence:** src/coach.ts; docs/COACH-LINES.md; no AI service in the code
- **Affected files or services:** None yet
- **Gap:** No conversational tutor that explains tasks or answers lesson questions.
- **Planned change:** Scope a bounded tutor with teacher-reviewed rules after the provider decision.
- **Dependencies:** Decisions 2, 3 and 6
- **Test case:** Tutor safety and quality evaluation set
- **Acceptance result:** Open

### 21. Digital library

**PARTIAL** · P1 · Content

- **Existing implementation:** 61 original illustrated stories (44 fiction, 17 nonfiction) with recorded narration, six topics, estimated grades, Florida B.E.S.T. labels, search, shelves, favorites, bookmarks, history, a recommended book and offline books.
- **Evidence:** docs/STORY-CATALOG.md; docs/BOOK-LABELS.md; tests/catalog.test.ts; tests/shelves.test.ts; tests/offline-books.test.ts
- **Affected files or services:** src/catalog.ts; src/book-labels.ts; src/shelves.ts; src/offline-books.ts
- **Gap:** No language filter, chapter books, biographies or intervention texts. Story Pack 2 (40 stories) and the social-emotional pack sit on branches and are not integrated.
- **Planned change:** Integrate Story Pack 2 after 1.0.1 ships. Add a language field to stories with the saved language work.
- **Dependencies:** Decision 1
- **Test case:** tests/catalog.test.ts
- **Acceptance result:** Open

### 22. AI personalized story generation

**MISSING** · P2 · Content

- **Existing implementation:** A grown-up can write a 40 to 500 word passage with three questions. Nothing is generated.
- **Evidence:** src/CustomStoryEditor.tsx; src/decodable.ts
- **Affected files or services:** None yet
- **Gap:** No generated stories, illustrations, narration, moderation or cultural review.
- **Planned change:** Design after the provider decision. Reuse the custom-story validation and the decodability checker.
- **Dependencies:** Decisions 2 and 3
- **Test case:** Moderation and reading-level tests
- **Acceptance result:** Open

### 23. Interactive vocabulary

**PARTIAL** · P1 · Content

- **Existing implementation:** Tap any word for a meaning, a hint and audio. Save words, keep a word bank, mark words known, and take a quiz on saved words. 244 authored entries.
- **Evidence:** src/WordSheet.tsx; src/WordBank.tsx; src/word-bank.ts; tests/word-bank.test.ts
- **Affected files or services:** src/WordSheet.tsx; src/word-bank.ts; src/vocabulary-choices.ts
- **Gap:** No syllables, synonyms, antonyms, illustrations, translation or spaced review schedule. Saved words carry no language.
- **Planned change:** Add spaced review using the word-lesson scheduler. Add optional fields to authored entries.
- **Dependencies:** None for English
- **Test case:** tests/word-bank.test.ts
- **Acceptance result:** Open

### 24. Comprehension engine

**PARTIAL** · P1 · Comprehension and engagement

- **Existing implementation:** 183 authored multiple-choice questions with supporting text and explanations. A clue follows the first miss, the answer is shown after the second, and only the first answer is saved.
- **Evidence:** src/story-questions.ts; src/tries.ts; tests/tries.test.ts; tests/finish-story.test.ts
- **Affected files or services:** src/ReaderScreen.tsx; src/story-questions.ts
- **Gap:** Multiple choice only. No true or false, written or oral responses, no skill tag per question, and no separate scored-assessment protocol.
- **Planned change:** Tag each question by skill, then add true or false and short written responses with accepted answers.
- **Dependencies:** Decision 6 for scoring rules
- **Test case:** Answer-key validation tests
- **Acceptance result:** Open

### 25. Motivation and gamification

**PARTIAL** · P2 · Comprehension and engagement

- **Existing implementation:** Stars, streaks, goals, a learning garden and a calmer setting. No public rankings.
- **Evidence:** docs/GARDEN.md; src/stars.ts; src/growth.ts; tests/stars.test.ts; tests/growth.test.ts
- **Affected files or services:** src/Garden.tsx; src/StarCards.tsx; src/stars.ts
- **Gap:** No badges, coins, unlockable stories, weekly challenges, certificates or a growing companion.
- **Planned change:** Add badges and a printable certificate first. Keep rewards tied to effort and growth.
- **Dependencies:** None
- **Test case:** tests/stars.test.ts
- **Acceptance result:** Open

### 26. Student dashboard

**NEEDS IMPROVEMENT** · P1 · Comprehension and engagement

- **Existing implementation:** Today shows one clear next step, a recommended book, goals, stars and progress. Saved words and practice sit one tap away.
- **Evidence:** App.tsx; src/recommend.ts; tests/recommend.test.ts; docs/screenshots/plan-today-390.jpg
- **Affected files or services:** App.tsx; src/DailyRoutine.tsx
- **Gap:** No assignments, and help and language settings are not reachable by the child.
- **Planned change:** Add a visible Help entry on Today. Assignments wait on accounts.
- **Dependencies:** Decision 2 for assignments
- **Test case:** Browser check of first visit and return visit
- **Acceptance result:** Open

### 27. Parent dashboard

**PARTIAL** · P1 · Family and institutions

- **Existing implementation:** A reading report for any span of days, month by month, print or share, a progress CSV, up to eight profiles, goals, a PIN gate and subscription management.
- **Evidence:** src/ReadingDashboard.tsx; src/reading-report.ts; tests/reading-report.test.ts; src/family-activity.ts
- **Affected files or services:** src/ReadingDashboard.tsx; src/ParentPanel.tsx; src/reading-report.ts
- **Gap:** No baseline against current estimates, no scheduled weekly or monthly report, no report language, and no notifications beyond trial reminders.
- **Planned change:** Add baseline and trend lines from saved first answers. Label measured data, estimates and recommendations.
- **Dependencies:** Requirement 15; Decision 4
- **Test case:** tests/reading-report.test.ts
- **Acceptance result:** Open

### 28. Teacher dashboard

**MISSING** · P3 · Family and institutions

- **Existing implementation:** Groups for today suggests small groups for readers on one device, with the reason beside each name, and prints or copies the plan.
- **Evidence:** docs/SMALL-GROUPS.md; src/small-groups.ts; tests/small-groups.test.ts
- **Affected files or services:** src/GroupsToday.tsx; src/group-plan.ts
- **Gap:** No classes, rosters, assignments, class progress, intervention records or teacher review of suggestions.
- **Planned change:** Build after accounts and roles exist. Reuse the small-group rules and their evidence lines.
- **Dependencies:** Decision 2
- **Test case:** Role and permission tests
- **Acceptance result:** Open

### 29. Administrator and district dashboard

**MISSING** · P3 · Family and institutions

- **Existing implementation:** None.
- **Evidence:** No server or role model in the code
- **Affected files or services:** None yet
- **Gap:** No school or district reporting, licenses, permissions or exports.
- **Planned change:** Build after the teacher dashboard, with aggregation and confidentiality rules.
- **Dependencies:** Decision 2; Requirement 28
- **Test case:** Tenant isolation tests
- **Acceptance result:** Open

### 30. MTSS and academic alignment

**PARTIAL** · P3 · Family and institutions

- **Existing implementation:** Each book and exercise shows a Florida B.E.S.T. benchmark chosen by rule. The app states that checks cannot establish a reading level or a diagnosis.
- **Evidence:** docs/BOOK-LABELS.md; src/book-labels.ts; tests/book-labels.test.ts
- **Affected files or services:** src/book-labels.ts
- **Gap:** Benchmarks are not teacher-confirmed. No Common Core mapping, no tiers, no intervention plans or documentation.
- **Planned change:** Have a literacy teacher confirm the labels. Add a configurable standards table, then Common Core.
- **Dependencies:** Decision 6
- **Test case:** tests/book-labels.test.ts
- **Acceptance result:** Open

### 31. Specialized AI agents

**MISSING** · P2 · AI agents and analytics

- **Existing implementation:** Deterministic modules do the planning, grouping, checking and recommending. There is no agent architecture.
- **Evidence:** src/learning-plan.ts; src/small-groups.ts; src/recommend.ts
- **Affected files or services:** None yet
- **Gap:** None of the eleven named agents exists.
- **Planned change:** Define each agent only where a deterministic rule cannot do the job, starting with story generation and the tutor.
- **Dependencies:** Decisions 2 and 3
- **Test case:** Structured-output contract tests
- **Acceptance result:** Open

### 32. Analytics and outcomes

**PARTIAL** · P4 · AI agents and analytics

- **Existing implementation:** Saved per reader on the device: finished stories, first answers, practice results, minutes, streaks, sight sets and paper notes. Month-by-month reports. Missing data is not shown as zero.
- **Evidence:** src/types.ts; src/reading-report.ts; tests/reading-report.test.ts
- **Affected files or services:** src/reading-report.ts; src/growth.ts
- **Gap:** No 30, 60 and 90 day trend views, no oral reading measures, and no commercial or operational telemetry.
- **Planned change:** Add interval trend views from existing records. Any telemetry needs a privacy review first.
- **Dependencies:** Decisions 2 and 4
- **Test case:** tests/reading-report.test.ts
- **Acceptance result:** Open

### 33. Accessibility and design consistency

**PARTIAL** · P1 · Accessibility and security

- **Existing implementation:** Labels, roles, states and live regions on controls, 44 point minimum targets, text scaling, reduced motion, three themes, two fonts, spacing, sentence focus and speed.
- **Evidence:** grep: 158 accessibilityLabel, 122 accessibilityRole, 40 live regions; src/ui.tsx; src/ReadingComfortSheet.tsx; docs/DESIGN.md
- **Affected files or services:** src/ui.tsx; every screen
- **Gap:** No recorded WCAG 2.2 AA evaluation, no screen-reader pass on devices, no right-to-left or script adaptation, and no captions review.
- **Planned change:** Run an automated pass on the web export and a manual VoiceOver and TalkBack pass. Record findings by screen.
- **Dependencies:** Device time
- **Test case:** Accessibility findings record
- **Acceptance result:** Open

### 34. Security and child privacy

**PARTIAL** · P0 · Accessibility and security

- **Existing implementation:** No account and no server. Data stays on the device. Speech is recognized on the device and nothing heard is kept. The PIN is stored as a salted digest. A privacy manifest and a published privacy policy exist. Reset this device deletes everything.
- **Evidence:** docs/READ-WITH-ME.md; app.json (privacyManifests); src/ParentGate.tsx; sproutreadingai.com/privacy (effective December 23, 2026)
- **Affected files or services:** app.json; src/ParentGate.tsx; src/progress-storage.ts
- **Gap:** No recorded COPPA, FERPA or state review by an attorney. The privacy page does not describe parental consent. Local data is not encrypted. Seven open dependency advisories.
- **Planned change:** Obtain the legal review before any account, cloud speech or institutional release. Track the advisories and upgrade with the next Expo SDK.
- **Dependencies:** Decisions 2 and 3; attorney
- **Test case:** npm audit; privacy checklist
- **Acceptance result:** Open

### 35. Technical architecture and integrations

**PARTIAL** · P3 · Architecture and rollout

- **Existing implementation:** One Expo project for iOS, Android and a browser preview. EAS build profiles for development, preview, simulator, production and TestFlight. A custom StoreKit module.
- **Evidence:** app.json; eas.json; modules/sprout-store; docs/MOBILE-HANDOFF.md
- **Affected files or services:** app.json; eas.json
- **Gap:** No backend, staging environment, monitoring, backups or continuous integration. No Android build yet. No classroom or rostering integrations.
- **Planned change:** Add continuous integration now. Stand up backend and staging only after Decision 2.
- **Dependencies:** Decision 2
- **Test case:** Build and export checks per platform
- **Acceptance result:** Open

### 36. Commercial functionality

**PARTIAL** · P4 · Architecture and rollout

- **Existing implementation:** Sprout Family monthly and yearly subscriptions through the App Store with a 7-day trial, Restore, twelve free stories, and trial reminders. Prices come from the App Store.
- **Evidence:** docs/FAMILY-PLAN.md; src/family-plan.ts; modules/sprout-store/apple/SproutStoreModule.swift; tests/family-plan.test.ts; tests/trial.test.ts
- **Affected files or services:** src/family-plan.ts; src/useFamilyPlan.ts; src/FamilyPlanPage.tsx
- **Gap:** Not yet live: purchases are untested on a device and 1.0.1 has not been resubmitted. No Android or web checkout and no tutor, classroom, school or district plans.
- **Planned change:** Finish the purchase and Restore tests on TestFlight. Do not change prices or activate charges without approval.
- **Dependencies:** Decision 1; owner device tests
- **Test case:** TestFlight purchase, renewal and Restore checks
- **Acceptance result:** Open

### 37. Prioritized implementation sequence

**COMPLETE** · P0 · Architecture and rollout

- **Existing implementation:** The remediation plan orders the work P0 to P4 by dependency and keeps all ten languages in scope.
- **Evidence:** docs/audit/BUILD-AUDIT.md (Remediation plan)
- **Affected files or services:** docs/audit/
- **Gap:** The plan must be revised as decisions arrive.
- **Planned change:** Update the plan with each decision and each completed task.
- **Dependencies:** None
- **Test case:** Document review
- **Acceptance result:** Met for the audit phase

### 38. Testing and evidence

**PARTIAL** · P0 · Verification and release

- **Existing implementation:** 332 unit and rule tests, a type check, a web export, and browser scripts for the story flow, groups and the web preview.
- **Evidence:** tests/ (45 test files, 3 browser scripts); /docs/VERIFICATION*.md
- **Affected files or services:** tests/
- **Gap:** No continuous integration, no device automation, and no accessibility, security, performance or speech test suites.
- **Planned change:** Add continuous integration, then an automated accessibility pass on the web export.
- **Dependencies:** None
- **Test case:** npm test in a pull-request workflow
- **Acceptance result:** Open

### 39. Production and store acceptance

**PARTIAL** · P0 · Verification and release

- **Existing implementation:** The App Store record, subscriptions, privacy policy, support page and a review video exist. Version 1.0 (9) was submitted on December 23 and withdrawn.
- **Evidence:** docs/FAMILY-PLAN.md; eas.json (ascAppId 6850480724); sproutreadingai.com/privacy
- **Affected files or services:** app.json; eas.json
- **Gap:** Version 1.0.1 awaits build 11, purchase and Restore tests, an iPad check and a new review video. Google Play has not been started. No language matrix sign-off or independent usability evidence.
- **Planned change:** Finish 1.0.1 on the tested build. Describe the app only by what the matrix shows as complete.
- **Dependencies:** Decision 1; owner device tests
- **Test case:** Store build on supported devices
- **Acceptance result:** Open

### 40. Required deliverables and status report

**PARTIAL** · P0 · Verification and release

- **Existing implementation:** Build audit, traceability matrix, language matrix, roadmap, architecture and data notes, test results and change history are in the repository.
- **Evidence:** docs/audit/; docs/MOBILE-HANDOFF.md; docs/SAVED-FIELDS.md; docs/VERIFICATION*.md
- **Affected files or services:** docs/
- **Gap:** No usability findings, accessibility findings, security and privacy findings, consolidated rollback and deployment instructions, or release readiness report.
- **Planned change:** Add each record as its work is done. Do not write a readiness report before the evidence exists.
- **Dependencies:** Requirements 14, 33 and 34
- **Test case:** Document review
- **Acceptance result:** Open

### 41. Immediate execution directive

**PARTIAL** · P0 · Verification and release

- **Existing implementation:** Build located, baseline recorded, every requirement and language audited, plan written, and the first approved-scope change made on an isolated branch.
- **Evidence:** docs/audit/; src/languages.ts; tests/languages.test.ts
- **Affected files or services:** docs/audit/; src/languages.ts; src/data-schema.ts
- **Gap:** Most remaining work waits on the six owner decisions.
- **Planned change:** Proceed down the plan as decisions arrive.
- **Dependencies:** Decisions 1 to 6
- **Test case:** Matrix updated per task
- **Acceptance result:** Open

## Supplemental directive in full

### S01. Governing instructions

**COMPLETE** · P0 · Supplement

- **Existing implementation:** This audit treats the directive as binding beside the master handoff. Nothing was redesigned or replaced.
- **Evidence:** docs/audit/BUILD-AUDIT.md
- **Affected files or services:** docs/audit/
- **Gap:** Applies to every later task.
- **Planned change:** Check each change against both documents.
- **Dependencies:** None
- **Test case:** Document review
- **Acceptance result:** Met for the audit phase

### S02. Advanced product audit with category scores

**COMPLETE** · P0 · Supplement

- **Existing implementation:** Fourteen categories scored against one rubric with cited evidence, the deficiencies named, and a corrective action plan with acceptance criteria.
- **Evidence:** docs/audit/BUILD-AUDIT.md (Preliminary scores; Corrective action plan)
- **Affected files or services:** docs/audit/
- **Gap:** Scores are preliminary. Seven categories have no user or device data behind them.
- **Planned change:** Rescore after each phase with new evidence.
- **Dependencies:** None
- **Test case:** tests/audit-matrix.test.ts
- **Acceptance result:** Met. Rescore per phase

### S03. Advanced reading intelligence system

**PARTIAL** · P1 · Supplement

- **Existing implementation:** Saved across sessions: words to visit again with a reason and a count, first answers, practice attempts by item, word-lesson history with spaced checks, paper notes, and words marked known.
- **Evidence:** src/practice-words.ts; src/word-path.ts; src/carry-over.ts; src/growth.ts (skillReport); src/types.ts
- **Affected files or services:** src/learning-plan.ts; src/growth.ts; a new profile module
- **Gap:** The records are not joined into one instructional profile. No comprehension skill tags, no fluency or accuracy record, no record of which support helped, and no learning preferences.
- **Planned change:** Build one derived profile from the existing records, with no new saved data. Add question skill tags.
- **Dependencies:** None for the derived profile; Decision 4 for fluency and accuracy
- **Test case:** Profile tests from fixed saves
- **Acceptance result:** Open

### S04. Proactive intervention specialist

**PARTIAL** · P1 · Supplement

- **Existing implementation:** Word lessons already run a cycle for sound patterns: lesson, guided build and spell, a passage, a paper check and spaced rechecks, with a status of new, learning, ready, carries over or revisit.
- **Evidence:** src/carry-over.ts (carryStatus); src/word-path.ts; docs/WORD-LESSONS.md; tests/word-path.test.ts
- **Affected files or services:** src/carry-over.ts; src/learning-plan.ts; src/next-units.ts
- **Gap:** The cycle covers taught spelling patterns only. Nothing does this for multisyllabic words, vocabulary or comprehension, and improvement is not measured and reported.
- **Planned change:** Extend the same cycle to the weaknesses the profile finds, one skill area at a time, and report the before and after.
- **Dependencies:** S03; Decision 6 for skill definitions
- **Test case:** Cycle tests per skill area
- **Acceptance result:** Open

### S05. Enhanced AI reading tutor

**PARTIAL** · P1 · Supplement

- **Existing implementation:** Listens on the device, tracks words, notes possible errors, recognizes a later correct reading, says any tapped word, gives clues and asks three questions per story.
- **Evidence:** docs/READ-WITH-ME.md; tests/read-with-me.test.ts; tests/tries.test.ts
- **Affected files or services:** src/read-with-me.ts; src/ReaderScreen.tsx; src/coach.ts
- **Gap:** No decoding strategy teaching in a story, no alternative explanation when a reader is confused, no support that adapts to performance, and no validation across ages, accents and languages.
- **Planned change:** Add rule-based support levels driven by the profile. Validate with recorded device sessions.
- **Dependencies:** S03; device testing; Decision 3 for cloud AI
- **Test case:** Device reading samples by age and accent
- **Acceptance result:** Open

### S06. Multilingual instructional intelligence

**MISSING** · P1 · Supplement

- **Existing implementation:** English only, with Spanish directions in some activities.
- **Evidence:** docs/audit/LANGUAGE-MATRIX.md
- **Affected files or services:** src/languages.ts; content and audio
- **Gap:** None of the fourteen listed capabilities exists in the nine other languages.
- **Planned change:** Same path as master requirements 07 to 11. The language matrix is the language-specific functionality matrix.
- **Dependencies:** Decisions 3, 5 and 6
- **Test case:** tests/languages.test.ts
- **Acceptance result:** Open: 0 of 10 languages pass

### S07. Signature AI companion

**PARTIAL** · P2 · Supplement

- **Existing implementation:** Milo, Luna and Bibi already coach: they give spoken directions, clues, encouragement and praise. The garden grows with finished practice.
- **Evidence:** src/coach.ts; src/CoachBubble.tsx; tests/coach.test.ts; docs/COACH-LINES.md; docs/GARDEN.md
- **Affected files or services:** src/coach.ts; src/CoachBubble.tsx; src/Garden.tsx
- **Gap:** No welcome by name, no worked demonstrations, no age-adapted lines, no growth stages tied to reading progress, and English only apart from Spanish directions.
- **Planned change:** Enhance the three existing coaches. Tie the garden stages to demonstrated progress.
- **Dependencies:** None for English
- **Test case:** tests/coach.test.ts
- **Acceptance result:** Open

### S08. Personalized 90-day reading program

**MISSING** · P1 · Supplement

- **Existing implementation:** A daily routine and a deterministic next-step plan exist. There is no baseline, phase structure or reassessment.
- **Evidence:** src/daily-reading.ts; src/learning-plan.ts
- **Affected files or services:** src/learning-plan.ts; a new program module
- **Gap:** No initial assessment, no 30, 60 and 90 day phases, no final reassessment or progress report.
- **Planned change:** Build on the diagnostic (master 15) and the profile (S03). Advance by demonstrated learning, not by date.
- **Dependencies:** Master 15; S03; Decisions 4 and 6
- **Test case:** Program progression tests
- **Acceptance result:** Open

### S09. Intelligent daily learning sessions

**PARTIAL** · P1 · Supplement

- **Existing implementation:** Start my reading gives one clear path: word, story, paper. It resumes saved work and respects a grown-up time setting.
- **Evidence:** docs/DAILY-READING.md; tests/daily-reading.test.ts; docs/screenshots/daily-today-390.jpg
- **Affected files or services:** src/DailyRoutine.tsx; src/useDailyReading.ts
- **Gap:** The session does not include a review of earlier skills chosen from performance, vocabulary work, or a progress summary at the end.
- **Planned change:** Let the profile choose the review and vocabulary steps, and add a short summary screen.
- **Dependencies:** S03
- **Test case:** tests/daily-reading.test.ts
- **Acceptance result:** Open

### S10. Independent student usability

**NEEDS IMPROVEMENT** · P1 · Supplement

- **Existing implementation:** Spoken directions on every card, replay, clues, visible microphone state and a clear next step.
- **Evidence:** docs/READING-FLOW.md; tests/check-story.cjs (passed)
- **Affected files or services:** Activity screens; src/coach.ts
- **Gap:** The learning objective, a completed example and how success is decided are not stated in every exercise. No testing with representative students.
- **Planned change:** Same work as master 12 to 14: checklist, practice card, then recorded student sessions.
- **Dependencies:** Access to students
- **Test case:** Usability findings record
- **Acceptance result:** Open

### S11. Intelligent story generation

**MISSING** · P2 · Supplement

- **Existing implementation:** No story generation exists. The directive says to improve the existing function, so this is new work. A decodability checker exists for authored passages.
- **Evidence:** src/decodable.ts; src/CustomStoryEditor.tsx
- **Affected files or services:** None yet
- **Gap:** No generated stories aimed at a reader's weak patterns, vocabulary or interests.
- **Planned change:** Same path as master 22, with the profile choosing the target pattern.
- **Dependencies:** Decisions 2 and 3; S03
- **Test case:** Moderation, level and pattern-coverage tests
- **Acceptance result:** Open

### S12. Writing and oral response component

**MISSING** · P2 · Supplement

- **Existing implementation:** Multiple-choice answers only. The paper activity has a child write a word for a grown-up.
- **Evidence:** src/story-questions.ts; docs/DAILY-READING.md
- **Affected files or services:** src/ReaderScreen.tsx
- **Gap:** No summary, retell, main idea or open response, and nothing evaluates one.
- **Planned change:** Start with prompts a grown-up reviews. Automatic evaluation needs an approved AI service and scoring criteria.
- **Dependencies:** Decisions 3 and 6
- **Test case:** Scoring agreement against human raters
- **Acceptance result:** Open

### S13. Enhanced parent reporting

**PARTIAL** · P1 · Supplement

- **Existing implementation:** A reading report for any span of days with first answers, finished stories, minutes, sight words and paper notes. It prints, shares and exports. One home practice step is suggested per story.
- **Evidence:** src/reading-report.ts; src/ReadingDashboard.tsx; src/family-activity.ts; tests/reading-report.test.ts; tests/family-activity.test.ts
- **Affected files or services:** src/reading-report.ts; src/ReadingDashboard.tsx
- **Gap:** No initial assessment, fluency or accuracy, intervention progress, charts beyond the month view, 90-day report or report language.
- **Planned change:** Add weaknesses and intervention progress from the profile. Add weekly, monthly and 90-day views with charts.
- **Dependencies:** S03; master 15; Decision 4
- **Test case:** tests/reading-report.test.ts
- **Acceptance result:** Open

### S14. Teacher and school leadership capabilities

**MISSING** · P3 · Supplement

- **Existing implementation:** One-device small groups with the reason beside each name.
- **Evidence:** docs/SMALL-GROUPS.md; tests/small-groups.test.ts
- **Affected files or services:** src/GroupsToday.tsx
- **Gap:** No teacher or leader accounts, class data, review of recommendations or permissions.
- **Planned change:** Same path as master 28 and 29.
- **Dependencies:** Decision 2
- **Test case:** Role and permission tests
- **Acceptance result:** Open

### S15. Premium supplemental learning resources

**PARTIAL** · P2 · Supplement

- **Existing implementation:** A printable home pack with one worksheet per word lesson, a printable group plan and a printable reading report.
- **Evidence:** public/Sprout-Reading-at-home.pdf; src/print-lesson.ts; src/share-groups.ts; docs/DAILY-READING.md
- **Affected files or services:** src/print-lesson.ts; assets/paper/
- **Gap:** No personalized weekly packet, vocabulary or comprehension sheets, fluency sheets or teacher resources. English only.
- **Planned change:** Generate a weekly packet on the device from the profile: words to visit again, the current pattern and saved vocabulary.
- **Dependencies:** S03
- **Test case:** Packet content tests from fixed saves
- **Acceptance result:** Open

### S16. Student engagement and retention

**PARTIAL** · P2 · Supplement

- **Existing implementation:** Daily goal, streaks, stars for finished stories and learned words, a garden and a calmer setting. Speed is never rewarded.
- **Evidence:** src/stars.ts; src/growth.ts; tests/stars.test.ts
- **Affected files or services:** src/stars.ts; src/Garden.tsx
- **Gap:** No milestones, vocabulary awards, challenges, certificates or unlockable content. No engagement data.
- **Planned change:** Same path as master 25.
- **Dependencies:** None
- **Test case:** tests/stars.test.ts
- **Acceptance result:** Open

### S17. Accessibility and inclusive design

**PARTIAL** · P1 · Supplement

- **Existing implementation:** Text size, letter and line spacing, two fonts, three themes, sentence focus, spoken directions, narration speed, labels and roles for screen readers.
- **Evidence:** src/ReadingComfortSheet.tsx; src/ui.tsx; grep counts in master 33
- **Affected files or services:** src/ui.tsx; every screen
- **Gap:** No WCAG 2.2 AA evaluation on record, no device screen-reader pass, keyboard access checked only in the browser, and no assessment accommodations.
- **Planned change:** Same path as master 33. The app makes no dyslexia or disability claim and should keep it so.
- **Dependencies:** Device time
- **Test case:** Accessibility findings record
- **Acceptance result:** Open

### S18. AI performance and operating costs

**PARTIAL** · P4 · Supplement

- **Existing implementation:** The build has no AI, speech, image or cloud service, so its per-student operating cost is zero apart from store fees and static hosting. Narration is recorded once and reused.
- **Evidence:** No network calls beyond the store and static assets (grep of src); docs/RECORDED-AUDIO.md
- **Affected files or services:** None yet
- **Gap:** No cost model for the AI features the directives require.
- **Planned change:** Estimate cost per student and per session before choosing providers. Prefer rules and cached content where they are reliable.
- **Dependencies:** Decision 3
- **Test case:** Cost model review
- **Acceptance result:** Open

### S19. Advanced product quality targets

**PARTIAL** · P0 · Supplement

- **Existing implementation:** Each of the ten targets has a recorded status, a measurement method and a corrective action. Two are met today.
- **Evidence:** docs/audit/BUILD-AUDIT.md (Quality targets)
- **Affected files or services:** docs/audit/
- **Gap:** Eight targets cannot be verified yet.
- **Planned change:** Close each limitation in the order the plan gives.
- **Dependencies:** Several decisions
- **Test case:** Target table review per phase
- **Acceptance result:** Open: 2 of 10 met

### S20. Pilot testing program

**MISSING** · P2 · Supplement

- **Existing implementation:** None.
- **Evidence:** No pilot plan in the repository
- **Affected files or services:** docs/
- **Gap:** No pilot design, consent materials, comparable assessments or feedback instruments.
- **Planned change:** Write the pilot plan after the diagnostic exists. Run it only with owner approval and consent.
- **Dependencies:** Owner approval; master 15; attorney review
- **Test case:** Pilot plan review
- **Acceptance result:** Open

### S21. Commercial readiness

**PARTIAL** · P4 · Supplement

- **Existing implementation:** A free tier of twelve stories and all word practice, and Sprout Family monthly and yearly through the App Store.
- **Evidence:** docs/FAMILY-PLAN.md; tests/family-plan.test.ts
- **Affected files or services:** src/family-plan.ts
- **Gap:** Not yet live. No Plus, Premium, tutor, classroom, school or district plans, and no acquisition, conversion or retention data.
- **Planned change:** Launch 1.0.1, then gather conversion data before adding tiers. No price or payment change without approval.
- **Dependencies:** Decision 1
- **Test case:** TestFlight purchase checks
- **Acceptance result:** Open

### S22. Advanced product quality scorecard

**COMPLETE** · P0 · Supplement

- **Existing implementation:** Eight categories scored with one published rubric and cited evidence. The scores are not inflated.
- **Evidence:** docs/audit/BUILD-AUDIT.md (Scorecard)
- **Affected files or services:** docs/audit/
- **Gap:** Scores change only with new evidence.
- **Planned change:** Rescore per phase.
- **Dependencies:** None
- **Test case:** tests/audit-matrix.test.ts
- **Acceptance result:** Met. Baseline 3.4 of 10

### S23. Comprehensive regression testing

**PARTIAL** · P0 · Supplement

- **Existing implementation:** Every change in this pass was followed by the type check and the full test suite. Saved progress, library content, activities, navigation and subscriptions rules have tests.
- **Evidence:** 332 baseline tests; tests/saved-fields.test.ts; tests/save-foundation.test.ts
- **Affected files or services:** tests/
- **Gap:** No accounts, AI tutoring or dashboards on a server exist to test. No device or accessibility regression suite and no continuous integration.
- **Planned change:** Add continuous integration and a browser regression run per pull request.
- **Dependencies:** Permission to add a workflow file
- **Test case:** Pull-request checks
- **Acceptance result:** Open

### S24. Corrective action report

**COMPLETE** · P0 · Supplement

- **Existing implementation:** The phase report lists what was reviewed, the deficiencies, the baseline scores, what changed, files touched, what was preserved, tests, remaining gaps, language status and approvals needed.
- **Evidence:** docs/audit/BUILD-AUDIT.md (Corrective action report, phase 1)
- **Affected files or services:** docs/audit/
- **Gap:** One report per phase.
- **Planned change:** Repeat at the end of each phase.
- **Dependencies:** None
- **Test case:** Document review
- **Acceptance result:** Met for phase 1

### S25. Final product acceptance requirements

**PARTIAL** · P0 · Supplement

- **Existing implementation:** Technical stability and preservation of working functionality are shown. Privacy protection is strong by design.
- **Evidence:** Baseline checks; docs/READ-WITH-ME.md
- **Affected files or services:** docs/audit/
- **Gap:** Eleven of the fourteen conditions are not yet demonstrated, so Sprout must not be described as a premium, market-ready platform.
- **Planned change:** Keep store and website wording to what the matrix shows as complete.
- **Dependencies:** All decisions
- **Test case:** Release readiness review
- **Acceptance result:** Open: 3 of 14 conditions shown

### S26. Immediate execution directive

**PARTIAL** · P0 · Supplement

- **Existing implementation:** Steps 1 to 7 are done. Steps 8 to 11 have begun with the language foundation. Steps 12 and 13 are recorded as the baseline scores and the remaining requirements.
- **Evidence:** docs/audit/; src/languages.ts
- **Affected files or services:** docs/audit/; src/
- **Gap:** Most enhancement work remains.
- **Planned change:** Continue down the corrective action plan.
- **Dependencies:** Decisions 1 to 6
- **Test case:** Matrix updated per task
- **Acceptance result:** Open

### S27. Final governing directive

**PARTIAL** · P0 · Supplement

- **Existing implementation:** Working features are preserved and nothing was overhauled.
- **Evidence:** Baseline and post-change test runs
- **Affected files or services:** All
- **Gap:** The measure of success, demonstrated reading improvement, has no evidence yet.
- **Planned change:** Tie each later change to a measurable effect on the learning experience.
- **Dependencies:** Pilot (S20)
- **Test case:** Phase reports
- **Acceptance result:** Open
