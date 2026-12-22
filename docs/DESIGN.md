# Sprout Reading v0.3 — design and navigation

Updated December 13, 2026.

## Direction

An editorial reading app for elementary children: expressive storybook illustrations, book-inspired headings, readable system text, an almost-white canvas, and a restrained evergreen palette. The content supplies the personality. Screen structure gives the child an obvious next action.

The sixty original multicultural stories and their sixty distinct illustrations remain in the catalog. This revision changes their presentation, navigation, and surrounding controls.

## The four primary destinations

| Destination | Primary purpose | Supporting actions |
| --- | --- | --- |
| Today | Start or resume a story | See the reason for the suggestion, discover more stories in the selected group, explore regional collections, open a short skill practice |
| Library | Find a story | Search all passages, use favorite/unread shelves, choose a practice group, filter genre or region, browse twelve covers per page |
| Practice | Choose a skill | Word families, Sentence studio, Word detective, and the saved-word collection |
| Progress | Understand completed practice | Reading time, seven-day activity, milestones, completed-story history, and access to grown-up reports |

Saved words have their own screen inside Practice and a secondary entry in the desktop sidebar. Favorites are immediately visible as a Library shelf and a desktop collection shortcut.

The primary navigation stays visible on ordinary screens. Entering a story or a skill activity opens a focused screen. Leaving a story returns to the originating destination, including Library or Progress. Leaving a skill activity returns to its activity picker; the completed activity also offers a return to reading.

A reader change clears an outstanding suggested-activity request, so one reader's previously opened practice does not reopen for another.

## Layout decisions

### Today

A single illustrated story leads the screen. Its cover fills the feature, with a dark overlay behind real text and an obvious reading action. The feature uses an intrinsic text layout with a minimum height, so long authored titles and larger text can expand the feature. The illustration and overlay follow its measured height.

The explanation for the recommendation is available through “Why this story?” On wide layouts, daily reading rhythm and a practice suggestion sit alongside the feature. On phones, daily progress is a compact row, the bookshelf appears sooner, and the practice suggestion follows the discovery sections.

### Library

An open bookshelf replaces the old large bordered cards. Individual covers use a restrained shadow, a small favorite control, a serif title, and concise reading metadata. The phone layout has two columns; available content width determines three or four columns on larger screens.

Search, shelf choice, and reading-group controls form a clear hierarchy. Genre and region live in an expandable filter area. Search and filters still apply to the full catalog, even when only twelve results are displayed.

### Reader

The reading screen uses a slim progress header, generous passage spacing, and a stable bottom control area. Wider screens can show an illustration/text spread; smaller screens use a compact first-page opening. A word remains tappable for help.

Reader preferences continue to control passage font, font size, line spacing, letter spacing, page theme, narration speed, and sentence focus. The new serif interface headings do not override those passage settings.

Questions share one answer surface. Feedback explains the answer and presents an exact supporting passage as a readable quotation. Pause and result states follow the same hierarchy.

### Practice and saved words

Three activity rows introduce distinct skills with small live-text letter illustrations. Each activity begins with its existing worked example. Questions show actual progress, and results retain first-attempt scoring.

Saved words use a dictionary-like presentation. The word heading can shrink and wrap beside the fixed sound action. The word sheet separates pronunciation, definition, and reading hint.

### Progress and grown-up controls

Progress uses open statistics, one seven-day chart, a simple weekly summary, and divided milestone/history rows. It does not invent progress for an empty account.

The grown-up area uses grouped forms and subtle dividers. The PIN dialog and passage editor follow the same typography and spacing system. Existing PIN, CSV, profile, preference, validation, and custom-story behavior remains.

## Shared visual system

- Deep evergreen: #173F35
- Main ink: #182E29
- Main canvas: #F6F7F5
- White surfaces: #FFFFFF
- Dividers: #DFE5DE
- Secondary text: #63716B
- Accent gold: #D8B76A
- Serif interface headings: Georgia on iOS/web, system serif on Android
- Body and controls: system UI font
- Main button height: at least 50 points
- Regular text: generally 16 points or larger; compact metadata uses 13–14
- Panels: restrained 12–18 point corners; the illustrated feature uses 20
- Interaction: press feedback, explicit selected states, labeled controls, visible web keyboard focus

The desktop sidebar scrolls in short windows. The profile name can shrink inside the header. Illustrations remain decorative for accessibility, while titles and actions are live accessible text.

## Implementation

Shared typography, color, and controls are in src/ui.tsx. Feature, book, shelf, and rhythm components are in src/Premium.tsx. App.tsx owns navigation and data wiring. ReaderScreen, PracticeScreen, word/comfort sheets, and adult forms retain their separate responsibilities.

The device preview at /phone.html embeds the real app at 390, 430, or 768 pixels. Its outer device frame scales to fit the viewer; it is not a native device test.

## Verification boundary

See VERIFICATION.md for checks performed on this revision. Earlier v0.2 browser checks are retained separately in VERIFICATION-V0.2.md. The existing browser URL-policy restriction prevented a new visual browser review; source/build checks do not establish pixel-level layout or physical-device performance.
