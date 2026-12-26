# Reading profile

A grown-up sees one picture of each reader, joined from all the work already saved on the device. It sits in the grown-up area above the check-in. The source is `src/instructional-profile.ts`, and the screen is `src/ProfileCard.tsx`.

**It saves nothing new and changes nothing a child sees.** No score, star, plan, garden step or group is touched. It describes practice. It is not a reading level, a grade or a diagnosis.

![The profile at phone width](screenshots/profile-390.jpg)

## What it joins

| Part | Saved work it reads | Rule |
| --- | --- | --- |
| Story questions | First answers in the last 5 finished stories, beside the 5 before | Offered for practice below 7 right in 10, with at least 5 answers |
| Questions to talk about | First answers that missed, with the question text | Up to 6 |
| Word lessons | What a grown-up noted on paper: carried over, in progress, due for another check | Uses `carryStatus` as it stands |
| Practice | First tries in the latest three rounds of each activity | Uses `skillReport` as it stands, same threshold |
| Reading out loud | Words to visit again that are not marked known, most often first | Up to 12 |
| Sound patterns | Those words grouped by the word lesson that teaches their spelling pattern | Named when a pattern holds 2 or more words |
| Saved words | Words still marked for practice, and words marked known | Counts only |

The numbers 5, 5, 7 in 10 and 2 are starting choices to adjust with real readers. They are not research claims.

## The next step

One next step is shown with its reason. It is chosen in this order, and the first that applies wins:

1. A word on paper that was not yet read or spelled alone.
2. A word lesson that carried over four or more weeks ago and is due for a fresh check.
3. Story questions below the threshold.
4. A practice activity below the threshold.
5. Five or more saved words still marked for practice.
6. A first story, when nothing is saved yet.
7. Otherwise, keep the daily reading going.

## Listening never chooses

Words from reading out loud come from what the device heard, and it can mishear a quiet voice, an accent or a home language. So they are listed apart, called words to visit again, and never called mistakes. **They never choose the next step.** A reader whose only saved work is a list of heard words is treated as a reader with nothing saved yet.

A test runs 300 made-up listening histories against five saved-work histories. In every one, the next step, the story questions, the practice skills, the word lessons and the saved words come out the same as with no listening at all. The existing guard in `tests/practice-words.test.ts` still shows these words change no score, plan, garden, group or export.

## Checks

`tests/instructional-profile.test.ts` covers pattern matching, an empty reader, grouping across sessions, the order above, the two-window question tally, one reader's records only, and that the inputs are left untouched.

## Not built yet

- Skill tags on story questions, so missed questions can be grouped by skill.
- Fluency and accuracy. These wait on validated scoring.
- A record of which support helped, and the reader's learning preferences.
- Using the profile to choose the daily session and to print a weekly packet.
