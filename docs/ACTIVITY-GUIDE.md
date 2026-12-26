# What each activity teaches

`src/activity-guide.ts` holds, for each of the eighteen activities, one line that says what the child is learning and one next step for a grown-up, in English and in Spanish. This answers the first of the seven student questions, "What am I learning?", which no activity answered before.

![The learning line on a start page at 320 wide](screenshots/learning-line-320.jpg)

## What is on screen now

| Where | What shows | Languages |
| --- | --- | --- |
| Start page of Little books, Count to 20, Number patterns, Add to 10 and My word quiz | The learning line under the title | English. Under Spanish directions, no line |
| First page of Word families, Sentence studio and Word detective | The learning line above the worked example | English |
| Say sight words, on the first word | The learning line above the word | English |
| Words to visit again, when a word is waiting | The learning line above the list. When every word on the list is marked, a finish line and **Back to Practice** | English |
| Grown-up area, **What each activity teaches** | All eighteen activities: the learning line and a next step at home | English |

The other eight activities have their lines in the file and not yet on their start pages: story pages, story questions, the four games, the word lesson and the paper activity. The four games open straight onto the first card, so a line there needs its own layout check.

## The Spanish gate

Every activity has Spanish lines. **None is shown.** `SPANISH_REVIEWED` is false until a fluent reviewer signs off, and then every Spanish line appears at once.

A screen in Spanish that has no reviewed line shows no line. An English line is never shown in place of a Spanish one. `tests/activity-guide.test.ts` holds both rules, and `tests/check-activity-guide.cjs` checks the second on the real screen.

## Still needed

| Need | Why |
| --- | --- |
| A recording of each of the 18 English learning lines, in the coaches' voice | The lines are written to be recorded as they stand. Until then they are text, so a child who cannot read yet does not get them. No new sound was made in this change |
| A fluent Spanish review of 54 lines (18 titles, 18 learning lines, 18 next steps) | Required before `SPANISH_REVIEWED` is turned on |
| The learning line on the other eight start pages | Each needs a layout check on a small phone |
| A worked example for story questions, Count to 20, Number patterns, Add to 10 and My word quiz | Each needs new recorded lines. `example: false` marks the five in the file |
| A check with children | Whether a child understands the line is a question for the usability sessions in draft pull request 35 |

## Checks

`npm test` runs `tests/activity-guide.test.ts`: eighteen activities, both languages present, no Spanish field left in English, the gate, no judging words, and the five activities without an example. With a served export, `node tests/check-activity-guide.cjs http://127.0.0.1:8081/` checks four screens at 320 by 568 and the end of Words to visit again, using a made-up save.
