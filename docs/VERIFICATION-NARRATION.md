# Combined reading preview

This record covers the first integration. See [recorded audio](RECORDED-AUDIO.md) for the newer playback implementation.

The integration branch brings together the pilot, four-voice library and welcome redesign from #3, #4 and #5, in that order. It retains the learning garden, guided word practice, printable activities and reading guide from the previous private preview (#2). The source branches remain independent.

## Checks before a native build

Use Node 24. Run `npm ci`, `npm run typecheck`, `npm test`, `npm run build`, and `npx expo export --platform ios --platform android --output-dir <empty directory outside the checkout>`. The new Expo audio and video dependencies require a fresh native build.

- The test suite covers 61 story timing files, narration credits, positive ordered word intervals, exact highlighting indices, page stops and the pilot standards. An independent media pass decoded each MP3, checked the timing ranges against the file duration and compared all 9,651 tokens with the story text. The 60 existing stories kept their original content.
- Local speech alignment guided corrections for nine stories with overlapping or zero-length word intervals. A separate boundary fix keeps the end of “gently” on its own page in “The Last Seat on the Ferry.” These checks cannot establish perceived sync on every device.
- Component simulations with mock media checked the welcome and grown-up gate, Library entry, reading lands, parent-selected default group, navigation, help, games, practice, progress, bookmarks and profiles. The reader ran at 390 and 1,024 pixels with the pilot, “Light on the Path,” “The Garden Sign” and “The Silent Rehearsal.” Simulations covered seeking, highlighting, stop, playback failure, interruption and switching pages during a pending seek.

## Still to check on a phone

1. Cold-launch with movement enabled. Check the silent looping film and that Start Reading goes directly to the Library. Open Today and try each reading land. Enable Reduce Motion, relaunch and check that the still artwork replaces the film. Test large text and VoiceOver on the welcome and reading controls.
2. Open “Water for the Little Plant.” Confirm Florida Grade 1, ELA.1.R.1.1, ELA.1.R.2.2, ELA.1.V.1.3 and Warm & Friendly. Play the page, tap a middle word while listening and confirm the highlight follows the recording. Check the final word on each page. Repeat with one book in each band and with the named passages above.
3. Switch between microphone listening and playback, deny microphone access, pause, open grown-up settings, background and resume. Listen for leaked or restarted audio. Check recorded playback in sentence focus, word help and quizzes. Confirm custom passages remain available to read together without a synthesized fallback.
4. With an existing reader, reopen a bookmark, finish a story and a practice round, then check the saved results, garden, lesson progress and adult report. Confirm reader switching keeps progress separate.

No physical device test or visual browser sign-off was available during integration. The managed browser relay timed out before serving the preview. Platform exports check bundling only.
