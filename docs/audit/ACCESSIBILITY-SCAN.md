# Accessibility scan, December 26, 2026

An automated scan of six screens found one failing rule, on ten controls. It is a first measurement, not a WCAG 2.2 AA evaluation: automated rules catch only part of what the standard asks, and no screen reader or keyboard pass was made.

## What was run

- axe-core 4.14.1 with the WCAG 2.0, 2.1 and 2.2 level A and AA rule sets.
- Chromium at 390 by 844, against the web export of `release/testflight-v9` at `f238d2f`.
- Screens: Welcome, Library, Today, Practice, Progress and the first page of *Water for the Little Plant*.
- Rerun it with `node tests/check-accessibility.cjs http://127.0.0.1:8081/` beside a served export.

## Result

Each screen passed 21 or 22 rules. One rule failed: **Label in Name** (WCAG 2.5.3, level A). A control's spoken name should contain the words printed on it, so that a child or adult who uses voice control can say what they see.

| Screen | Printed on the control | Spoken name today | Smallest fix |
| --- | --- | --- | --- |
| Welcome | For grown-ups | Open grown-up area | Begin the name with "For grown-ups" |
| Every tab | (initial) Reader, Grown-up | Open grown-up area for Reader | Hide the initial from the name and begin with "Grown-up" |
| Today | Tap the yellow button to start reading. | Stop (while the line plays) | Keep the line in the name: "Stop. Tap the yellow button to start reading." |
| Practice | Aa ABCs, Match big and little letters, Kindergarten · ELA.K.F.1.3 | ABCs. Match big and little letters. 0 stars. Play. | Add the grade and benchmark line to the name. The same applies to Counting, Sight words and Vocabulary builder |
| Practice | Today's word lesson, Short a, Build a word. Read a story. Start lesson | Open word lesson | Begin the name with the lesson title and "Start lesson" |
| Practice | Say sight words, Read 5 words out loud. | Say sight words. Read 5 words out loud. Open. | Likely a false alarm from punctuation. Confirm with voice control |
| Story page | Pause | Take a break | "Pause and take a break" |

These names are used by `tests/check-groups.cjs`, so a fix must update that script in the same change.

## To check by hand

The scanner could not decide these:

- Text contrast where words sit on a picture: ten elements on Welcome, Today and Practice.
- The welcome film's sound and whether a control stops it.
- An ARIA attribute the scanner flags as not allowed on its element: 27 nodes across Today, Progress and the story page.

## Not covered

The grown-up area, games and word lessons in play, word help, reading comfort, the family plan page, the native iPhone, iPad and Android builds, VoiceOver, TalkBack, Switch Control, keyboard-only use and large text.

## Follow-up, the same day

- **Pull request 33 fixes the ten controls.** Each spoken name now contains the printed words in their order. "Say sight words" needed no change: its name already held them.
- **Why the scanner still flags some of them.** axe-core joins a control's separately printed parts with no space between them, so "Reader" beside "Grown-up" becomes one word that no sensible name can contain. Any control built from several text elements fails that rule for this reason. A check that reads the parts with spaces passes all ten.
- **That stricter check found about 16 more controls of the same kind** on the same six screens: story cards and the three reading lands, the region shelves, the smaller practice tiles (Little books, Count to 20, Number patterns, Add to 10, My word quiz), the three practice activities, Who reads, and Make reading comfortable. They are not changed yet and belong to plan step 1.10.
- **Effect on the 1.0.1 release.** None of these blocks a story, a practice round, a purchase or Restore. Every control has a spoken name and works with a screen reader. The defect is that a person using voice control may need to say a different word from the one printed. This is an assessment from the code and the browser, not from a device.
