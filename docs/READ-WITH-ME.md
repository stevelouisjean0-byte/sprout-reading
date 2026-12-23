# Read With Me

A child reads a page aloud and the words follow the child's voice. Every page of every story has the microphone button. It is off until a grown-up turns it on for a reader, and every page works the same without it.

## What families see

| Moment | What happens |
| --- | --- |
| A child opens any page | A two-way switch: **Sprout reads** and **I read**. Choosing **I read** mutes Sprout |
| The child taps **I read** before a grown-up has said yes | "Want to read aloud?" A grown-up enters the PIN once for that reader. The device then asks about the microphone while the grown-up is still there. The story opens again, ready to read |
| A grown-up uses **Reading out loud** in Family settings | The same choice for one reader, with a line that says whether the microphone is ready or blocked in the device's settings |
| The child taps **Start reading** | Words not read yet are dimmed. The current word is lit. Words turn full strength as they are read |
| A word is not heard, is heard as another word, or comes after a five-second pause inside a sentence | It turns soft blue once the child has read on. No sound, icon or message calls it a mistake |
| The child taps any word | Sprout says it, then listening picks up at the same place |
| The page is finished | The microphone closes. Turning the page opens it again for the next one |
| Silence for 20 seconds, a break, settings, or leaving the app | The microphone closes and stays closed until the child asks for it |
| The microphone is denied, or the device cannot listen privately | "Listening stopped. You can keep reading." The page stays full strength |

Soft-blue words join **Words to visit again** in Practice, each in its story line with a recording. Grown-ups see the same words in Family settings with a plain reason: not heard, heard as another word, or a long pause. The dashboard and the report also say which stories were read out loud.

## Rules in the code

- **On the device only.** `requiresOnDeviceRecognition` is always set and the app checks `supportsOnDeviceRecognition()` before opening the microphone. If the device cannot do it, Read With Me stays off and never falls back to an online service. That device keeps the earlier **Listen to me** button, and its approval screen says speech may be processed online. The browser version never offers either one.
- **Nothing heard is kept.** The tracker compares each phrase and forgets it when the phrase ends. The save holds the printed word, story, page, reason, day and count. No sound and no speech text are saved, shown, logged or sent.
- **Family and community pronunciations count.** `src/word-sounds.ts` compares sounds, not spelling, and accepts patterns common in African American, Southern and Caribbean English, in English shaped by Spanish, Haitian Creole, Arabic and other home languages, and in young children's speech. "Wif" is *with*, "tes" is *test*, "chip" is *ship*. No reader is asked about or labeled with any of them.
- **The benefit of the doubt.** A word is offered for practice only when words on both sides were heard. Names, small words such as *the* and *of*, a lost line, the first moments after the microphone opens and a word the child asked to hear are never collected. A word read correctly anywhere on the page is cleared.
- **The PIN is always asked.** The ten-minute switch between views never turns on a microphone. A family that had already turned on listening for the whole device does not have to approve it again.
- **Listening changes nothing else.** It cannot block a page, a question or the next story. Practice words never reach story scores, stars from questions, the learning plan, the garden, groups, paper notes or the CSV.

Five seconds, 20 seconds and the two-words-after rule are starting choices to adjust with real readers. They are not research claims.

## Verification

Node 24.24.0. `tests/word-sounds.test.ts`, `tests/read-with-me.test.ts` and `tests/practice-words.test.ts` cover the rules.

- 160 accepted pronunciations and 68 misreads that must still be noticed.
- All 606 straight-through readings of all 61 stories, delivered the way newer and older iPhones send words, collect nothing. 500 noisy readings never collect a word that was read, a name or a small word.
- In a separate check, one word was skipped or swapped on 604 pages. The tracker noticed 600 of them. That measures the rules with perfect hearing. **It does not measure how well a phone hears a child.**
- The full screens were driven in Chromium with a stand-in microphone in a private build: marks, pause help, tap to hear, page turns, denial, no on-device speech, reset, one sentence at a time, a family story, and identical scores for silent, noisy and full readings. The screenshots below come from that build.
- The button was checked on all 303 pages of all 61 stories, before and after approval, with a wrong PIN, a new PIN and a refusal.

[Reading](screenshots/read-with-me-390.jpg) · [A pause](screenshots/read-with-me-pause-390.jpg) · [Desktop size](screenshots/read-with-me-1366.jpg) · [Practice list](screenshots/practice-words-390.jpg) · [Practice list, desktop size](screenshots/practice-words-1366.jpg) · [Grown-up report](screenshots/practice-report-390.jpg) · [The switch](screenshots/read-with-me-setting-390.jpg) · [Asking a grown-up](screenshots/read-aloud-ask-390.jpg) · [Approval](screenshots/read-aloud-approve-390.jpg) · [Every page](screenshots/read-aloud-page-390.jpg)

## Still needs a real phone

1. Read a page at a child's pace with a real voice. Check how quickly the light moves and how often a well-read word turns blue.
2. Tap a word and check that the sound plays and listening returns without a gap or an echo. Repeat with Bluetooth and the silent switch.
3. Turn on airplane mode and check that listening still works. That confirms speech stays on the device.
4. Deny the microphone, then allow it in iPhone Settings. Leave the app while reading and come back.
5. Read with VoiceOver on. Its voice may reach the microphone.

The word list comes from the CMU Pronouncing Dictionary. Its notice is shown in Family settings under **Word list credit**. `tools/build-word-sounds.mjs` rebuilds the list when stories are added.
