# Echo Reading and Repeated Reading

Two reading modes were added to the story screen on December 26, 2026. Both use the story's own recording and the turn-taking that already existed. No new sound was recorded and no saved field was added.

![The three ways to read at 320 wide](screenshots/echo-320.jpg)

## Echo Reading

The **Who reads** switch has a third choice, **Echo**, on every story that has a recording.

| The child | What happens |
| --- | --- |
| Taps **Echo** | The page shows one sentence. Sprout reads it, and then it is the child's turn with the same sentence |
| Reads the sentence | On a phone the microphone follows along, exactly as it does for a whole page. A refused or silent microphone changes nothing |
| Taps **Next sentence** | The next sentence opens the same way |
| Taps **Sprout reads** or **I read** | The whole page comes back |

Echo is the reader's own choice for this story. It does not change the saved comfort setting **Show one sentence at a time**. The rules are in `src/reader-turn.ts` (`ways`, `echoHint`).

## Repeated Reading

The finish screen has **Read it again**. It is not offered inside the daily routine, which goes on to paper.

| The child | What happens |
| --- | --- |
| Taps **Read it again** | The story starts at page 1, and the header says **Reading 2** |
| Reaches the last page | The finish screen opens. The questions are not asked again |
| Finishes | "You read *title* 2 times today." Sprout says "A story well read." |

**Only readings are counted.** A story read again adds no second finished story, no star, no garden step and no bookmark, and it changes no first answer. Nothing is timed and nothing from listening is scored. The count lasts for the sitting and is not saved.

## Checks

```sh
npm test
npm run build
python3 -m http.server 8081 --bind 127.0.0.1 --directory dist
node tests/check-reading-modes.cjs http://127.0.0.1:8081/
```

- `tests/reader-turn.test.ts` covers the three ways, every Echo line, and the rules for a later reading.
- `tests/check-reading-modes.cjs` needs Playwright. At 320 by 568 it checks that the switch holds three choices in one row, that Echo shows one sentence with sound, and that leaving Echo restores the page. At 390 by 844 it finishes a story, reads it twice more, and compares the save: the finished stories, stars and bookmarks are identical.

## Still needs a real phone

1. Echo with a real voice: the microphone opens after each sentence, with no echo of Sprout's own voice.
2. Leaving Echo in the middle of a sentence while the microphone is open.
3. Read it again after a phone call or a switch to another app.
4. VoiceOver reading the three choices, and Voice Control saying "Echo".

## Not built yet

- A saved count of readings for the grown-up report. A new saved field must ship one release before anything writes it (`docs/SAVED-FIELDS.md`).
- Spanish wording for the story screen. The switch and its hints are in English.
- Timed fluency practice. It waits on validated scoring.
