# Reader upgrade

Ten additions requested on December 23, 2026, each in its own pull request. Every section says what Sprout already had, what changed and what still needs a person or a phone.

## 1. Library shelves

**Already here:** All stories, Favorites and Unread tabs, and a check mark on finished covers.
**Enhanced:** the tabs are now All, Read, Unread and Favorites. Tab widths follow their labels, so nothing is cut off at 320 pixels. With very large text the tabs use a second row.
**New:** the Read shelf, newest finished story first, and a message for each empty shelf.

A story is read when its questions are finished, using the reader's saved story records. A bookmark alone does not count. Each reader has their own shelves. The logic is in `src/shelves.ts`.

[Phone](screenshots/library-read-390.jpg) · [Desktop size](screenshots/library-read-1366.jpg)
