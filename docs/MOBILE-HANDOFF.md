> Historical handoff. Check [the editing guide](EDITING.md) for current project and signing status.

# Sprout Reading — mobile handoff

Updated December 13, 2026. Working milestone: v0.3 editorial redesign of the illustrated sixty-story app. See DESIGN.md for the new navigation and visual system; VERIFICATION.md distinguishes current source/build checks from earlier browser checks.

## Delivery and scope

The requested product is an **iPhone and Android app for elementary readers**. The shared web build is a preview of the screens. Native source is configured; no installable native artifact, signing, store submission, or physical-device validation has been completed in this handoff.

The sixty-story inventory and all sixty cover mappings have been validated. The browser app is integrated and the final source passes the checks recorded below. [VERIFICATION.md](VERIFICATION.md) owns the final revision's actual check results; the device acceptance matrix below does not assert native test passes.

| Area | Integration scope and remaining limit |
| --- | --- |
| Original catalog | Sixty texts ready, twenty per band: 43 fiction and 17 nonfiction; 180 story questions and 240 vocabulary entries. Duplicate headwords are possible. See [the complete catalog](STORY-CATALOG.md). |
| Artwork | Sixty distinct original animated-storybook covers and one mascot; phone/tablet crops and the complete cover galleries were reviewed. Full-size cover JPEGs keep the source portable; the library renders twelve per page. |
| Additional practice | Forty-five authored items: Word families, Sentence studio, Word detective; five per activity in each of three bands. This is a small practice set, not a complete phonics curriculum. |
| Adult controls | Eight local nickname profiles; device PIN; adult-authored 40–500-word passages with three questions and supporting text. |
| Reading and discovery | Search, unread/favorite shelves, per-reader comfort settings, pause, optional recognition, device narration, and boundary highlighting where supported. |
| Plans and reports | Explainable deterministic suggestions and seven-day summaries; no diagnostic placement, automatic grade promotion, calibrated pronunciation, or WCPM. |
| Services | No application backend, account authentication, sync, push/email notifications, teacher rostering, semantic spoken Q&A, or licensed catalog service. |
| Native account state | Owner confirms Expo and Apple Developer accounts exist. CLI authentication, EAS project linking, Apple signing, and device registration have not been completed here. |

The [parity and improvement specification](READABILITY-PARITY-AND-IMPROVEMENTS.md) separates confirmed competitor features, limited prototype equivalents, and future production work.

## Behavior and measurement

**Practice bands and plan.** Starting, Growing, and Stretching are chosen by an adult. The current plan uses completed first-answer comprehension results and recent activity results. It can recommend rereading or extra practice, with the source counts displayed. Its proposed next-band exploration requires three recent lessons, at least two stories, and at least 80% of their questions correct. This is a product heuristic, not a validated threshold; it never changes the band automatically.

**Story results.** Each story has three authored multiple-choice questions. Save the first answer, then show an explanation and supporting passage. Extra practice is stored separately from story comprehension. An empty history must display an honest starting suggestion, not an invented ability score. Weekly summaries cover the last seven local calendar days and compare them with the preceding seven; saved-word count is cumulative.

**Time.** Reading time measures foreground activity on story pages, not verified speaking time. It must exclude questions, explicit pause, app backgrounding, overlays, and narration. Checkpoints occur every five seconds and at transitions; sudden termination can lose a short interval. Completed-lesson totals include resumed visits and are grouped by completion date. Do not derive reading speed from this timer.

**Voice.** `useReadingVoice` owns microphone/speaker coordination. Recognition supplies temporary text for word tracking, with provisional results replaced and final utterances accumulated. Silence, recognizer uncertainty, or a mismatch must never become proof that a child pronounced a word incorrectly. Pages and questions remain available without recognition.

Starting playback stops capture and waits for closure; starting capture stops playback. Navigation, context changes, hidden browser pages, backgrounding, and unmount cancel audio work. No automatic microphone resume is intended. Narration highlighting must use real boundary events when available and fall back to unhighlighted playback when they are absent.

**Comfort.** Per-reader settings cover paper/cream/night, book/simple font, size, letter/line spacing, and sentence focus. Pausing gives the reader time without a speaking deadline. These controls need layout, contrast, screen-reader, and timer checks on the final native build.

## Local storage and parent access

`useAppData` validates and serializes local AsyncStorage records. Its data includes nicknames, settings, bookmarks, completed-lesson answers and totals, practice results, favorites, custom passages, and curated saved words. It preserves unreadable saved data for recovery instead of silently overwriting it. Migration must preserve existing six-story users as new content is added.

The parent gate stores a random salt and SHA-256 digest of a 4–6-digit PIN. It adds UI protection against accidental changes, with retry friction; it is not identity verification, strong protection against someone with device/storage access, or data encryption. There is no server account or secure account-recovery flow. Do not market eight local profiles as classroom accounts.

Audio and recognition transcripts are not persisted by the app. The operating system/browser speech provider may process audio online. Local storage does not imply local-only speech. See the [recognition package](https://github.com/jamsch/expo-speech-recognition) and [MDN recognition documentation](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition).

Authored passages are stored on this installation, with adult-authored questions and evidence; no OCR or automatic question generation is implemented. CSV export/native sharing is a progress summary, not a complete backup. Clearing app/browser data removes the records. There is no cross-device sync or guaranteed offline web installation.

## Install and build

Use Node.js 22.13+ and npm. The project pins Expo SDK 58, React Native 0.88, React 19.3, speech recognition 58.2.0, and Expo Speech 58.0.4 through its dependency files. Run from the project root:

```sh
npm ci
npm run typecheck
npm test
npm run build
```

The final command exports the web preview to `dist/`. Consult [Expo's SDK requirements](https://docs.expo.dev/versions/latest/). Native recognition requires a development build; `expo-dev-client` is already a dependency. Expo Go's missing native module must produce a usable fallback, not a crash.

### Local native build

Android needs Android Studio and its SDK. iOS compilation needs macOS and Xcode:

```sh
npx expo run:android --device
npx expo run:ios --device
npm start
```

Choose the appropriate platform command. Without `--device`, use the emulator/simulator workflow. Native folders are generated from app configuration and ignored in Git; preserve native changes through configuration/plugins. Rebuild after native dependency/config changes. [Official development-build guide](https://docs.expo.dev/develop/development-builds/introduction/).

### EAS account connection and cloud builds

Account connection is pending. The current identifiers are `com.stevenlouisjean.sproutreading` on both platforms; confirm ownership before linking/building.

Current EAS CLI supports browser device authorization. From the owner's trusted terminal:

```sh
npx eas-cli@latest login --device
npx eas-cli@latest whoami
npx eas-cli@latest build:configure
```

For a remote/headless terminal, the documented resumable form is:

```sh
npx eas-cli@latest login --device --non-interactive
npx eas-cli@latest login --device --non-interactive --resume REQUEST_ID --match NUMBER_FROM_USER
```

Use the request ID from the initiated flow and the matching number displayed in its browser flow; the capitalized values above are placeholders. Only one resume command should run at a time. Complete provider authentication directly in that flow; do not paste account secrets into chat or commit credentials. See the [EAS CLI reference](https://docs.expo.dev/eas/cli/) and [first-build guide](https://docs.expo.dev/build/setup/). Keep the existing `eas.json` profiles when associating the project.

| Profile | Existing configuration | Purpose |
| --- | --- | --- |
| `development` | Development client, internal distribution | Native app connected to Metro |
| `preview` | Internal distribution; Android APK | Standalone internal device test |
| `simulator` | Development client; iOS simulator | macOS iOS Simulator |
| `production` | Automatic version increment | Later release artifact preparation |

```sh
# Native development clients
npx eas-cli@latest build --platform android --profile development
npx eas-cli@latest build --platform ios --profile development

# Standalone internal test builds
npx eas-cli@latest build --platform android --profile preview
npx eas-cli@latest build --platform ios --profile preview

# iOS Simulator development build
npx eas-cli@latest build --platform ios --profile simulator
```

Physical iOS builds require Apple signing/provisioning; ad hoc internal distribution requires registered devices. Follow [Expo's internal-distribution guidance](https://docs.expo.dev/tutorial/eas/internal-distribution-builds/). A simulator artifact does not install on a physical iPhone. On a Mac, use `npx eas-cli@latest build:run --platform ios` for a simulator build, then `npm start` for its development client. [Simulator guide](https://docs.expo.dev/build-reference/simulators/).

No login, device registration, credential creation, build, or submission is performed by these documentation changes. A later production build does not itself submit the app to a store.

## Architecture

| Files | Responsibility |
| --- | --- |
| `App.tsx`, `index.ts` | Navigation, discovery, favorites, reader context, plan and summary integration |
| `src/stories.json`, `src/stories-*.json`, `src/catalog-expansion.json` | Original titles plus fifty-four additions; content, evidence, and setting metadata |
| `src/ReaderScreen.tsx` | Story pages, pause/comfort, timer, bookmarks, comprehension |
| `src/useReadingVoice.ts` | Optional native/browser recognition, TTS, permissions, audio lifecycle |
| `src/reading-engine.ts` | Word alignment, recommendation helpers, local dates/streaks |
| `src/PracticeScreen.tsx`, `src/phonics-content.ts` | Three practice modes and authored item bank |
| `src/learning-plan.ts` | Deterministic next-step suggestions and seven-day summaries |
| `src/useAppData.ts`, `src/types.ts` | Local schema validation, migration, persistence, types |
| `src/ParentPanel.tsx`, `src/ParentGate.tsx` | Profile/settings management, PIN, export/reset |
| `src/CustomStoryEditor.tsx`, `src/WordSheet.tsx` | Adult passages/questions and vocabulary help |
| `src/Artwork.tsx`, `src/ui.tsx`, `assets/illustrations/` | Generated storybook art, vector controls, shared presentation |
| `tests/`, `docs/VERIFICATION.md` | Automated checks and actual verification record |
| `app.json`, `eas.json`, `package.json` | Platform identifiers, permissions, build profiles, scripts |

## Eight-case acceptance matrix

Run on physical iPhone and Android devices, including the selected oldest supported configuration. Record device, OS, build/revision, service availability, and observations. These are acceptance requirements, not recorded passes.

| Case | Exercise | Required result |
| --- | --- | --- |
| 1. Catalog and artwork | Count sixty stories / twenty per band, 180 questions, 240 vocabulary entries; inspect every cover and finish a story | Unique IDs, valid answers/evidence, correct art mapping, no broken crops or missing assets; one first-answer completion saved |
| 2. Parent gate and readers | Set PIN; reject wrong PIN; reopen; create/switch eight readers; cancel deletion/reset | Gate works without storing raw PIN; reader records and comfort stay separate; destructive actions require explicit confirmation |
| 3. Activities and plan | Exercise all forty-five items, repeat practice, and seed empty/low/high histories | First-answer scores persist; explanation and recommendation counts reconcile; no automatic band change or assessed-grade claim |
| 4. Permission and failure paths | Grant/deny/restrict microphone; change permission; lose network; test missing module | Clear recovery, no repeated unwanted prompt/crash, and a complete microphone-free path |
| 5. Speech and navigation | Pause, self-correct, repeat words, change page, open overlays, background/lock app | Interim/final results do not duplicate; no forced word loop; late events cannot alter a new page; mic resumes only by tap |
| 6. Playback and focus | Switch mic to narration/word help and back; test engines with/without boundaries | No overlapping capture/playback; no tracking the app's own voice; honest boundary fallback; iPhone silent-mode behavior checked |
| 7. Comfort and time | All themes/fonts/spacing, large text, sentence focus, screen reader, rotation, explicit pause | Readable/reachable controls; no clipped story text; pause, overlays, narration, questions, and background excluded from timer |
| 8. Data and recovery | Save an adult passage; restart; simulate invalid/failed writes; export; clear data; airplane mode | Existing records survive failed writes; custom questions validate; summary reconciles; reset explicit; offline limitations accurately communicated |

Expo notes TTS may be silent on physical iPhones in silent mode: [Expo Speech](https://docs.expo.dev/versions/latest/sdk/speech/). Automated tests and mocked lifecycle checks cannot establish child speech accuracy, native compatibility, or learning outcomes.

## Production next steps

1. Connect the owner’s Expo account, link EAS, and produce signed native development builds; then run the physical-device acceptance matrix. The sixty-story illustrated browser milestone is integrated.
2. Connect the owner's development accounts, produce installable test builds, and resolve observed device failures.
3. Define parent accounts, consent and recovery; add an authenticated backend if sync, remote reports, notifications, or school roles are required.
4. Expand with properly owned/licensed, literacy-editor-reviewed content and a deliberate skill sequence. The sample practice bank does not establish curriculum efficacy.
5. Validate proposed pronunciation, fluency, placement, and semantic spoken-answer assessment against specialist judgments across the intended readers before making accuracy claims.

These are practical engineering and product requirements, not a certification of educational efficacy, privacy compliance, or store approval.
