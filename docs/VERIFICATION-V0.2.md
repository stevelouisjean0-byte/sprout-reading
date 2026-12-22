# Sprout Reading v0.2 — verification record

Date: December 13, 2026. This record describes the browser prototype and cross-platform source, not an App Store / Google Play release.

## Inventory and automated checks

- TypeScript: `npm run typecheck` passed.
- Automated tests: **39 passed, zero failed** using `npm test`.
- Catalog: **60 unique original stories**, exactly **20 Starting / 20 Growing / 20 Stretching**.
- Genres: **43 fiction / 17 nonfiction**, with factual-source notes in the three CONTENT-SOURCES documents.
- **180 comprehension questions**: valid answer indices, distinct choices, explanatory feedback, and exact supporting passage excerpts.
- **240 curated vocabulary entries**: each headword appears in its passage and includes a definition and contextual hint. Headwords can recur between stories.
- **9,538 passage words** across the catalog; counts and estimated reading minutes checked against source text. Bands are editorial practice groupings, not standardized grade scores.
- **60 distinct cover JPEGs and one transparent mascot PNG** bundled in the app. Every story ID maps to its own cover. Full-resolution generated originals were retained separately; app copies use JPEG encoding without resizing the covers.
- **45 original skill questions**, five in each of three activities per practice band. Authoring checks covered worked examples, correct choices, repeated-token sentence construction, and first-attempt scoring.
- Data-schema regression tests cover schema-1 saves, theme-only preferences, zero/false values, safe CR/LF/tab prose, rejected control characters, strict labels, and retention of PIN/practice/custom-story records.
- Learning-plan tests cover empty histories, evidence thresholds, current-band results, repeated stories, duplicates/future dates, and weekly boundaries.
- Reading-alignment tests cover omissions, extra words, repetitions, accents, empty input, bounded input, and date/streak behavior. Alignment is a place-keeping aid, not pronunciation accuracy.

## Browser checks actually performed

The managed browser preview was checked at the supplied 390-pixel phone and 768-pixel tablet frame sizes.

- New artwork, home hero, mascot, navigation, and two-column tablet story cards rendered correctly.
- All sixty covers were reviewed in three complete galleries. Corrections aligned the boat’s movable stone and a character’s boot color with their passages, removed people standing beside emperor-penguin chicks, and aligned the soup story’s city with its illustration.
- The library showed sixty stories; search for Haiti and the Caribbean filter found the relevant collection. Saving a favorite and filtering to favorites retained the selected book.
- A Word Families practice session with one intentionally wrong answer and four correct answers produced **4/5**. The activity completion remained after a reload.
- The parent entry point opened the PIN-setup gate; it did not expose settings directly. PIN hashing/verification and retry behavior were checked separately at component level. A production account/recovery system is not implemented.
- Changing only the night theme, closing, reloading, and reopening the bookmarked story preserved the theme and inherited legible text size.
- Sentence focus changed the visible passage to one sentence and advanced explicitly. Taking a break displayed a paused state; resuming did not start the microphone.
- A newly added catalog story, *The Neighborhood Radio*, opened and progressed through all five pages. One intentionally wrong and two correct first answers produced **2/3**. Explanations showed supporting text. The completed lesson and its result remained in Growth after reload.
- Existing local profiles and prior progress survived the expansion from the earlier six-story version.

Local browser QA used synthetic reader nicknames and results. Those local test records are not bundled in the deployed app.

A final browser reload was blocked by the browser tool’s URL-security policy. The later twelve-cover pagination change passed TypeScript/build checks but could not be clicked through in that final browser session. Earlier phone/tablet, all-cover, search/favorite, comfort, practice, lesson-completion, and persistence checks above were completed before the tool block. No alternate browser or policy bypass was attempted.

## Build checks

- Web production export succeeded with 61 bundled artwork assets.
- iOS and Android JavaScript/Hermes exports succeeded with the same artwork inventory.
- These exports are **not signed APK/AAB/IPA files**. No physical iPhone or Android installation, microphone accuracy evaluation, or native airplane-mode test was performed.

## Concrete fixes from review

Partial comfort preferences now omit undefined fields on restoration; required text size and speed also use explicit fallback values in the app. Custom passages accept ordinary pasted whitespace without invalidating all later saves. A newer invalid save cannot have its error cleared by an older write. Successful custom-story import clears the old reader view before returning to the library. CSV output preserves record types and escapes formula-like values.

## Remaining production work

Connect Expo/EAS and Apple signing, create native development builds, and run the device matrix in MOBILE-HANDOFF.md. A secure service is still needed for validated pronunciation/fluency assessment, semantic spoken comprehension, authenticated parent/school roles, cross-device sync, reliable notifications, and automated report delivery. This prototype does not establish full Readability feature parity or comparative learning effectiveness.
