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
| Count to 20, Number patterns, Add to 10, Little books, My word quiz | The finish page's button sits under the page, and its review list is set closer |
| Story pages | Fit on every device measured, while Sprout reads, after it stops, and with the word guide on. On an iPhone SE the narrator's name gives way and the grade and standards line stays |
| Story questions | The speaker sits beside the question. The line, the helper and the example leave once an answer is tried. The clue and the explanation carry their own speaker |
| Story finish page | The words to take along sit side by side, and Read it again and Close story share a row |
| Today | On a short phone the picture gives way, so the yellow button the coach names is on screen under the parent card |
| Family settings | **What each activity teaches** opens on request. Its eighteen cards were 3,116 of the page's 11,296 points on a phone |

A tablet held upright keeps the roomy layout it had.

## Measured

`tests/check-fits-whole.cjs`, against a web export, at the room each device gives the app:

- Fifteen start screens on nine devices (iPhone SE, mini, 14, 16, Pro Max; iPad mini, iPad, iPad Pro; an iPad on its side): none scrolls.
- On an iPhone SE, an iPhone mini, an iPhone 14 and an iPad on its side: each practice activity from its first page to its finish, with two misses on the first question; the word lesson through all four steps with misses; and a story through every page, question, explanation and its finish page. None scrolls, and the way forward is on screen.

The three practice activities were also walked at all three reading groups on an iPhone SE, mini and 14, with no page longer than its window.

## Still longer than the window

| Where | How much | Why it stays |
| --- | --- | --- |
| Story question after a miss, with the clue showing | 63 points on an iPhone SE, 30 on a mini, none from an iPhone 14 up | The clue quotes the story in the reader's own text size and line spacing, and Look back in the story stays in reach. The page moves to the clue by itself |
| Story question after two misses | 111 on an SE, 78 on a mini, 43 on an iPhone 14, none on a Pro Max | The same, with the answer written out |
| Look back in the story, opened | The whole story page opens inside the question | It opens only when the reader asks |
| Today, Library, Practice and Progress | Several screens long | They are shelves to browse, not one task |
| Family settings | About 8,000 points on a phone | A grown-up's settings list. Sections that open one at a time would be the next step |
| An iPhone turned on its side | Not designed for | The app allows it. A child's page there scrolls |
| Android phones narrower or shorter than an iPhone SE | Up to 81 points on the practice pages at 360 by 616 | Not in this release |

## Not checked here

Nothing in this pass was seen on a physical phone or tablet. A browser has no safe areas, so the sizes above stand in for them. The subscription page was looked at in a private build with a stand-in store that was never committed: both plans and the yellow button are on screen on an iPhone SE without scrolling. Larger system text sizes and a screen reader were not run again.
