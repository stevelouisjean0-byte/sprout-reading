# How a story and a card behave

These rules answer the December 23, 2026 fix list. They hold for every story question, every card in the four practice games, the number and little-book rounds, the reading skills and the question in a word lesson.

## 1. The child finds the answer

| The child | What happens |
| --- | --- |
| Taps the right answer | "You found it." The way forward opens |
| Misses once | "Try again. Here is a clue." The clue plays, and **Look back in the story** stays there. The choice is grayed out with "You tried this one" |
| Misses again | "Let’s find it together." The answer is shown. The child still taps it to go on |

Tries never run out. The first try is the only one that is saved, as before, so older scores mean the same thing. No star is taken away, and no saved record or screen calls anything wrong. The rule is in `src/tries.ts`.

## 2. Everything speaks when it opens

- Sprout reads every page as it opens, including page 1. On a phone the microphone then opens for the reader. See [Read With Me](READ-WITH-ME.md).
- Every story question, practice card, round question, word lesson step and word sheet says its own words once as it opens.
- After a reader chooses **I read**, pages start with the reader instead.
- If a sound cannot start, the screen stays as it is. A child never sees an audio problem from a sound they did not ask for.
- All of it uses the one sound session in `src/useReadingVoice.ts`. `useOpeningLine` starts a card once. The reader keeps its own list of places it has opened.

**Why it was silent.** Nothing ever started narration by itself. It began only from a tap on **Hear this page**, and every page turn resets the voice, so each new page waited for another tap.

![Silence before and after](screenshots/silence-map.png)

Measured at −40 dB on what the page played in Chromium, with nothing tapped to start a sound. Every page, question and card is heard within 0.6 seconds of the tap that opens it. The finish screen and Progress stay quiet because no recording fits them. [Coach lines](COACH-LINES.md) lists what could be recorded.

## 3. A picture on every page

Every page shows a picture in a 3 to 2 shape. It is never stretched. One size is chosen for the whole story from its longest page, so the words keep their room and the picture does not jump.

**Today each page shows its story's own picture.** The library has one picture for each story. To give a page its own:

1. Add `assets/pages/<story id>/1.jpg`, `2.jpg` and so on, at 1536 × 1024.
2. List them in page order in `pagePictures`, in `src/story-pages.ts`.

A page without its own picture keeps the story's. There are 303 pages, so a full set is a separate art job.

## 4. A finished story counts at once

The story is saved with its last right answer. The star, **Stories finished**, the week and the reading history all come from that one record, so a child who closes the app before the last button is still counted. Leaving then does not bring the bookmark back.

## 5. Titles are whole

Titles wrap at words. Enlarged text grows only as far as the longest word fits its card.

## Checks

```sh
npm test
npm run build
python3 -m http.server 8081 --bind 127.0.0.1 --directory dist
node tests/check-story.cjs http://127.0.0.1:8081/
```

`tests/check-story.cjs` needs Playwright. It opens a new profile, reads *Water for the Little Plant* with nothing tapped to start a sound, misses the first question twice on purpose, leaves without the last button and then looks for the story, the star and the history, also after a restart. It repeats the misses on a vocabulary card and reads all 61 titles at 320 and 390 wide. On build 1.0 (7) it stops at "Page 1 opened in silence".

[Sprout reads](screenshots/flow-sprout-reads-390.jpg) · [A clue](screenshots/flow-clue-390.jpg) · [The answer after two misses](screenshots/flow-answer-390.jpg) · [Found](screenshots/flow-found-390.jpg) · [Progress](screenshots/flow-progress-390.jpg) · [Long page](screenshots/flow-picture-390.jpg) · [Small phone](screenshots/flow-picture-320.jpg) · [Titles](screenshots/flow-titles-390.jpg)

**Still needs a phone:** the switch from Sprout's voice to the microphone on each page, the silent switch, Bluetooth, VoiceOver, and Safari's rules about sound that starts by itself.
