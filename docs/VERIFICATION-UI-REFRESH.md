# Sprout Reading interface refresh — verification record

Date: December 21, 2026. Scope: visual refresh of every screen (color, type, shape, controls) with navigation, wording, data, and reading logic unchanged. See [DESIGN.md](DESIGN.md) for the design itself.

## Checks that passed

- TypeScript checking (`npm run typecheck`).
- The existing automated suite: **53 tests, zero failures** (`npm test`). These tests cover catalog, storage, reading, games, and planning logic. They do not check layout.
- Web production export (`npm run build`), including the five font files.
- iOS and Android JavaScript/Hermes exports (`npx expo export --platform ios --platform android`). These are bundle checks, not signed builds or device tests.
- `npm ci` against the committed lockfile after adding `expo-font` as a direct dependency.

## Browser click-through

The exported web build was driven in headless Chrome at 390 × 844 with real clicks, starting from an empty account:

open a story, open word help, open reading comfort, switch to the night page and back, page through to the questions, answer all three, reach the result screen, close the story, open Progress, open Practice, start Word families and answer a question, open Sentence studio, play an ABCs card, open Counting, open Saved words, set a grown-up PIN, and open the grown-up area.

Every step completed. The page reported no uncaught errors and no console errors.

## Layout review

Screens were captured and reviewed at 320, 390, 820, and 1280 pixels wide, with an empty account and with a filled account (five finished stories, a three-day streak, four saved words, a bookmark, and favorites). A 21-character reader name was also checked. No screen scrolled sideways at any width.

The same filled account was loaded into the previous build to compare the two versions side by side.

## Font loading

With the font files blocked, the app opened in under a second using system fonts and stayed usable. Headings keep a bold weight in that fallback.

## Contrast

Text color pairs were computed with the WCAG 2 formula and are listed in DESIGN.md. All text pairs are 4.5 or higher. The primary green was darkened from #1E7F56 to #1B7850 during this check so that green text on mint and sand passes.

## Not verified

- No physical iPhone or Android check, and no simulator run. Font rendering, shadows, raised button edges, and safe-area spacing around the floating tab bar should be confirmed on a device.
- No VoiceOver or TalkBack pass. Accessibility labels, roles, and states were kept as they were, and the mascot and decorative shapes are hidden from assistive technology.
- No pass at large system text sizes.
- Microphone and speech behavior were not exercised. That code was not changed.

## Build note

`expo-font` already shipped inside Expo and is now listed in `package.json`. Rebuild the development client after pulling this change. The App Store build needs a new EAS build before the refresh reaches testers.
