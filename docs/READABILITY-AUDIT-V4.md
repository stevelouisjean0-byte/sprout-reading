# Sprout Reading · Private preview 4

## What to try first

Open **Today** and start a story. Tap **Aa**, turn on **One sentence at a time**, then return to the story. Advance two sentences, close the story and choose **Keep reading**. The same sentence should be on screen. Try a word, then answer one question incorrectly. You should see the correct answer, an explanation and the story clue.

The audit covers the existing child and grown-up flows from preview 3. It preserves the story content, question bank, four navigation tabs, practice activities, local profiles and saved progress format. The app stores data on the current device and browser. Use the same browser profile when checking an existing bookmark.

## Findings and changes

| Area | Problem | Change in this preview |
|---|---|---|
| Reading · high | The sentence and page controls could skip the rest of a page. Reopening returned to the start of the page. | A single forward action moves through sentences in order. Back from a page’s first sentence returns to the previous page’s last sentence. Questions open after the final sentence. Focused bookmarks now save the sentence, and older page-only saves still load. |
| Quiz · high | A child might only see the next button after a wrong answer. | Scroll to feedback, label the selected and correct choices, repeat the correct answer beside the evidence and keep the story clue audible. |
| Storage · high | A pasted story with over 100 pages could pass the editor and prevent future saves. A storage problem could still show a saved-place message. | Check the same limits before accepting a draft. Preserve the draft on validation failure, confirm discards and surface saving problems inside the reader. |
| Today | Several headings competed with the story on a short screen. | Shorter greeting, smaller phone artwork, clear saved page and daily goal wording. |
| Library | Some level choices required a hidden sideways swipe. Active filters could leave another reader with an empty shelf. | Wrap the levels. Show active place and genre with a reset action. Match words in titles, topics, passages and places in any order. Clear the filters on profile change. |
| Word help | Repeated words could lack useful context. The save button became a dead end with a different name for Saved words. | Give the sentence for the precise occurrence of a word without a prepared definition. Preserve curated definitions. Use the reader’s text and color settings. Show a save confirmation and Done. |
| Practice | A clue could be separated from the answer. | Shorten instructions and put the answer in the feedback for missed items. Include the answer in spoken explanations. |
| Progress | Short sessions could be shown as zero or rounded up to a full goal. | Show less than a minute for brief sessions, count completed minutes toward the display, and show minutes and seconds in history. Daily totals use finished story lessons. |
| Accessibility | Inconsistent contrast, clipped titles, small controls and color-dependent feedback reduced clarity. | Darker secondary text, wrapping shelf labels and titles, larger clear button, sentence-aware progress announcements and explicit answer labels. |

## Reading load

| Level | Stories | Pages | Sentences | Words per story | Median words per sentence | Longest sentence |
|---|---:|---:|---:|---:|---:|---:|
| Starting | 20 | 82 | 243 | 72–89 | 7 | 15 |
| Growing | 20 | 98 | 313 | 117–174 | 10 | 24 |
| Stretching | 20 | 117 | 436 | 174–255 | 11 | 29 |

English sentence segmentation and word counts describe length only. Grade suitability and comprehension need a reader or educator. Try **The Red Kite**, **The Great Paper-Plane Test** and **The Long Way Home** at the largest size. Each contains the longest sentence in its level. Observe whether the reader can follow the line breaks and find the next action.

## Evidence and limits

- The baseline passed 39 tests. The revised suite passed 47 of 47 with eight new regression tests. All 297 pages retained their text, and 992 sentence positions were checked for ordering, backward movement and quiz timing. Content checks covered 180 questions with evidence, 240 vocabulary entries and 60 covers. These checks validate structure and references. They cannot establish instructional quality.
- Headless React interaction checks covered a story, pause, saved place after remount, word help, mixed quiz results, favorite, filter reset, PIN setup and unlock, profile separation, draft retention, reset cancellation, CSV content, unreadable data and failed writes. All 45 practice items completed in nine activities across three reading levels. Device APIs, speech, storage and layout hosts were simulated. Width inputs of 320, 390, 768 and 1280 exercised component behavior only.
- 33 selected reader text/background pairs across Paper, Cream and Night met 4.5 to 1, with a minimum of 5.36 to 1. This check covers solid colors. It excludes captions on images, focus order and screen-reader behavior.
- TypeScript, production web, iOS and Android bundle exports passed. The shared browser relay timed out. No interactive browser walkthrough, native installation, real microphone, speech output or physical-device accessibility pass was completed.

## Phone review still needed

1. Check Today, the book grid and all filters at the smallest phone width and large system text. Rotate once. Confirm the bottom controls remain reachable.
2. Try Paper, Cream and Night. With VoiceOver, check word help, navigation order, question labels, the feedback announcement and the return from a modal.
3. Try Read to me and an adult-approved microphone session. Deny microphone access once and verify that reading and narration can continue. Check pause and resume after backgrounding.
4. Use a test reader to finish a story and revisit Progress after closing the browser. Verify the time and finished story. Check CSV download only with test data. Avoid resetting any real profile.
