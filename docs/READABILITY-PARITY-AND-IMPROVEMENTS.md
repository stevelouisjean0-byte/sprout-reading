# Readability parity and Sprout improvements

Research snapshot: December 13, 2026. Product: original Sprout Reading app for elementary readers on iPhone and Android.

**Goal:** retain the useful capabilities Readability already offers, address evidenced friction, and build a distinct, polished reading experience. **Status:** the v0.3 local prototype integrates sixty original illustrated stories and the improvements listed below. Verification scope, including the current browser limitation, is recorded in VERIFICATION.md; native-device and production service work remain. The web preview and local prototype do not establish complete product parity or validated tutoring.

## How to interpret the evidence

“Confirmed” means described by the publisher in the linked official source, not independently tested for effectiveness. Store reviews are individual reported experiences; device, version, configuration, and cause often cannot be established. A “recurring report” below means at least two distinct accounts described related friction, not that the problem affects most users. Duplicate renderings of one review count once.

Reviews are mixed: for example, Ms. Garibay describes successful recognition of her child's speech, while Zacrino63401 praises engagement despite reported problems [R9]. Treat both kinds of evidence as research inputs. Do not infer diagnosis, guaranteed benefit, or universal failure.

“Integration” means source work being connected and checked. Consult [VERIFICATION.md](VERIFICATION.md) for completed checks; native device results remain outstanding.

## Feature baseline and honest Sprout status

| Capability | Readability evidence | Sprout status / remaining work |
| --- | --- | --- |
| Read-aloud correction | Publisher describes real-time pronunciation correction and problem-word highlighting [R9] | **Partial:** optional OS recognition highlights transcript matches. No validated pronunciation assessment. |
| Spoken comprehension | Questions and answers spoken aloud, with feedback and retries [R1] | **Partial:** authored multiple-choice questions, evidence and explanation. Semantic spoken-answer assessment remains production work. |
| Vocabulary | Pronunciation, meaning, context, personal word list [R9] | **Partial:** curated definitions, word playback, saved-word collection. Definitions for arbitrary words are not provided. |
| Phonics | Publisher describes letter-sound modeling, practice, feedback and reinforcement games [R3] | **Integration:** word-family practice; no complete phoneme curriculum or evaluated spoken-phoneme grading. |
| Additional skill practice | Phonics and comprehension are confirmed; exact full exercise inventory is unverified [R1][R3] | **Integration:** forty-five items across word families, sentence building and contextual vocabulary. |
| Adaptive level and placement | FAQ describes progression at consistent 92% reading accuracy and adult-selected starting level [R1] | **Partial:** adult-selected bands plus transparent practice-based suggestions. No standardized placement or automatic promotion. |
| Library and genres | Illustrated leveled stories and educational works are advertised [R9] | **Implemented locally:** sixty illustrated original stories, twenty per band, including 43 fiction and 17 nonfiction texts. No broad licensed publisher catalog. |
| Storytime | Narration with synchronized word highlighting [R5] | **Integration:** device TTS and boundary-based highlighting where supported; voices/timing need device QA. |
| Discovery and rereading | Publisher describes selecting material suited to the reader [R9] | **Integration:** title/category search, unread/favorites shelves, deterministic recommendations and intentional rereading. |
| Progress measurements | Books, time, accuracy, WCPM and comprehension are described [R1][R4] | **Partial:** completed lessons, foreground activity time, first-answer comprehension and practice scores. No calibrated fluency/accuracy metric. |
| Reports | Parent dashboard and shareable reports [R4] | **Integration:** local seven-day summary plus CSV/share. No scheduled email or delivery tracking. |
| Multiple readers | Up to three children in the family offering [R11] | **Integration:** eight local nickname profiles. This is not family account sync or teacher rostering. |
| Goals and alerts | Goals, schedules and reading alerts are described [R1][R13] | **Partial:** goals/streaks/milestones. No notification scheduler or remote reading alerts. |
| Rewards | Stars and career-themed mascot badges are described in the FAQ [R1] | **Partial:** local milestones and a garden identity; no equivalent complete star/badge rules. |
| Accessibility and comfort | Fonts, size, spacing, page colors, guides and highlighting already exist [R7] | **Integration:** per-reader themes, typography, spacing and sentence focus. Accessibility QA remains required. |
| Waiting and assistance | Patient/Extra Patient timing and slower narration already exist [R8] | **Integration:** explicit pause and self-paced reading; no automatic speech-error correction to tune. Tiered decoding hints remain planned. |
| Own passages / OCR | Upload was unavailable in a support article last updated in 2020; current OCR/import scope is unverified [R12] | **Integration:** adult-pasted 40–500-word passages and three adult-authored questions. No camera OCR or automatic questions. |
| Teacher features | Student records, level editing, CSV/XLSX import and report workflow are documented [R6] | **Not implemented:** authenticated teacher roles, roster import, assignments and classroom reporting. |
| Offline behavior | Exact current split between offline content and tutoring could not be verified | **Limited:** bundled/native-local content architecture; actual airplane-mode QA pending. No offline web cache or sync queue. |
| Accounts and synchronization | Product is account-based; exact sync/recovery behavior was not verified | **Not implemented:** device-local storage and a PIN gate only; no backend, authenticated accounts or cross-device sync. |
| Languages | English appears in App Store metadata [R9]; complete tutor-language coverage is unverified | **English only:** no multilingual content/assessment rollout. |

The checked text inventory now contains **sixty original texts, 180 story questions and 240 authored vocabulary entries**, separate from forty-five practice items. The [complete catalog](STORY-CATALOG.md) lists all titles, settings, genres, counts, and factual-source notes. Headwords can repeat. Text readiness does not establish professionally certified reading levels or a validated curriculum.

## Opportunities supported by evidence

Acceptance checks below describe required behavior. Text, asset, browser-flow, and build checks are recorded in VERIFICATION.md; physical-device speech outcomes still require validation. These requirements do not claim that the prototype already fixes every reported issue or outperforms Readability.

| Evidence and confidence | Sprout response | Measurable acceptance check |
| --- | --- | --- |
| **Recurring recognition friction:** Kyann Akers reports a word-advance blockage; “the hungry, hungry hamster” reports missed fast speech [R10][R11]. | Existing microphone-free continuation; integrate pause and clear recognition status. Later add explicit retry/help/adult-review paths. | No recognition result can block page completion. Silence/noise yields no pronunciation score. Navigation always ends capture. |
| **Recurring spoken-answer trouble:** Pklovato and Allenetria report difficulty with comprehension responses [R10]. | Keep deterministic questions now; future spoken grading uses authored rubrics and a visible alternate answer route. | For each future spoken item, test correct paraphrases, partial answers, negation and plausible wrong answers. An unrecognized response is not graded incorrect. |
| **Recurring narration complaints:** the same two distinct accounts report tutor pronunciation issues [R10]. | Review story/audio content; add pronunciation overrides or reviewed recordings where needed. Word-family help uses whole-word examples, not a claim of phoneme scoring. | Review every released passage with intended voices; regress names, capitals, heteronyms and target sound examples on both platforms. |
| **Individual request for better decoding help:** ALGabehart wants sound-out prompts [R10]. Current Readability patience controls already exist [R8]. | Child-controlled pause now; planned hint ladder from cue to blending to full word. | Self-paced mode never reveals a word merely because of hesitation. Reader can request another hint without resetting progress. |
| **Individual content/import request:** TangibleGnu3718 asks to read photographed books [R10]; older upload documentation is inconclusive today [R12]. | Sixty illustrated texts; search/location/genre filters, unread/favorites, and adult-authored passage workflow implemented locally. OCR remains a separate planned feature. | Sixty valid stories, twenty per band; no broken filters. Reject passages outside 40–500 words or missing three valid questions; preserve existing library records. |
| **Individual parent-control/report report:** Zacrino63401 describes accidental profile deletion and absent reports [R9]. Readability already has reporting [R4]. | Local PIN gate, explicit destructive-action confirmation, on-demand local summary/export; future authenticated recovery and report delivery status. | Child navigation cannot invoke destructive actions without the gate. Export counts reconcile with saved sessions; failed persistence/delivery is visible. |
| **Individual brightness report:** Kyann Akers [R11]. Readability already offers softer colors and display adjustments [R7][R8]. | Integrate paper/cream/night and a reachable comfort panel; keep richer cover art outside the reading column. | Preferences persist per reader; largest text and all themes remain readable without clipping; screen-reader and contrast review recorded. |
| **Individual setup failure:** Cassidy Smith reports setup repeating and failing to load [R11]. Cause is unverified. | Preserve valid local data, expose save failures, and provide resumable/cancelable setup. | Interrupt each setup/save step; relaunch recovers the last valid state. A failed write never replaces valid history with empty data. |
| **Documented transparency opportunity:** FAQ gives a 92% progression threshold but the reviewed FAQ does not define all scoring/sample rules [R1]. | Show the source counts and rule behind each Sprout suggestion; keep adults in control of bands. | Every suggestion has a reason; insufficient history cannot trigger a progression recommendation. No heuristic is labeled a validated grade assessment. |
| **Unverified offline contract, not a proven competitor absence.** | State which actions require connectivity; keep native text/practice available without speech; plan offline packs/sync only with a tested contract. | Airplane-mode matrix distinguishes content, voice and sync. No generic “works offline” claim until the relevant cases pass. |

Subscription complaints also appear in reviews, but transaction circumstances were not verified. Sprout currently has no billing implementation. If monetized later, specify purchase channel, renewal status, cancellation route and entitlement recovery, then test those flows with store sandbox transactions.

## What “all features and more” still requires

1. **Speech and assessment:** audio-aware pronunciation/fluency evaluation, child-speech testing, uncertainty handling, human review, and criteria for when a score is reliable. Basic transcription is insufficient evidence.
2. **Spoken comprehension:** reviewed rubrics, paraphrase handling, separation of recognition failure from understanding, safe bounded feedback, and alternative input.
3. **Curriculum and catalog:** editorial review, deliberate phonics/reading progression, owned or licensed content, variety by interests and reading demands, and consistent audio/art QA.
4. **Production services:** parent accounts and appropriate consent, durable sync, recovery/deletion, teacher roles and rosters, notifications, remote reports, and secure provider access.
5. **Native delivery:** authenticated build setup, installable iPhone/Android test builds, device/accessibility testing, store assets and evidence-supported claims.

No provider keys, account access, native signing or cloud service is created by this document. The local prototype work improves local practice, adult control, discovery and presentation; it does not replace the production work above.

## Primary sources

Sources were reviewed December 13, 2026. Store pages dynamically select reviews and may show different accounts later. Dates without a displayed year are left unexpanded.

- **R1:** [Readability FAQ][R1] — feature descriptions, progression, goals and rewards.
- **R3:** [Readability phonics][R3] — phonics product scope.
- **R4:** [Progress dashboard][R4] — parent metrics/reporting.
- **R5:** [Storytime][R5] — narrated reading/highlighting.
- **R6:** [Educator FAQ][R6] — roster and reporting workflow.
- **R7:** [Publisher accessibility guidance][R7] — current display controls.
- **R8:** [Publisher pacing guidance][R8] — Patient/Extra Patient and softer page settings.
- **R9:** [US App Store listing][R9] — publisher features; Ms. Garibay (September 8, 2023), Zacrino63401 (August 26, 2025).
- **R10:** [US App Store reviews][R10] — Pklovato (November 6), Allenetria (August 11), “the hungry, hungry hamster” (July 7), TangibleGnu3718 (August 17), ALGabehart (relative recent date).
- **R11:** [US Google Play listing/reviews][R11] — Kyann Akers (November 10, 2026), Cassidy Smith (November 30, 2026).
- **R12:** [Own-book upload support article][R12] — last updated August 10, 2020; historical limit only.
- **R13:** [Readability homepage][R13] — product positioning and alerts.

[R1]: https://www.readabilitytutor.com/faqs
[R3]: https://www.readabilitytutor.com/phonics
[R4]: https://www.readabilitytutor.com/progress-dashboard
[R5]: https://www.readabilitytutor.com/storytime
[R6]: https://www.readabilitytutor.com/edu/faqs
[R7]: https://www.readabilitytutor.com/blog/empower-students-with-dyslexia
[R8]: https://www.readabilitytutor.com/blog/autism-reading-comprehension
[R9]: https://apps.apple.com/us/app/readability-learn-to-read/id1477213383
[R10]: https://apps.apple.com/us/app/readability-learn-to-read/id1477213383?platform=ipad&see-all=reviews
[R11]: https://play.google.com/store/apps/details?hl=en_US&id=com.readability.androidapp
[R12]: https://readabilitytutor.zendesk.com/hc/en-us/articles/360034312354-Can-I-upload-my-own-books
[R13]: https://www.readabilitytutor.com/
