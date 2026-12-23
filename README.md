# Sprout Reading

**An original reading-practice app for elementary readers, built for iPhone and Android.** Sprout Reading is a working title. One Expo SDK 58 / React Native project also exports a browser preview.

## Delivery status

The **v0.3 app includes 61 illustrated stories with recorded narration**. Start Reading opens the Library. Today, Practice and Progress are available in the main navigation. See [the combined preview checks](docs/VERIFICATION-NARRATION.md). Saved words sit inside Practice. A December 21, 2026 interface refresh gives every screen a warmer storybook look with rounded type, raised buttons, color-coded cards, and the mascot on key screens. See [the design notes](docs/DESIGN.md) and [the refresh verification record](docs/VERIFICATION-UI-REFRESH.md) for scope and limits. [The v0.3 record](docs/VERIFICATION.md) and the earlier v0.2 browser checks describe previous revisions.

The iOS project is linked to Expo and App Store Connect. The first signed iOS archive was built for internal testing. The browser preview shares the same application code. For contributions, start with [the editing guide](docs/EDITING.md).

| Inventory | Status |
| --- | --- |
| Text catalog | 21 Starting, 20 Growing and 20 Stretching. 44 fiction stories and 17 nonfiction explanations |
| Story questions and vocabulary | 183 comprehension questions and 244 authored vocabulary entries |
| Additional practice | Forty-five original items across Word families, Sentence studio, and Word detective; three bands, five items per activity/band |
| Artwork | 61 story covers and welcome artwork featuring Milo, Luna and Bibi |

See the [complete story catalog](docs/STORY-CATALOG.md) for all 61 titles, settings, genres, word counts, and source notes. Starting, Growing, and Stretching are adult-selected practice bands, not assessed grade levels. Vocabulary headwords may repeat across stories.

## Included experience

- Page-by-page reading, bookmarks, word help, optional read-aloud tracking, and read-to-me playback. Tap a word during playback to hear the recording from there.
- [Word lessons](docs/WORD-LESSONS.md), [learning garden](docs/GARDEN.md), and [printable practice](public/Sprout-Reading-at-home.pdf).
- Three story questions with explanations and supporting text; first-answer results are preserved.
- Five-card ABC, counting (1–10), sight word and vocabulary games. Missed cards return for review and stars are saved per reader.
- Short word-family, sentence-building, and contextual-vocabulary activities.
- A deterministic learning plan that explains which completed practice informed each suggestion; adults choose the practice band.
- Local progress, seven-day summaries, goals, streaks, milestones, and a saved-word collection.
- Library search, read, unread and favorite shelves, and adult-authored passages of 40–500 words with three authored questions.
- Up to eight local nickname profiles, reader-specific comfort preferences, and a device PIN for the parent area.
- [Read With Me](docs/READ-WITH-ME.md), an optional mode where the words follow a child's voice, recognized on the device only, and hard words collect into a practice list.
- [Groups for today](docs/SMALL-GROUPS.md) for two or more readers on one device, with the reason beside each name, a three-step plan, and print or copy.
- Paper, cream, and night reading themes; font, size, spacing, sentence focus, pause controls, and word highlighting synced to the recordings.
- Browser CSV download or native sharing of a progress summary.

The app plays each library story from its bundled narration. Sentence focus, tap-to-seek and quiz clues reuse the same recording. [Audio playback](docs/RECORDED-AUDIO.md) also covers practice, games and word help. [How a story behaves](docs/READING-FLOW.md) covers what plays by itself, trying again and what counts as finished. Family-written stories remain available to read together without automated narration. Optional listening on iOS and Android uses the device speech service to highlight matching story words. Only answers to the story questions earn stars. Browser listening is disabled. See [listening and family practice](docs/VERIFICATION-LISTENING.md). There is no semantic spoken-answer grading, conversational LLM backend, authenticated parent account, cross-device sync, notification service, teacher roster, licensed full catalog, or offline web cache.

The [parity and improvements specification](docs/READABILITY-PARITY-AND-IMPROVEMENTS.md) documents Readability's existing strengths, reported frustrations, proposed improvements, and remaining production work. It does not claim that this prototype already has every competitor feature.

## Run the project

Use Node.js 22.13 or newer and npm. Install the committed dependency tree:

```sh
npm ci
npm run typecheck
npm test
```

Listening includes a custom native module, so use a **development build**. Expo Go cannot provide that module; the app has a graceful fallback.

```sh
# Android Studio / Android SDK required
npm run android

# macOS and Xcode required
npm run ios

# Start Metro after installing a development build
npm start
```

Add `--device` through `npx expo run:android --device` or `npx expo run:ios --device` for a connected device. Rebuild after native dependency or configuration changes. See [Expo's development-build guide](https://docs.expo.dev/develop/development-builds/introduction/).

For browser development and export:

```sh
npm run web
npm run build
```

The export goes to `dist/`. The hosted `/phone.html` frame is a presentation aid. **The web preview is not an installable iPhone or Android app.** The preview supports narration, word help and lessons without requesting microphone access.

EAS login, build profiles, signing prerequisites, architecture, and the eight-case device test matrix are in [the mobile handoff](docs/MOBILE-HANDOFF.md). SDK requirements are in [Expo's compatibility reference](https://docs.expo.dev/versions/latest/).

## Data and voice

Nicknames, preferences, favorites, authored passages, bookmarks, practice results, and saved words stay in local app/browser storage. The PIN stores a random salt and digest, not the entered PIN. It discourages accidental parent-area access; it does not create an authenticated parent account or encrypt the local reading data.

On mobile, Sprout reads each story page and then opens the microphone for the child. No PIN is asked. The device asks its own permission question once, and a grown-up can turn listening off for one reader in Family settings. Phones and tablets that can [recognize speech on the device](https://github.com/jamsch/expo-speech-recognition) never send it anywhere. On other devices the speech service may process it online, so a grown-up approves it first with the PIN. Sprout does not save recordings, speech text or word matches. The existing story record and progress CSV include whether listening was used. The browser ignores any older listening preference. Leave `WEB_LISTENING_ENABLED` off pending privacy review.

The iPhone and iPad app sells one monthly subscription through the App Store. Twelve stories and all word practice are free. Apple takes the payment, and Sprout passes it nothing about a reader. See [the family plan](docs/FAMILY-PLAN.md).

Clearing app/browser data removes local records. CSV is a summary, not a restorable backup. Author only passages you own or have permission to use. Production accounts, appropriate parent consent, durable synchronization if required, reviewed curriculum, and validated assessment remain separate release work.

Development stays in this Git-backed project. Start with `App.tsx`, `src/ReaderScreen.tsx`, `src/PracticeScreen.tsx`, `src/learning-plan.ts`, and `src/useAppData.ts`; the full file guide is in the handoff.

The library displays twelve covers per page to bound image loading. Search scans all 61 passages and ignores accent marks. All artwork is packaged with the native source; the browser preview still requires a connection.
