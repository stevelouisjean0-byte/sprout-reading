# Read With Me

A child reads a page aloud and the words follow the child's voice. It is on for every reader from the first story, with no PIN. A grown-up can turn it off for one reader, and every page works the same without it.

## What families see

| Moment | What happens |
| --- | --- |
| A child opens a story for the first time | The device asks its own microphone question once. Sprout asks nothing |
| A child opens any page | Sprout reads it. Then the microphone opens and it is the child's turn |
| The child taps **I read** | Sprout stops and the microphone opens. Later pages start with the child too, until they choose **Sprout reads** |
| The child reads | Words not read yet are dimmed. The current word is lit. Words turn full strength as they are read |
| The child taps **Stop listening** | The microphone stays closed on every page until the child taps **Start reading** |
| A grown-up uses **Reading out loud** in Family settings | Turns it off or on for one reader, with a line that says whether the microphone is ready or blocked in the device's settings |
| A word is not heard, is heard as another word, or comes after a five-second pause inside a sentence | It turns soft blue once the child has read on. No sound, icon or message calls it a mistake |
| The child taps any word | Sprout says it, then listening picks up at the same place. After several quick taps the microphone opens once. The place moves along with a finger that points at each word |
| The page is finished | The microphone closes. On the next page Sprout reads first, then the microphone opens again |
| No voice for 7 seconds after the microphone opens | The line says “I can’t hear you yet.” and **Let Sprout read** and **Try again** take the place of **Stop listening**, so the page keeps its size. Reading on makes both go away |
| Silence for 40 seconds, a break, settings, or leaving the app | The microphone closes until the next page or until the child asks for it |
| The microphone is denied | No message and no error. Sprout still reads each page, and **I read** gives the child a quiet turn |
| The device can only recognize speech online | Listening stays off. **Listen to me** asks a grown-up for the PIN, because a child's voice would leave the device |

Soft-blue words join **Words to visit again** in Practice, each in its story line with a recording. Grown-ups see the same words in Family settings with a plain reason: not heard, heard as another word, or a long pause. The dashboard and the report also say which stories were read out loud.

## Rules in the code

- **On the device only.** `requiresOnDeviceRecognition` is always set and the app checks `supportsOnDeviceRecognition()` before opening the microphone. If the device cannot do it, Read With Me stays off and never falls back to an online service by itself. That device keeps the earlier **Listen to me** button behind the PIN, and its approval screen says speech may be processed online. The browser version never offers either one.
- **Nothing heard is kept.** The tracker compares each phrase and forgets it when the phrase ends. The save holds the printed word, story, page, reason, day and count. No sound and no speech text are saved, shown, logged or sent.
- **Family and community pronunciations count.** `src/word-sounds.ts` compares sounds, not spelling, and accepts patterns common in African American, Southern and Caribbean English, in English shaped by Spanish, Haitian Creole, Arabic and other home languages, and in young children's speech. "Wif" is *with*, "tes" is *test*, "chip" is *ship*. No reader is asked about or labeled with any of them.
- **The benefit of the doubt.** A word is offered for practice only when words on both sides were heard. Names, small words such as *the* and *of*, a lost line, the first moments after the microphone opens and a word the child asked to hear are never collected. A word read correctly anywhere on the page is cleared.
- **No PIN on the device.** Listening that stays on the device needs no approval inside Sprout. The device's own permission still decides, and a refusal is respected without a word to the child.
- **Listening changes nothing else.** It cannot block a page, a question or the next story. Practice words never reach story scores, stars from questions, the learning plan, the garden, groups, paper notes or the CSV.

Five, seven and 40 seconds and the two-words-after rule are starting choices to adjust with real readers. They are not research claims.

## Verification

Node 24.24.0. `tests/word-sounds.test.ts`, `tests/read-with-me.test.ts` and `tests/practice-words.test.ts` cover the rules.

- 160 accepted pronunciations and 68 misreads that must still be noticed.
- All 606 straight-through readings of all 61 stories, delivered the way newer and older iPhones send words, collect nothing. 500 noisy readings never collect a word that was read, a name or a small word.
- In a separate check, one word was skipped or swapped on 604 pages. The tracker noticed 600 of them. That measures the rules with perfect hearing. **It does not measure how well a phone hears a child.**
- The full screens were driven in Chromium with a stand-in microphone in a private build: marks, pause help, tap to hear, page turns, denial, no on-device speech, reset, one sentence at a time, a family story, and identical scores for silent, noisy and full readings. The screenshots below come from that build.
- The switch was checked on all 303 pages of all 61 stories. Every page started with sound, and the microphone opened after it with no PIN. A refused microphone, a stopped microphone and a reader with listening turned off were checked too.

[Reading](screenshots/read-with-me-390.jpg) · [A pause](screenshots/read-with-me-pause-390.jpg) · [Desktop size](screenshots/read-with-me-1366.jpg) · [Practice list](screenshots/practice-words-390.jpg) · [Practice list, desktop size](screenshots/practice-words-1366.jpg) · [Grown-up report](screenshots/practice-report-390.jpg) · [The switch](screenshots/read-with-me-setting-390.jpg) · [Every page](screenshots/read-aloud-page-390.jpg) · [Asking on a device that needs the internet](screenshots/read-aloud-ask-390.jpg) · [Approval there](screenshots/read-aloud-approve-390.jpg)

## Still needs a real phone

1. Read a page at a child's pace with a real voice. Check how quickly the light moves and how often a well-read word turns blue.
2. Tap a word and check that the sound plays and listening returns without a gap or an echo. Repeat with Bluetooth and the silent switch.
3. Turn on airplane mode and check that listening still works. That confirms speech stays on the device.
4. Open the very first story on a new install. Check that the page waits for the microphone question, then starts to read. Deny it once and read on. Then allow it in iPhone Settings. Leave the app while reading and come back.
5. Read with VoiceOver on. Its voice may reach the microphone.

The word list comes from the CMU Pronouncing Dictionary. Its notice is shown in Family settings under **Word list credit**. `tools/build-word-sounds.mjs` rebuilds the list when stories are added.

## Changes from the December 25 student try-out

- **Soft voices.** The microphone uses the iPhone's normal recording mode, which raises a quiet voice. The recognition package's own mode does not.
- **It stays open.** An iPhone ends a turn after a few quiet seconds or a finished phrase. Sprout opens the microphone again by itself and keeps the page the same. It gives up after 40 quiet seconds, or if the microphone closes at once three times in a row.
- **Yellow, then red.** The word to read is yellow. It turns red and underlined when another word is heard, when it is left out, or when nothing is recognized for 5 seconds inside a sentence. Reading it clears the red. Tapping it plays it. The owner asked for red on December 25, 2026. It replaces the earlier rule that no color marks a miss. Names turn red but are never collected for practice. Red is never saved, scored or able to stop a page.
- **A grown-up is told why** when this device cannot listen: microphone or speech permission, or Dictation turned off.
- **The first page explains itself** out loud: listen first, then it is your turn, and what a red word means.
