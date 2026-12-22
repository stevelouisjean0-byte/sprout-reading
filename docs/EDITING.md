# Sprout Reading editing guide

Use a branch for each change. Include the checks you ran and a phone-width screenshot for visual changes in the pull request. GitHub edits do not publish the private preview or submit an Apple build.

## Local setup

Use Node 24 and npm. Run `npm ci`, `npm run typecheck`, `npm test`, then `npm run web`. To verify release bundling, run `npm run build` and `npx expo export --platform ios --output-dir dist/ios`. Speech recognition needs a native development build on a supported device. The browser preview and Expo Go have different speech support.

## Where to edit

- `App.tsx`, `src/ui.tsx`, `src/Premium.tsx`, `src/Artwork.tsx` contain the main screens, shared controls and story art.
- `assets/fonts` holds the interface fonts. Import `Text` from `src/ui.tsx` instead of `react-native` so text uses the right font file. Colors, radii and buttons come from the same file. See `docs/DESIGN.md`.
- `src/PracticeScreen.tsx`, `src/LearningGames.tsx`, `src/games.ts` and `tests/games.test.ts` cover practice, adaptive rounds, stars and review scheduling.
- `src/WelcomeScreen.tsx` controls the welcome film and the still image for reduced motion.
- `src/story-audio.ts` maps library IDs to audio and timings in `assets/audio`. Keep the text, offsets and narrator in sync. See [recorded audio](RECORDED-AUDIO.md) for audio checks and adding spoken prompts.
- `src/ReaderScreen.tsx`, `src/reading-flow.ts` and `src/useReadingVoice.ts` handle reading, bookmarks, speech and audio.
- `src/data-schema.ts`, `src/useAppData.ts`, `src/ParentPanel.tsx` and `src/ParentGate.tsx` handle local profiles, saved progress and adult controls. Test upgrades with synthetic records and keep reader histories isolated.
- `app.json` and `eas.json` point to the existing Sprout project. Its owner manages signing through Expo. Do not commit credentials, private keys, profiles or reader records.

The private preview and the native app are separate deployments. No public App Store release has been requested. Check the grown-up gate, microphone denial, VoiceOver, large type, speech interruption and bookmark resume on a physical device.
