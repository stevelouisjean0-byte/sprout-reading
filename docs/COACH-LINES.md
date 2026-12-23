# Coach lines that need a recording

Milo, Luna and Bibi show these directions, but they cannot say them yet. No recording has these exact words, and Sprout never uses a device voice. The speaker appears in the bubble as soon as a line is recorded, with no change to the screens.

| Line to record | Coach | Where |
| --- | --- | --- |
| Listen for a sound, complete a word and read its little story together. | Milo | Little books, before a round |
| Which vowel completes the word? | Milo | Little books, each card |
| Read or listen to the word. Choose the group with the same ending sounds and letters. You can hear each group before you choose. | Milo | Word families, before the questions |
| Which word family does this word belong to? | Milo | Word families, each question |
| Tap words to build a sentence that matches the clue. There is one extra word. Tap a word in your sentence to put it back. | Luna | Sentence studio, before the questions |
| Read or listen to the whole sentence. Find the clues, then choose the meaning that fits. | Bibi | Word detective, before the questions |
| These words are from your stories. Hear one, read its line out loud, then tell Sprout when you can read it. | Luna | Words to visit again |
| Find a grown-up or a reading partner. | Bibi | Paper activity |
| Tap the microphone. Then read the word. | Luna | Say sight words |
| Read the word out loud. | Luna | Say sight words, with the microphone off |
| I didn’t catch that one. What would you like to do? | Luna | Say sight words |

The word or example on each of these screens already has its own speaker.

## Lines the games show without a voice

These come after an answer. Sprout says the clue, the question or the word instead, because those have recordings. Recording these would let the coaches say them too.

- Try again. Here is a clue.
- Let’s find it together.
- You found it!
- You earned a star!
- A story well read.
- Round complete!

## Adding a recording

1. Record the line exactly as written. The current cues were rendered offline with Supertonic 2 and Kokoro. See [recorded audio](RECORDED-AUDIO.md).
2. Append the track to `src/practice-audio.ts` and the line to `src/practice-timings.json`.
3. Delete its row from the table above. A test checks that this table holds exactly the lines without a recording.
