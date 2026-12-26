# What each activity teaches

`src/activity-guide.ts` holds, for each of the eighteen activities, one line that says what the child is learning and one next step for a grown-up, in English and in Spanish. This answers the first of the seven student questions, "What am I learning?", which no activity answered before.

![The learning line on a start page at 320 wide](screenshots/learning-line-320.jpg)

## What is on screen now

All eighteen activities now show their learning line.

| Where | What shows | Languages |
| --- | --- | --- |
| Start page of Little books, Count to 20, Number patterns, Add to 10 and My word quiz | The learning line under the title. On the last four, a worked example that starts open | English. Under Spanish directions, no line and no example |
| First page of Word families, Sentence studio and Word detective | The learning line above the worked example | English |
| Say sight words, on the first word | The learning line above the word | English |
| Words to visit again, when a word is waiting | The learning line above the list. When every word on the list is marked, a finish line and **Back to Practice** | English |
| Story, first page | The learning line above the picture | English |
| Story questions, first question | The learning line above the question, and **See an example** under it. The example starts closed so the question and its answers keep their place | English |
| Word lesson, first step | The learning line above the heading | English. Under Spanish directions, no line |
| ABCs, Counting, Sight words and Vocabulary builder, first card | The learning line above the coach, on a screen 700 points tall or more | English. Under Spanish directions, no line |
| Paper activity, **Reading beyond the screen** | The learning line under the heading | English |
| Grown-up area, **What each activity teaches** | All eighteen activities: the learning line and a next step at home | English |

On a phone shorter than 700 points the four games leave the line out. With it, **Try it** on the Sight words card moved below the fold at 320 by 568, and a child should not have to scroll to find the way forward.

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
| The games line on a short phone | It is left out below 700 points. A shorter first card, or a spoken line, would let it show |
| A check with children | Whether a child understands the line is a question for the usability sessions in draft pull request 35 |

## Checks

`npm test` runs `tests/activity-guide.test.ts`: eighteen activities, both languages present, no Spanish field left in English, the gate, no judging words, a worked example for every activity, and that no number round asks the example's own sum or pattern. With a served export, `node tests/check-activity-guide.cjs http://127.0.0.1:8081/` checks, at 320 by 568 with a made-up save: the line on a number round, a practice activity, Say sight words, Words to visit again, the first story page, the first story question and the first step of the word lesson; that examples open, close and open again; that nothing shows under Spanish directions; the end of Words to visit again; and that **Try it** stays on screen on the Sight words card at 320 by 568 and at 390 by 844.

Not checked: the paper activity line in a browser, and every screen on a physical device or with a screen reader.
