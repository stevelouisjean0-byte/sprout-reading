# Recorded audio in Sprout

## Listening on a phone

Turn up media volume. **Hear welcome** plays a short greeting on demand. The background film stays muted. **Start Reading** opens the library. Choose a story and press **Read to me** or **Hear sentence**. Tapping a word during narration moves playback to that word. While the reader is silent, tapping a word opens word help.

Listening practice is the optional microphone feature. Children can hear recordings without granting microphone permission. No text or voice is sent to a synthesis service. The app has no device text-to-speech fallback. An adult's own stories remain local for reading together. Words without a recording are identified as such.

## Where the audio comes from

- The 61 original MP3s and page/word timings in `assets/audio` supply story pages, focused sentences, look-back pages and supporting passages. The four original voices are preserved.
- Additional spoken cues for the welcome, word help, quizzes, learning games, word lessons, Spanish directions, and practice activities were rendered offline from built-in text using [Supertonic 2](https://huggingface.co/Supertone/supertonic-2) and [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M). The model weights and tools are outside the app. A few words use excerpts of the original narration. These cues are AI-generated and need listening review for names, accents and educational pronunciation.
- `src/practice-audio.ts` statically imports the bundled voice tracks. Each entry in `src/practice-timings.json` contains the exact spoken prompt, zero-based track index, start in milliseconds and end in milliseconds. Story timing files use seconds. Each track contains multiple clips with silence between them. A change to visible text used as a prompt needs a matching recording and index entry. Append new tracks to keep existing indices stable. Keep the text of each question and its choices in the same order as the screen.
- `src/audio-plan.ts` selects precise story ranges. `src/useReadingVoice.ts` owns the shared audio and microphone lifecycle. The web player activates Web Audio on the tap, downloads one same-origin clip bundle at a time and decodes in memory. Native playback activates the speaker route, waits for readiness, then seeks with zero tolerance. A stopped or interrupted request cannot resume on a new page. New native installations need a fresh build.

## Verification

Run `npm ci`, `npm run typecheck`, `npm test` and the Expo exports. Verify the MP3 content of the exports against the source. The tests check the library, individual sentences and words, all story questions, recording ranges, and built-in game prompts. For deployment QA also decode every track, check nonzero speech in each interval, and play a few clips from the beginning, middle and end.

On an iPhone, try media volume with the ring switch silent, Bluetooth disconnected, with and without microphone permission. Test rapid page switches, interruptions, blocked downloads, the three speeds and a second reader. Check **Water for the Little Plant**, a longer story, the alphabet, counting, an English and a Spanish prompt, and a custom passage. A browser export and an offline Web Audio render cannot establish physical speaker routing.

The current set includes 303 story pages and 3,857 additional cues in 163 tracks. The spoken prompts add about 64 MiB. For a short speaker check, [play a sample](../public/sprout-listen.mp3) rendered from the greeting, the pilot story and the first alphabet exercise.
