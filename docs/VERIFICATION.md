# Sprout Reading v0.3 — verification record

Date: December 13, 2026. Scope: editorial interface redesign of the browser prototype and cross-platform source.

## Current revision

- TypeScript checking passed with the new app shell, Premium components, reader, practice area, sheets, and adult forms.
- The existing automated suite passed: **39 tests, zero failures**. It checks story inventory, question/evidence integrity, vocabulary, storage restoration, reading alignment, recommendations, and weekly calculations. These tests do not establish visual layout quality.
- Web production export succeeded, including 61 packaged artwork assets.
- iOS and Android JavaScript/Hermes exports succeeded during the v0.3 redesign. These are not signed installation packages or physical-device tests.
- Source diff whitespace checks passed.
- The device-preview wrapper's JavaScript syntax was checked. It continues to embed the actual application, with 390/430/768 viewport controls.

## Bounded component and source review

The Practice component was exercised in a headless behavioral check covering saved-word navigation, active-state notifications, first-answer locking, duplicate-next protection, an exact 4/5 completion, return to the picker, and sentence submission. This is not a browser click-through.

Reader, word-help, and comfort-sheet modules passed scoped TypeScript checking before the final integrated check. Their passage typography remains driven by reader settings. The new shared serif headings do not change the selected reading font, text size, line spacing, letter spacing, theme, or sentence-focus preference.

Adult-form review preserved the existing CSV helpers, PIN hashing and retry behavior, profile/settings actions, and custom-passage validation/save logic.

Source review identified and corrected:

- A suggested activity request persisting after return to the picker and reader switching. The request is consumed when the activity picker returns and cleared on reader changes.
- A completed-story return label naming the old Garden destination. It now uses a neutral reading label, and the route returns to the originating tab.
- A narrow header that could push a long reader name beyond the available width. The profile/name now shrink within the row.
- A desktop sidebar that could hide its lower action in a short window. Sidebar content now scrolls.
- A long saved-word heading that could displace its sound action. The heading now wraps in a flexible region.
- An absolutely positioned feature title that could collide with its badge or clip under large text/custom titles. Feature text now contributes to intrinsic height; art and the dark overlay follow measured layout, and the shade begins behind the text.
- Compact practice labels below the intended size. Secondary labels now use at least 13 points.

## Browser and device verification limit

**No new browser visual review or browser interaction pass was completed for v0.3.** The earlier browser tool URL-security rejection remained an access constraint. It was not bypassed through another browser, headless browser, raw network access, or an alternate page. Source review, component checks, and exports do not certify pixel-level rendering, screen-reader behavior, or device performance.

The actual browser/artwork/persistence checks from v0.2 are retained in [VERIFICATION-V0.2.md](VERIFICATION-V0.2.md). They are historical evidence for that version and its source content; they do not validate the redesigned v0.3 screens.

Physical iPhone and Android checks, large-text interaction review, microphone behavior, native signing, and the full device matrix in MOBILE-HANDOFF.md remain release work.

## Content and product scope

This design revision retains 60 original multicultural stories (20 per practice band), 60 cover illustrations, 180 comprehension questions, 240 vocabulary entries, and 45 skill-practice items. Starting, Growing, and Stretching remain adult-selected practice groups, not standardized reading levels.

The voice layer still provides transcript-based place keeping and narration. Validated pronunciation/fluency assessment, semantic spoken-answer grading, authenticated accounts, cross-device synchronization, school services, and store publication remain outside the delivered prototype. This redesign makes no claim of full Readability parity or comparative learning effectiveness.
