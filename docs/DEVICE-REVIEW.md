# Sprout Reading • December 22 device review

This checklist applies to the combined preview on the integration branch. An existing TestFlight installation does not receive web deployments. Use a fresh signed build for the iPhone pass.

| Item | Implementation | How to check on iPhone |
| --- | --- | --- |
| 1. Voices | All 61 built-in stories use the four recorded narrators. See [recorded audio](RECORDED-AUDIO.md). | Try full-page and sentence playback, seek to a word and open word help with microphone access off. |
| 2. Welcome | The welcome screen features Milo, Luna and Bibi. Start Reading opens Library. Today has the reading lands. | Check small-screen layout and Reduce Motion on launch. |
| 3. Pilot | Water for the Little Plant includes Florida Grade 1, three benchmark codes and the Warm & Friendly recording. | Search for “Little Plant” in Library and check the story details and timing. |
| 4. Parent access | On a device that can only recognize speech online, Ask a grown-up explains listening and offers Keep reading before a grown-up opens PIN controls. Other devices ask nothing. PIN setup uses a scrollable panel and shorter instructions. | Test with and without an existing PIN. Try large text and the numeric keyboard. Check cancellation returns to the same sentence. |
| 5. Time | The clock counts time on the active reading surface. It stops for sheets, PIN setup, recording playback, transitions, microphone requests and interruptions. | Open a story, wait, open a word or parent prompt and wait. Dismiss, save and reopen. Check the time and position. |
| 6. Practice | A compact list puts all four games ahead of the longer lesson card on narrow screens. | Confirm Sight words clears the tab bar on a small phone. Try enlarged text. |
| 7. Vocabulary | Reviewed groups separate confusing alternatives across all 244 entries. The same rules apply in either question direction. | Try the first Starting round and its harder version. Path and bend must never be competing answers. |
| 8. ABCs | Each letter has its own scalable illustration. [View all 26 pictures](picture-alphabet.png). | Check picture, word, letter, sound tip and VoiceOver. |
| 9. Highlight | Exactly one word receives the spoken highlight. Separators are outside the colored spans. | Play A Home for Pip. The highlight changes from Adjoa’s to yard at 2.98 seconds in the first track. |
| 10. Library artwork | The existing story casts and covers are preserved pending a separate editorial decision. | Review the story text alongside its cover before changing recurring characters. |

## Verification boundaries

- 101 automated tests passed. TypeScript and web, iOS and Android exports passed. All three exports contained the 224 original and supplemental tracks.
- A component simulation saved five reading seconds after five active seconds and 59 seconds in other states. A delayed tick after opening the listening prompt also left the time unchanged.
- A Yoga layout check with the bundled typefaces placed Sight words above the bottom navigation at 320 × 568, 375 × 667, 390 × 844 and 430 × 932, and at 390 × 844 with 130% text. These are estimates using native layout rules.
- The managed preview relay could not connect to Chrome. Live browser playback, physical iPhone speaker output, keyboard behavior and VoiceOver still require device checks.
