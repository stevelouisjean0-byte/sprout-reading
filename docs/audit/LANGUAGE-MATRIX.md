# Language matrix

> Built from `docs/audit/audit-matrix.json` by `tools/build-audit.mjs`. Edit the JSON, not this page.
> Audited 2026-12-26 at `release/testflight-v9` `f238d2f`.

**Current scope: English and Spanish.** On December 26, 2026 the owner narrowed active work and acceptance to these two. The other eight required languages are deferred, not removed: their registry entries, saved fields and gate stay in place.

A language is offered to families only when it is in scope and every one of its eighteen cells is COMPLETE. `tests/languages.test.ts` enforces both.

Key: C = COMPLETE, P = PARTIAL, N = NONFUNCTIONAL, M = MISSING, I = NEEDS IMPROVEMENT, B = BLOCKED.

| Capability | en | es | fr | ht | pt | zh | ar | vi | hi | tl |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Interface | C | P | M | M | M | M | M | M | M | M |
| Onboarding | P | M | M | M | M | M | M | M | M | M |
| Diagnostics | P | M | M | M | M | M | M | M | M | M |
| Oral reading | P | M | M | M | M | M | M | M | M | M |
| Speech recognition | P | M | M | M | M | M | M | M | M | M |
| Highlighting | C | M | M | M | M | M | M | M | M | M |
| Pronunciation | P | M | M | M | M | M | M | M | M | M |
| Decoding | P | M | M | M | M | M | M | M | M | M |
| Fluency | P | M | M | M | M | M | M | M | M | M |
| Vocabulary | P | M | M | M | M | M | M | M | M | M |
| Comprehension | P | M | M | M | M | M | M | M | M | M |
| Narration | C | M | M | M | M | M | M | M | M | M |
| AI tutoring | M | M | M | M | M | M | M | M | M | M |
| Story generation | M | M | M | M | M | M | M | M | M | M |
| Adaptive instruction | P | M | M | M | M | M | M | M | M | M |
| Accessibility | P | M | M | M | M | M | M | M | M | M |
| Reporting | P | M | M | M | M | M | M | M | M | M |
| Privacy | P | M | M | M | M | M | M | M | M | M |

| Language | Scope | Complete | Partial | Missing | Passes the gate | Note |
| --- | --- | --- | --- | --- | --- | --- |
| English | Current | 3 | 13 | 2 | No | The only language with instruction. It does not yet pass the gate. |
| Spanish | Current | 0 | 1 | 17 | No | Spanish directions exist. Stories, questions and scoring are English. |
| French | Deferred | 0 | 0 | 18 | No | Needs a regional choice and review. |
| Haitian Creole | Deferred | 0 | 0 | 18 | No | Needs spelling, pronunciation and regional review. Device speech support is unconfirmed. |
| Portuguese | Deferred | 0 | 0 | 18 | No | Needs a regional choice and review. |
| Mandarin Chinese (Simplified and Traditional) | Deferred | 0 | 0 | 18 | No | Needs Simplified and Traditional scripts, word segmentation and tone-aware support. |
| Arabic | Deferred | 0 | 0 | 18 | No | Needs right-to-left layout and mixed-direction text. |
| Vietnamese | Deferred | 0 | 0 | 18 | No | Needs accurate tone marks in text, search and matching. |
| Hindi | Deferred | 0 | 0 | 18 | No | Needs legible Devanagari rendering and line wrapping. |
| Tagalog (Filipino) | Deferred | 0 | 0 | 18 | No | Needs spelling and regional review, with Filipino locale support. |

## English in detail

| Capability | Status | What exists | Gap |
| --- | --- | --- | --- |
| Interface | COMPLETE | 332 tests; Chromium end-to-end check; all screens written in English | Text is not yet in a catalog |
| Onboarding | PARTIAL | Welcome, profiles and Parents, start here (src/WelcomeScreen.tsx, src/ReaderCards.tsx) | No guided setup for language, interests or goals |
| Diagnostics | PARTIAL | Grown-up check-in of up to six comprehension answers (src/growth.ts) | No phonics, decoding, vocabulary or oral reading diagnostic |
| Oral reading | PARTIAL | Read With Me on iOS and Android (tests/read-with-me.test.ts) | Not in the browser; device accuracy with children unmeasured |
| Speech recognition | PARTIAL | On-device en-US recognition (src/useReadingVoice.ts) | No measured accuracy, noise or latency results |
| Highlighting | COMPLETE | Word timings for all 61 stories (tests/narration.test.ts, tests/web-playback.test.ts) | None found |
| Pronunciation | PARTIAL | Tap a word to hear it; sound-based matching accepts dialects (tests/word-sounds.test.ts) | No pronunciation teaching or feedback |
| Decoding | PARTIAL | Letter sounds, word lessons, word families (tests/word-path.test.ts) | Small item bank; no specialist review |
| Fluency | PARTIAL | Model reading then the reader's turn on every page (docs/READING-FLOW.md) | No repeated or timed mode and no fluency measure |
| Vocabulary | PARTIAL | 244 entries, word help, word bank, quiz (tests/word-bank.test.ts) | No spaced review, synonyms or translation |
| Comprehension | PARTIAL | 183 questions with evidence and clues (tests/tries.test.ts) | Multiple choice only |
| Narration | COMPLETE | Recorded narration for all 61 stories (tests/recorded-audio.test.ts; Chromium check heard every page) | None found |
| AI tutoring | MISSING | No AI service in the code | Not built |
| Story generation | MISSING | Adult-written passages only (src/CustomStoryEditor.tsx) | Not built |
| Adaptive instruction | PARTIAL | Deterministic plan, returning missed items, spaced word checks (tests/learning-plan.test.ts) | Band changes only by an adult; no assessment input |
| Accessibility | PARTIAL | Labels, roles, scaling, themes, reduced motion (src/ui.tsx) | No WCAG 2.2 AA record or device screen-reader pass |
| Reporting | PARTIAL | Reading report, month by month, CSV (tests/reading-report.test.ts) | No baseline, trends or scheduled reports |
| Privacy | PARTIAL | On-device data and speech; privacy policy published | No recorded legal review or consent flow |

## Spanish in detail

| Capability | Status | What exists | Gap |
| --- | --- | --- | --- |
| Interface | PARTIAL | Spoken and written Spanish directions in word lessons, games and little books (src/Workshop.tsx, src/WordPath.tsx, src/LearningGames.tsx) | Navigation, stories, questions, feedback and settings are English only |
| Onboarding | MISSING | None | Not built. Spanish directions exist. Stories, questions and scoring are English. |
| Diagnostics | MISSING | None | Not built. Spanish directions exist. Stories, questions and scoring are English. |
| Oral reading | MISSING | None | Not built. Spanish directions exist. Stories, questions and scoring are English. |
| Speech recognition | MISSING | None | Not built. Spanish directions exist. Stories, questions and scoring are English. |
| Highlighting | MISSING | None | Not built. Spanish directions exist. Stories, questions and scoring are English. |
| Pronunciation | MISSING | None | Not built. Spanish directions exist. Stories, questions and scoring are English. |
| Decoding | MISSING | None | Not built. Spanish directions exist. Stories, questions and scoring are English. |
| Fluency | MISSING | None | Not built. Spanish directions exist. Stories, questions and scoring are English. |
| Vocabulary | MISSING | None | Not built. Spanish directions exist. Stories, questions and scoring are English. |
| Comprehension | MISSING | None | Not built. Spanish directions exist. Stories, questions and scoring are English. |
| Narration | MISSING | None | Not built. Spanish directions exist. Stories, questions and scoring are English. |
| AI tutoring | MISSING | None | Not built. Spanish directions exist. Stories, questions and scoring are English. |
| Story generation | MISSING | None | Not built. Spanish directions exist. Stories, questions and scoring are English. |
| Adaptive instruction | MISSING | None | Not built. Spanish directions exist. Stories, questions and scoring are English. |
| Accessibility | MISSING | None | Not built. Spanish directions exist. Stories, questions and scoring are English. |
| Reporting | MISSING | None | Not built. Spanish directions exist. Stories, questions and scoring are English. |
| Privacy | MISSING | None | Not built. Spanish directions exist. Stories, questions and scoring are English. |

## The eight deferred languages

Deferred by the owner on December 26, 2026. Every cell is MISSING. Each of the 144 rows is in `audit-matrix.json` with the same twelve fields. They share one finding: the repository holds no content, audio or speech setting for the language.
