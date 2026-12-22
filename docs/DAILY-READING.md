# Daily reading

Choose **Start Reading**, then **Start my reading** on Today. The routine uses the reader’s word lesson and bookmark. Without saved work, it offers the next word lesson and suggested story. The library and practice activities stay open to everyone.

## What a family can expect

1. **Word.** Build and spell a word, then answer a question about a short passage. The matching paper activity stays paired with this lesson even when another word becomes due.
2. **Story.** Read together. A grown-up can set 5, 10, 15 or 20 minutes under **Practice preferences → Daily routine**. The default is 10. Word time and new reading time count together. Listening to playback, taking a break, answering story questions and leaving the app in the background pause the clock. The goal for finished stories is tracked separately.
3. **Paper.** A partner says the new word aloud and chooses **Hide word**. Write the word, read it together and choose **Show word** to compare. Use any paper or the worksheet’s empty boxes. On the web, select only the indicated page in the PDF print dialog. A native build with printing support opens the single worksheet.
4. **We did it** adds one garden step. It records participation only. It leaves scores, adult observations and the reading group unchanged. Calmer practice hides the garden.

The time limit is a guide. A child can finish early or finish the page at their own pace. At the limit, the next forward page turn saves the next unread page and opens Paper. At the end of the book the last page remains bookmarked so questions are available later. During Word, the next unfinished part is saved. There is no countdown or automatic page turn.

## Shared-device checks

- Close a partly built word. Switch readers and come back. Check the tiles and time for each reader. Repeat during a story, using sentence focus, with a bookmark from an earlier visit.
- Pause close to the time limit, open a word definition or play audio. Return and finish the page. Check that the bookmark points to the next page and no story score was added.
- Close Paper and return to Today. Reopen Paper and press **We did it** twice quickly. Confirm that there is only one new garden step for that reader. The finish screen offers **Keep exploring**.
- Reopen the app. Expect a new routine with a fresh clock. Check the saved work, bookmarks, minutes preference and garden count. The routine itself lives only in memory.
- Repeat without microphone permission, a printer or network access. Check keyboard navigation, assistive technology, large text and reduced motion.

## Worksheet maintenance

The first 15 pages of the existing home pack match the original lesson order. Later pages are guides. Native builds use one-page copies to keep a family from printing the whole pack accidentally. When the pack changes, verify every lesson title, model word and writing space before updating the allowed range. Regenerate the current set with Poppler from the project root.

```sh
pdfseparate -f 1 -l 15 public/Sprout-Reading-at-home.pdf assets/paper/lesson-%d.pdf
```

Keep the literal asset references in `src/print-lesson.ts` in the same order. Run the tests, export both mobile bundles and check the native print preview on each platform. A new native binary is needed to include `expo-print`.
