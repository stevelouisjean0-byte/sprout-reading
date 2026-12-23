# Reader upgrade

Ten additions requested on December 23, 2026, each in its own pull request. Every section says what Sprout already had, what changed and what still needs a person or a phone.

## 1. Library shelves

**Already here:** All stories, Favorites and Unread tabs, and a check mark on finished covers.
**Enhanced:** the tabs are now All, Read, Unread and Favorites. Tab widths follow their labels, so nothing is cut off at 320 pixels. With very large text the tabs use a second row.
**New:** the Read shelf, newest finished story first, and a message for each empty shelf.

A story is read when its questions are finished, using the reader's saved story records. A bookmark alone does not count. Each reader has their own shelves. The logic is in `src/shelves.ts`.

[Phone](screenshots/library-read-390.jpg) · [Desktop size](screenshots/library-read-1366.jpg)

## 2. Stories without internet

**Already here on iPhone and Android:** every story, picture and recording ships inside the app. All 61 stories already work without internet, so there is nothing to download and no badge. Family settings now says so.
**New in the browser version:** a download button on each cover, a green check once a story is ready, an offline notice in the Library, and a list in Family settings with sizes, **Remove** and **Remove all downloads**.

One download holds the cover, the narration and the recorded questions, about 2 MB. Words in a downloaded story play from its own narration. Stories that are not downloaded can still be read without their picture and sound.

**The helper script.** A browser needs a small script, `public/sw.js`, to open a web page without a connection. The original handoff said not to add one yet, because a stale copy could hold a family on an old version. These safeguards address that:

- It is installed only when a family downloads a first story, and removed with the last one or by a device reset.
- While there is a connection, the newest version always opens.
- When a new version starts, the older saved copy is deleted before anything else, so an old version never meets a newer save. A copy that was cut short is never opened.
- Publishing the two lines at the top of `sw.js` switches it off for everyone.

**Before release:** the website's home page says the browser version needs an internet connection. [Website wording](#website-wording-to-change-before-release) lists this and the other lines. Test on the real Cloudflare address, a managed Chromebook and Safari. Safari can clear a site's saved files after seven days without a visit.

**For the social-emotional story pack:** its 385 MB is too large to build into a phone app. Phone downloads would need a place to host those files, which does not exist yet.

[Library](screenshots/offline-library-390.jpg) · [Manage list](screenshots/offline-manage-390.jpg) · [Offline](screenshots/offline-notice-390.jpg) · [Desktop size](screenshots/offline-library-1366.jpg)

## 3. Recommended for you

**Already here:** Today showed one suggested story with a hidden "Why this story?" link. A low quiz score could send a child back to the same story.
**Enhanced:** the card now says **Recommended for you**, and the reason is always visible. One tap opens the book.
**New:** a reader with a story still open keeps **Keep going** and sees the recommendation in its own card below.

The choice uses three facts, in this order: the reading group a grown-up selected, books the reader has not finished, and hearts. When a group is finished, the book read longest ago returns for another reading. Quiz scores never decide it. "A next step" in the grown-up area still suggests looking back together after missed questions.

The rule is in `src/recommend.ts`.

[Phone](screenshots/recommended-390.jpg) · [With an open story](screenshots/recommended-open-390.jpg) · [Desktop size](screenshots/recommended-1366.jpg)

## 4. Reader and Grown-up switch

**Already here:** a PIN gate in front of settings and data, asked every time.
**Enhanced:** the name button in the header is now a two-sided switch, **Sunny | Grown-up**. The first switch asks for the PIN. After that, one tap changes the view in either direction, including from an open story.
**New:** a **Lock** button in the grown-up area.
**Fixed:** the bottom bar's labels ran into each other with very large text. They now stop growing at 130 percent, as phone tab bars usually do.

The PIN is asked again after any of these:

- ten minutes in the reader's view
- leaving Sprout for another app or browser tab
- **Lock**, the Back button or a tap outside the panel
- a restart, because the session is never saved

A child could tap the switch during those ten minutes. For that reason, deleting all data asks for the PIN again unless the PIN opened the area this time. The rule is in `src/grown-up-session.ts`, and `SWITCH_MINUTES` sets the time limit.

[Phone, reader](screenshots/switch-reader-390.jpg) · [Phone, grown-up](screenshots/switch-grown-up-390.jpg) · [Desktop size](screenshots/switch-grown-up-1366.jpg)

## 5. Stars

**Already here:** the finish screen gave one star for each right answer, and each practice game counted its own stars. Nothing added them up.
**Enhanced:** finishing a story now earns one star, whatever the answers were. The score still appears below it.
**New:** a balance on Today, a "Your stars" list on Progress and a star after the daily session.

| One star for | Counted from |
| --- | --- |
| Each finished story, including a second reading | Saved story records |
| Each finished daily session (word, story, paper) | The paper step that ends it |
| Each different word the reader knows | "I can read it" and "I know this word" |

- **Stars are never removed.** Unmarking a word, deleting a practice word or losing old records leaves the balance alone.
- **Stars open nothing and cost nothing.** A test checks that the balance is only shown.
- Readers who already use Sprout start with the stars their saved work has earned.
- Listening never adds or removes a star. Only the reader's own button marks a word as known.

The rule is in `src/stars.ts`. The saved field was accepted in an earlier change, before anything wrote to it.

**For the owner to decide:** the practice games still give their own stars for first tries, and those stay out of this balance. The Progress card says so.

[Today](screenshots/stars-today-390.jpg) · [Finish](screenshots/stars-finish-390.jpg) · [Progress](screenshots/stars-progress-390.jpg) · [Desktop size](screenshots/stars-today-1366.jpg)

## 6. Milo, Luna and Bibi as coaches

**Already here:** the trio appeared on the welcome screen and Today. Practice screens used the potted plant, and speaker buttons sat in different places with different names.
**Enhanced:** each direction is now a speech bubble from one coach, with one green speaker in the same corner. Finish, break and empty screens show the trio. The plant stays in the garden.
**New:** a portrait of each coach, cropped from the existing Today banner, and `src/CoachBubble.tsx` for new screens to use.

| Coach | Activities |
| --- | --- |
| Milo builds words | ABCs, word families, little books, word lessons |
| Luna reads words in sentences | Sight words, vocabulary builder, sentence studio, my word quiz, words to visit again |
| Bibi counts and finds clues | Counting, count to 20, number patterns, add to 10, word detective, paper |

Sight Words came first. Luna reads the word and its sentence on the learning card, then asks which word is missing.

The speaker plays only recordings with the same words as the bubble. Every question card in the four practice games, the number rounds, my word quiz, sentence studio, word detective and the word lessons has one. **Eleven longer directions have no recording yet** (eight here and three in section 7), so those bubbles show text without a speaker. [Coach lines](COACH-LINES.md) lists them. Once a line is recorded, its speaker appears by itself.

[Sight words](screenshots/coach-sight-390.jpg) · [ABCs](screenshots/coach-abc-390.jpg) · [Counting](screenshots/coach-counting-390.jpg) · [Desktop size](screenshots/coach-sight-1366.jpg)

## 7. Say sight words

**Already here:** the Sight words game, where a child finds the missing word in a sentence. It has no microphone and is unchanged.
**Enhanced:** the grown-up switch from Read With Me is now **Reading out loud**, one choice for both. It starts on. It works in the browser too, where the microphone stays off.
**New:** **Say sight words** on Practice. It shows five large words, one at a time, with a matches counter and a progress bar.

| Moment | What the child sees |
| --- | --- |
| Sprout hears the word | "You read it!" and one more match |
| Sprout cannot confirm it | "I didn’t catch that one." **Try again**, **Hear the word** and **Keep going** have the same size and color |
| Microphone refused, missing or in the browser | "Read the word out loud." with **Hear the word** and **Keep going** |
| The set is finished | A star for all five words, matched or not. A repeated set adds none |

- **No word is ever marked wrong.** Unconfirmed words are not counted, listed, reported or saved.
- **Community pronunciations count,** such as "dis" for *this*, "wif" for *with* and "tree" for *three*. A different common word does not. If the card says *was* and Sprout hears *saw*, it offers the three choices.
- **No recording or speech text is saved.** A finished set keeps its five words and the time.
- Listening happens on the device only, for one word at a time. It stops after about seven quiet seconds.
- There are 38 sets: 12 for Starting, 12 for Growing and 14 for Stretching. Every word has a recording. The first six sets match the Sight words game.

The word lists are in `src/sight-sets.ts` and the listening rule is in `src/sight-aloud.ts`.

**Still needs a phone:** short words are the hardest for any speech service. Try *the*, *of*, *a* and *it* with real children on an iPhone and an Android phone.

[Ready](screenshots/say-ready-390.jpg) · [Three choices](screenshots/say-choices-390.jpg) · [Finished](screenshots/say-finish-390.jpg) · [Without a microphone](screenshots/say-quiet-390.jpg) · [Desktop size](screenshots/say-choices-1366.jpg)

## 8. Grown-up dashboard

**Already here:** a fixed "reading week" summary of the last seven days, a CSV export and Print and Copy for the groups page.
**Enhanced:** the summary now answers for **Today, Yesterday, This week, Last week, This month, Last month** or **Custom** days picked on a small calendar. The Print and Copy tools now serve the report too.
**New:** a bar chart of reading minutes against the daily goal, and **Open report**, one page with the same dates to print or share.

| Shown | Counted from |
| --- | --- |
| Reading minutes, with the daily goal | Active time in finished stories |
| Stories finished | Saved story records |
| Story questions | First tries in finished stories |
| Sight words practiced | Finished Say sight words sets and finished Sight words rounds |
| Patterns used on paper | Worksheet notes a grown-up saved |

- **Nothing comes from listening.** There are no accuracy percentages and no words per minute. A test keeps speech records out of these files.
- The goal is the reader's **Reading goal for finished stories** in Family settings. Word lessons have no saved time, so the daily routine's length would not be a fair comparison.
- Weeks start on Sunday. A week or month still in progress is compared with the matching days before it, never with a whole one.
- One day shows a goal meter, because a chart with one bar says less. Up to 31 days show daily bars. Longer spans show weeks, then months.
- Sprout keeps only the newest worksheet note for each pattern, and the report says so.
- With large text the chart makes room for its labels, and the report's tables become short lists.

The old summary also counted practice rounds and saved words. Those stay in **Skills to practice** and in the reader's own collection.

The date rules and the report text are in `src/reading-report.ts`.

[Summary](screenshots/dashboard-390.jpg) · [Chart](screenshots/dashboard-chart-390.jpg) · [Custom days](screenshots/dashboard-custom-390.jpg) · [Report](screenshots/dashboard-report-390.jpg) · [Desktop size](screenshots/dashboard-1366.jpg)

## 9. The reader's own words

**Already here:** Saved words, the "I know this word" button and My word quiz. Only the four words a story explains could be saved, and the sentence was not kept.
**Enhanced:** word help has a **Save word** button for every word. The quiz now covers words the reader chose.
**New:** press and hold any word while reading. It joins Saved words with its story sentence, and a small line offers **Undo**. Each saved word can also be taken out.

- Holding never stops the narration, the microphone or the page. A short tap still opens word help.
- A word the story explains keeps its reviewed meaning. Any other word shows its sentence instead, because Sprout has no reviewed meaning for it and does not invent one.
- My word quiz asks for the reader's own word with its sentence and a blank. Two words that fit the same sentence are never offered together.
- **Hear the answer** plays the word and its sentence from the story's narration. A family story has no recording, so that button is hidden.
- The first word of a sentence is saved in lowercase, and names keep their capital.
- Taking a word out leaves its star alone.

The two saved fields, `sentence` and `own`, went through types, `validateAppData` and `copyAppData` in the first pull request, before anything wrote to them. The rules are in `src/word-bank.ts`. A test saves and reopens every word in all 61 stories.

[Hold a word](screenshots/words-hold-390.jpg) · [Saved words](screenshots/words-saved-390.jpg) · [Quiz](screenshots/words-quiz-390.jpg) · [Desktop size](screenshots/words-saved-1366.jpg)

## 10. Profile cards

**Already here:** Select reader cards with a name, and one story with a **Florida Grade 1** label. Readers had a reading group but no grade.
**Enhanced:** each card shows the grade and the reading level (Starting, Growing or Stretching). The same line appears under the reader's name on the dashboard and in the report. **Reading group** moved up beside the grade, so both labels are set in one place.
**New:** a grade picker, from Florida Kindergarten to Florida Grade 5, with **Not set** as the default.

- **A grown-up chooses the grade.** Sprout never works it out from reading, and it changes no story, score or suggestion. A shared report says "chosen by a grown-up."
- The child's screens do not show the grade.
- Choosing a reader still needs the grown-up area, as before.

The labels are in `src/reader-profile.ts`. A test checks that they match the labels on stories.

[Cards](screenshots/profile-cards-390.jpg) · [Dashboard](screenshots/profile-parent-390.jpg) · [Desktop size](screenshots/profile-cards-1366.jpg)

## Ready for the App Store

Changes made for Apple's review rules and for the first public version:

- **The microphone button is on every passage.** See [Read With Me](READ-WITH-ME.md) and the [desktop size](screenshots/read-aloud-page-1366.jpg).
- **Privacy policy and help** open from the end of Family settings. Both leave the app, so a grown-up answers a multiplication question first. No other screen opens a web page. [Screenshot](screenshots/privacy-help-390.jpg).
- **The version** at the end of Family settings matches `app.json`. It used to say 0.2.
- **Milo's shoes** carried a mark that looked like a well-known logo in two trio pictures, one story cover and the welcome film. The marks are painted out.

## Website wording to change before release

These pull requests do not touch the website. Its pages describe earlier builds, so these lines need new wording when this work ships.

| Page | What it says now | What will be true |
| --- | --- | --- |
| Home | The browser version needs an internet connection | Stories a family downloads open without one |
| Home, Privacy, Support | One listening switch covers every reader on the device, and speech may be processed online | **Reading out loud** is on for every reader from the first story, with no PIN. The device asks its own microphone question once, and a grown-up can turn it off for one reader. Where a device can recognize speech by itself, nothing is sent away. Only a device that cannot do that keeps **Listen to me**, where speech may be processed online after a grown-up agrees |
| Privacy | The app records only that listening was used | Read With Me also keeps words to visit again, each with its page and a reason. It keeps no audio and no record of what was said |
| Privacy | The list of what the app stores | Add the grade a grown-up chose, stars, finished sight-word sets, words to visit again, the sentence with a saved word, and downloaded stories in a browser |
| Support | Family settings shows the reading week | It shows any dates a grown-up picks, with a report to print or share |

The privacy page is a draft that still needs a legal review. This table is a list of facts for that review, not legal wording.
