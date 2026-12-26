# Exercise instruction checklist, December 26, 2026

Every exercise was read in the code at `release/testflight-v9` `f238d2f` against the seven questions the owner set for a student working alone. Seventeen of the eighteen exercises answer five or more of the seven. None says out loud what the child is learning, and five have no worked example.

This is a reading of the code and its recorded lines. It is not a test with children. Usability sessions (plan step 1.11) decide whether a child understands each answer.

## The seven questions

1. What am I learning?
2. What am I supposed to do?
3. How do I complete the activity?
4. Can I see or hear an example?
5. What happens if I make a mistake?
6. How do I know I am finished?
7. What should I do next?

Key: Y is answered on screen and in a recorded line, P is partly answered, N is not answered.

| Exercise | 1 | 2 | 3 | 4 | 5 | 6 | 7 | Where the answers come from |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Story pages | P | Y | Y | Y | Y | Y | Y | `guide.page` and `guide.turn`; Page n of N; Sprout reads each page first; a word that turns red can be tapped to hear it |
| Story questions | P | Y | Y | N | Y | Y | Y | Story question n of 3; a clue after one miss and the answer after two (`src/tries.ts`); Finish my story; `praise.story` |
| ABCs | P | Y | Y | Y | Y | Y | Y | `steps.alphabet`; LEARN, YOUR TURN, CHECK and n of 5; Try it; `why.alphabet`; Round complete; Play another round |
| Counting | P | Y | Y | Y | Y | Y | Y | `steps.counting`; same card frame as ABCs |
| Sight words | P | Y | Y | Y | Y | Y | Y | `steps.sight`; same card frame as ABCs |
| Vocabulary builder | P | Y | Y | Y | Y | Y | Y | `steps.builder`; same card frame as ABCs |
| Little books | P | Y | Y | Y | Y | Y | Y | `coachLines.blendStart`; n of N; a listening example; `why.blend`; You finished the round; Play another round |
| Count to 20 | P | Y | Y | N | Y | Y | Y | `roundLines.tens`; n of N; `why.tens`; first-try count; Play another round |
| Number patterns | P | Y | Y | N | Y | Y | Y | `roundLines.patterns`; same round frame as Count to 20 |
| Add to 10 | P | Y | Y | N | Y | Y | Y | `roundLines.sums`; same round frame as Count to 20 |
| My word quiz | P | Y | Y | N | Y | Y | Y | `roundLines.review`; same round frame as Count to 20 |
| Word families | P | Y | Y | Y | Y | Y | Y | `coachLines.phonicsStart`; First, an example; Question n; `why.phonics`; Choose another activity |
| Sentence studio | P | Y | Y | Y | Y | Y | Y | `coachLines.sentences`; same activity frame as Word families |
| Word detective | P | Y | Y | Y | Y | Y | Y | `coachLines.vocabulary`; same activity frame as Word families |
| Word lesson | P | Y | Y | Y | Y | Y | Y | Four spoken steps; STEP n OF 4; the model step, then Build with me; Check my word; the paper activity follows |
| Say sight words | P | Y | Y | Y | Y | Y | Y | `coachLines.aloud`; progress dots; Hear the word; Try again, Hear the word or Keep going; You finished the set; Read 5 more words |
| Words to visit again | P | Y | P | Y | Y | P | P | `coachLines.words`; Hear it and Hear the line; I can read it. The list has no end state and no next step |
| Paper activity | P | Y | Y | P | Y | Y | Y | `coachLines.paper`; Hide word and Show word; We did it; Keep exploring. The worksheet's model word is the only example |

## What is missing

| Gap | Exercises | Smallest change | Needs |
| --- | --- | --- | --- |
| No spoken line says what the child is learning. The card's short description names the task | All 18 | One short learning line per exercise, shown on its start card and recorded in the coach's voice | 18 new recordings, made the way `docs/COACH-LINES.md` describes |
| No worked example before the first scored card | Story questions, Count to 20, Number patterns, Add to 10, My word quiz | One unscored practice card that reuses the round frame, with Try it as in the four games | 5 new recorded lines; a layout check at 320 wide |
| No end state or next step | Words to visit again | A short finish line when every word is marked, with a way back to Practice | 1 new recorded line |
| The paper example is only on the worksheet | Paper activity | Show the model word on screen before Hide word | None |

## What already holds everywhere

- Every page, question and card says its own direction once as it opens, and the speaker repeats it (`useOpeningLine`, `CoachBubble`).
- A missed answer gets "Try again" and a clue, then the answer after a second miss. Nothing is marked wrong and only the first try is saved (`src/tries.ts`, `tests/tries.test.ts`).
- Microphone state is shown, and a refused or silent microphone never blocks a page (`docs/READ-WITH-ME.md`).
- Work is saved as it is finished, and a story or lesson resumes where it stopped (`tests/finish-story.test.ts`, `tests/daily-reading.test.ts`).

## Not checked

Whether a child understands each answer, the Spanish directions, screen-reader order, and behavior on a device.
