# Every activity page fits its window

December 27, 2026. Branch `fix/fits-the-window`, against `release/testflight-v9`.

The owner's rule: nothing spills over the screen, no one scrolls down unnecessarily, and every screen looks finished. A child working alone should never scroll to read a direction, find an answer or reach the next step.

## What was wrong

The earlier layout pass measured in a browser at the size of the whole phone, 390 by 844 for an iPhone 14. The app does not draw in the whole phone. It draws between the status bar and the home bar, and an iPhone 14 gives it 390 by 763. Measured at the room each device really gives, far more than three pages were too long.

| Page, before | iPhone SE (375 by 647) | iPhone 14 (390 by 763) | iPhone Pro Max (430 by 839) | iPad on its side (1180 by 776) |
| --- | --- | --- | --- | --- |
| Practice first page | 302 to 331 points too long | 157 to 186 | 52 to 63 | 55 to 103 |
| Practice first question | 343 to 355 | 210 to 233 | 134 to 157 | 133 to 228 |
| Word lesson, Listen | 247 | 131 | 7 | 125 |
| Word lesson, Build | 174 | 58 | fits | 59 |
| ABCs card | 11 | 47 | fits | 43 |
| Story, first page | 44 | 44 | fits | fits |
| Story page once the narration stops | 108 | 85 | 41 | fits |
| Story finish page | 446 | 350 | 248 | 358 |

## The rules now

`src/useRoom.ts` gives every layout rule the room the app draws in. `snug` is a phone, or a tablet on its side. `tight` is an iPhone SE or mini.

1. **The way forward sits under the page**, outside the part that scrolls: Start, Check my sentence, Next question, Choose another activity, Finish lesson, Play another round.
2. **The coach's place holds one thing at a time.** The direction is there while a question is open. After a miss the clue takes its place. After the answer is found the explanation does.
3. **A found answer stands alone** on a phone. The answers that were not right leave, so the answer, its explanation and the way on fit together.
4. **A speaker sits beside what it reads** on a phone, as a round button, where a labeled button used to take a row of its own. Every one keeps its spoken name. Only lines that already have a recording are played. No recording was added or changed.
5. **Stop sits in the practice header** while a voice plays. The bar that used to open under the page, and shrink it by 65 points each time a voice began, is gone.
6. **A story's picture is sized for every page.** The first page's grade line, and on a tablet its title, are counted with its words. The word guide (Guide me, Next word, Stop guide) lives in the hint's own row, so it never adds a row.

## What changed, by screen

| Screen | Change on a phone |
| --- | --- |
| Word families, Sentence studio, Word detective | First page, questions, clues, found answers and finish page fit. The question count moved into the header over a thin progress line. Long sentences get smaller tiles. Hear my sentence and Start again are round buttons beside **Your sentence** |
| Word lesson | All four steps and the finish fit. Español sits beside the four steps. Clear sits beside Undo. Show me sits beside Hear word and Slower. The tip is its own speaker. Read it with me and Hear the question are round speakers |
| ABCs, Counting, Sight words, Vocabulary builder | The short card is used up to 740 points. The learning line waits for 820. A clue is set closer. The finish page's two buttons sit under the page |
| Count to 20, Number patterns, Add to 10, Little books, My word quiz | **Next card** and the finish page's button sit under the page. The review list and a clue are set closer |
| Story pages | A page fits when its words do, while Sprout reads, after it stops, and with the word guide on. On a phone a long page keeps a small picture (80 points tall) in place of a larger one and a scroll. The narrator's name gives way on an iPhone SE, and on any phone whose first page is five lines or more. The grade and standards line stays |
| Story questions | The speaker sits beside the question. The line, the helper and the example leave once an answer is tried. The clue and the explanation carry their own speaker |
| Story finish page | The words to take along sit side by side, and Read it again and Close story share a row |
| Today | On a short phone the picture gives way, so the yellow button the coach names is on screen under the parent card |
| Paper activity | **We did it** sits under the page. Print this page and Use any paper share a row. The page fits an iPhone SE |
| Family settings | **What each activity teaches** opens on request. Its eighteen cards were 3,116 of the page's 11,296 points on a phone |

A tablet held upright keeps the roomy layout it had.

## Measured

`tests/check-fits-whole.cjs`, against a web export, at the room each device gives the app:

- Fifteen start screens on nine devices (iPhone SE, mini, 14, 16, Pro Max; iPad mini, iPad, iPad Pro; an iPad on its side): none scrolls.
- On an iPhone SE, an iPhone mini, an iPhone 14 and an iPad on its side: each practice activity from its first page to its finish, with two misses on the first question; the word lesson through all four steps with misses; and a story through every page, question, explanation and its finish page. None scrolls, and the way forward is on screen.

Walked by hand-written scripts that are not in the repository, on the same build:

- The three practice activities at all three reading groups on an iPhone SE, mini and 14: 27 walks, no page longer than its window.
- Every page of every story, at the default text size:

| Reading group | iPhone SE | iPhone mini | iPhone 14 | iPhone Pro Max | iPad (820 by 1136) |
| --- | --- | --- | --- | --- | --- |
| Starting, 21 stories, 88 pages | 80 fit. 8 are up to 31 points longer | all fit | all fit | all fit | not run |
| Growing, 20 stories, 98 pages | not run | not run | 84 fit. 14 are up to 46 points longer | not run | all fit |
| Stretching, 20 stories, 117 pages | not run | not run | 13 fit. 104 are up to 174 points longer | not run | all fit |

- Today's reading from the yellow button to the finish (word lesson, story, paper, done) on an iPhone SE, mini, 14, an iPad mini and an iPad on its side: every page fits, except the story's five-line first page on an iPhone SE (13 points).
- ABCs, Counting, Sight words and the three number rounds tapped through to their finish pages on an iPhone SE and 14: every state fits. Vocabulary builder was tapped through 60 states without reaching its finish page, and none scrolled.

The seven browser checks that were already in `tests/` pass on this build, and `npm test` passes 363 of 363.

## Still longer than the window

| Where | How much | Why it stays |
| --- | --- | --- |
| Story question after a miss, with the clue showing | 63 points on an iPhone SE, 30 on a mini, none from an iPhone 14 up | The clue quotes the story in the reader's own text size and line spacing, and Look back in the story stays in reach. The page moves to the clue by itself |
| Story question after two misses | 111 on an SE, 78 on a mini, 43 on an iPhone 14, 6 on an iPad on its side, none on a Pro Max | The same, with the answer written out |
| Look back in the story, opened | The whole story page opens inside the question | It opens only when the reader asks |
| A Stretching story's pages on a phone | 104 of 117 pages on an iPhone 14, up to 174 points | The pages are nine to twelve lines at the reader's text size. The picture is already at its smallest, and the page follows the narration by itself. Every one fits on an iPad |
| A Growing story's longest pages on a phone | 14 of 98 pages on an iPhone 14, up to 46 points | The same |
| A Starting story's longest pages on an iPhone SE | 8 of 88 pages, up to 31 points | Five lines on a first page, or six on any page, with the picture at its smallest |
| Little books, after an answer, on an iPhone SE | 91 points | The little story sits under the answer. **Next card** is on screen. It fits from an iPhone 14 up |
| Paper activity with **Use any paper** opened, on an iPhone SE | 64 points | The three written steps open only when asked |
| Today, Library, Practice and Progress | Several screens long | They are shelves to browse, not one task |
| Family settings | About 8,500 points long on an iPhone SE, down from about 11,500 | A grown-up's settings list. Sections that open one at a time would be the next step |
| An iPhone turned on its side | Not designed for | The app allows it. A child's page there scrolls |
| Android phones narrower or shorter than an iPhone SE | Up to 81 points on the practice pages at 360 by 616 | Not in this release |

## Not checked here

Nothing in this pass was seen on a physical phone or tablet. A browser has no safe areas, so the sizes above stand in for them. The subscription page was looked at in a private build with a stand-in store that was never committed: both plans and the yellow button are on screen on an iPhone SE without scrolling. Larger system text sizes and a screen reader were not run again.
