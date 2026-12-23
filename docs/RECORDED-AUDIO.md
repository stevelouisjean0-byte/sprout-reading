# Recorded audio in Sprout

## Listening on a phone

Turn up media volume. **Hear welcome** plays a short greeting on demand. The background film stays muted. On the web, expand **Sound check** under the greeting and use the browser controls to play a separate sample. This also works independently of the app’s narration code. **Start Reading** opens the library. Choose a story and press **Read to me** or **Hear sentence**. Tapping a word during narration moves playback to that word. While the reader is silent, tapping a word opens word help.

Listening practice is the optional microphone feature. Children can hear recordings without granting microphone permission. No text or voice is sent to a synthesis service. The app has no device text-to-speech fallback. An adult's own stories remain local for reading together. Words without a recording are identified as such.

## Where the audio comes from

- The 61 original MP3s and page/word timings in `assets/audio` supply story pages, focused sentences, look-back pages and supporting passages. The four original voices are preserved.
- Additional spoken cues for the welcome, word help, quizzes, learning games, word lessons, Spanish directions, and practice activities were rendered offline from built-in text using [Supertonic 2](https://huggingface.co/Supertone/supertonic-2) and [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M). The model weights and tools are outside the app. A few words use excerpts of the original narration. These cues are AI-generated and need listening review for names, accents and educational pronunciation.
- Track 164 holds one short sound for each letter tile in the word lessons, such as `sound:m` and `sound:sh`, and the coaches' short lines after an answer. Track 165 holds longer directions. Both use the Kokoro voice `af_heart`. A voice model cannot say a single consonant, so each letter sound was cut from a slowly spoken word (m from hum, t from top) and lengthened without changing its pitch. The stop sounds b, d and g keep about 75 ms of the vowel after them. Quiet sounds such as m and v are raised so a small phone speaker can carry them. **These 27 sounds need a listening check by a person who teaches phonics.** `src/letter-sounds.ts` maps each tile to its sound, so replacing one is a new recording under the same key.
- `src/practice-audio.ts` statically imports the bundled voice tracks. Each entry in `src/practice-timings.json` contains the exact spoken prompt, zero-based track index, start in milliseconds and end in milliseconds. Story timing files use seconds. Each track contains multiple clips with silence between them. A change to visible text used as a prompt needs a matching recording and index entry. Append new tracks to keep existing indices stable. Keep the text of each question and its choices in the same order as the screen.
- `src/audio-plan.ts` selects precise story ranges. `src/useReadingVoice.ts` owns the shared audio and microphone lifecycle. The web player primes a browser media element on the tap, before any asynchronous work. It decodes one same-origin track at a time and passes only the selected cue to the media element as a short in-memory WAV. This path can play even if the Web Audio engine stays suspended. A blocked or stalled media player switches to Web Audio with a bounded wait. If the track cannot be decoded, the browser gets a timed MP3 URL. The browser clears temporary media URLs on stop, page changes and completion. Returning from the back/forward cache re-enables playback without starting a recording automatically. Native playback activates the speaker route, waits for readiness, then seeks with zero tolerance. A stopped or interrupted request cannot resume on a new page. New native installations need a fresh build.

## Verification

Run `npm ci`, `npm run typecheck`, `npm test` and the Expo exports. Verify the MP3 content of the exports against the source. The tests check the library, individual sentences and words, all story questions, recording ranges, and built-in game prompts. For deployment QA also decode every track, check nonzero speech in each interval, and play a few clips from the beginning, middle and end.

On an iPhone, try media volume with the ring switch silent, Bluetooth disconnected, with and without microphone permission. Test rapid page switches, interruptions, blocked downloads, the three speeds and a second reader. Check **Water for the Little Plant**, a longer story, the alphabet, counting, an English and a Spanish prompt, and a custom passage. A browser export and an offline Web Audio render cannot establish physical speaker routing.

The current set includes 303 story pages and 3,911 additional cues in 165 tracks. The spoken prompts add about 65 MiB. For a short speaker check, [play a sample](../public/sprout-listen.mp3) rendered from the greeting, the pilot story and the first alphabet exercise.

## Web regression checks

The browser lifecycle tests in `tests/web-playback.test.ts` simulate blocked and suspended playback, a stalled media clock, delayed network responses, cancellation and multi-clip questions. The exported web modules were also run with a real offline MP3 decoder, a simulated suspended context and a simulated media element. All 303 pages and 3,857 prompts produced a non-silent WAV. This checks the input to the media player. It cannot confirm browser speaker output.

On a real phone, use **Sound check**, **Hear welcome**, then a story and an exercise. Repeat after switching apps and navigating back to Sprout. If the sample timeline advances silently, check Bluetooth and media volume. If only the sample plays, record any error from the story control. No speech recognition or microphone permission is needed.
