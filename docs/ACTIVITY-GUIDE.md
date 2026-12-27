# What each activity teaches

`src/activity-guide.ts` holds, for each of the eighteen activities, one line that says what the child is learning and one next step for a grown-up, in English and in Spanish. This answers the first of the seven student questions, "What am I learning?", which no activity answered before.

![The learning line on a start page at 320 wide](screenshots/learning-line-320.jpg)

## What is on screen now

A line or an example shows only where the window has room for it. Where it does not, the screen keeps the layout it had, so nothing a child needs is pushed off it. Since December 27, 2026 the height in this table is the room the app draws in, with the status bar, the notch and the home bar taken off (`src/useRoom.ts`). An iPhone 14 gives the app 763 points, not 844.

| Where | What shows | From this window height |
| --- | --- | --- |
| Start page of Little books, Count to 20, Number patterns, Add to 10 and My word quiz | The learning line under the title. On the last four, a worked example: open from 700 points, closed under **See an example** below that | 600 points |
| Words to visit again | The learning line above the list. When every word is marked, a finish line and **Back to Practice** | 600 points |
| Say sight words, first word | The learning line above the word | 660 points |
| Story questions, first question | The learning line above the question and **See an example** under it, closed. Both leave once an answer is tried, to make room for the clue | 700 points on a phone, 760 on a tablet |
| ABCs, Counting, Sight words and Vocabulary builder, first card while it teaches | The learning line above the coach | 820 points: an iPhone Plus or Max, and every iPad held upright |
| Word families, Sentence studio and Word detective, first page | The learning line above the worked example | 900 points |
| Word lesson, first step | The learning line above the heading | 900 points |
| Paper activity, **Reading beyond the screen** | The learning line under the heading | 600 points |
| Grown-up area, **What each activity teaches** | All eighteen activities: the learning line and a next step at home | Always, behind **Show all 18 activities**, so the settings under it stay within reach |

Story pages carry no line. A story page is the picture and the words, and a line there made the first page scroll on a 390 by 844 phone. The story line is in the grown-up area.

All of it is English. Under Spanish directions no line and no example shows.

## The way forward stays on screen

Three changes keep a child from scrolling to find the next step.

| Screen | Change | Measured in a browser |
| --- | --- | --- |
| The four games | **Try it** and **Next card** sit at the foot of the screen, outside the scrolling area. On a window shorter than 700 points the card is drawn tighter | In the release build **Try it** was below the fold on ABCs and Counting at 375 by 667 and on three games at 320 by 568. Now it is on screen at every size, and all four cards fit whole from 375 by 667 up |
| Word families, Sentence studio and Word detective | **Start N questions** sits at the foot of the screen | In the release build it was below the fold at 375 by 667 and, for one activity, at 390 by 844. Now it is on screen at every size |
| Round start pages | The example starts closed on a window shorter than 700 points | No scrolling at any size measured |

The three pages that were still longer than the window on December 26, the practice first page, the first step of the word lesson and a story page on a small phone, now fit. So do the question, clue, explanation and finish pages behind them. [FITS-THE-WINDOW.md](FITS-THE-WINDOW.md) has the rules and the measurements, and `tests/check-fits-whole.cjs` holds them.

## Worked examples

Five activities had no worked example: story questions, Count to 20, Number patterns, Add to 10 and My word quiz. Each now has one in words, in `workedExamples`.

| Activity | Example | Why it gives no answer away |
| --- | --- | --- |
| Story questions | A one-line story, a question and its answer | It is not from any Sprout story |
| Count to 20 | A full frame is 10 | The round asks 11 to 20 |
| Number patterns | 2, 4, 6, 8 | No round question uses it |
| Add to 10 | 2 + 2 = 4 | No round question asks it |
| My word quiz | A sentence with a blank and the word that fits | The quiz uses the reader's own saved words |

The reader can close an example and open it again with **Hide the example** and **See an example**. The examples are text. None is recorded, so a child who cannot read yet does not hear them.

## The Spanish gate

Every activity has Spanish lines. **None is shown.** `SPANISH_REVIEWED` is false until a fluent reviewer signs off, and then every Spanish line appears at once.

A screen in Spanish that has no reviewed line shows no line. An English line is never shown in place of a Spanish one. `tests/activity-guide.test.ts` holds both rules, and `tests/check-activity-guide.cjs` checks the second on the real screen.

## Still needed

| Need | Why |
| --- | --- |
| A recording of each of the 18 English learning lines, in the coaches' voice | The lines are written to be recorded as they stand. Until then they are text, so a child who cannot read yet does not get them. No new sound was made in this change |
| A fluent Spanish review of 64 lines (18 titles, 18 learning lines, 18 next steps, and the 10 lines of the five examples) | Required before `SPANISH_REVIEWED` is turned on |
| A recording of each of the five worked examples | They are text only. `Hear the worked example` exists on the three practice activities and not on these five |
| The lines on a short phone | They are left out where the window has no room. Recorded lines would reach those readers without taking space |
| A check with children | Whether a child understands the line is a question for the usability sessions in draft pull request 35 |

## Checks

`npm test` runs `tests/activity-guide.test.ts`: eighteen activities, both languages present, no Spanish field left in English, the gate, no judging words, a worked example for every activity, and that no number round asks the example's own sum or pattern. With a served export, `node tests/check-activity-guide.cjs http://127.0.0.1:8081/` checks, with a made-up save: the line and examples where there is room; that nothing shows under Spanish directions; the end of Words to visit again; that the way forward is on screen without scrolling on nine screens at 320 by 568, 375 by 667 and 390 by 844; and that the games, round starts, Say sight words and the first story question fit whole at 375 by 667 and 390 by 844.

Not checked: the paper activity line in a browser, larger text sizes, and every screen on a physical device or with a screen reader.
