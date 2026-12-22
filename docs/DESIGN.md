# Sprout Reading — design and navigation

Updated December 21, 2026. This revision is an interface refresh on top of the v0.3 structure.

## Direction

A warm storybook garden for elementary readers. The interface takes its colors from the mascot and the story covers: leaf green, sunny yellow, terracotta, and a cream page. Rounded type, raised buttons that press down, and color-coded cards make each next step obvious to a child. The earlier editorial look (thin serif headings, gray canvas, hairline dividers) read as an adult reading app next to the animated-storybook artwork.

Navigation, screen structure, wording, reading settings, data, and every accessibility label are unchanged from v0.3. The sixty stories and their illustrations are untouched.

## The four primary destinations

| Destination | Primary purpose | Supporting actions |
| --- | --- | --- |
| Today | Start or resume a story | See the reason for the suggestion, check today's reading goal and streak, discover more stories in the selected group, explore regional collections, open a short skill practice |
| Library | Find a story | Search all passages, use favorite/unread shelves, choose a practice group, filter genre or region, browse twelve covers per page |
| Practice | Choose a skill | Four star games, Word families, Sentence studio, Word detective, and the saved-word collection |
| Progress | Understand completed practice | Reading time, seven-day activity, milestones, completed-story history, and access to grown-up reports |

Saved words have their own screen inside Practice and a secondary entry in the desktop sidebar. Favorites are a Library shelf and a desktop collection shortcut.

The primary navigation stays visible on ordinary screens. Entering a story or a skill activity opens a focused screen. Leaving a story returns to the originating destination. Leaving a skill activity returns to its activity picker.

## Layout decisions

### App frame

Phones and tablets use a floating, rounded tab bar. The active tab is a mint pill with a two-tone icon. Wide screens keep the left sidebar, now with pill-shaped rows and the mascot above the grown-up link. The header shows the logo with a rounded wordmark and the reader's profile pill.

### Today

The mascot greets the reader beside the heading. One illustrated story leads the screen with a yellow "Today's story" or "Keep going" tag and a large yellow reading button, the only yellow button on the screen. The favorite heart sits in the top corner of the cover.

Below it, one card holds today's goal ring, the seven-day check row, and the streak. The same card is used at every width. On wide layouts it sits beside the feature with the practice suggestion. On phones it follows the feature, then the bookshelf, the regional collections, and the practice suggestion.

### Library

Covers have rounded corners and a soft shadow, with the heart in the top corner and a green "Read" tag on finished stories. Each title carries a colored dot for its reading group: green for Starting, amber for Growing, coral for Stretching. The same dots appear on the group filter chips.

Shelf choice is a segmented control. Search, shelf, and reading group still form the hierarchy, and genre and region stay in the expandable filter panel.

### Reader

The reading screen keeps the progress header, generous passage spacing, and the bottom control area. The progress bar is thicker, controls are raised buttons, and the "tap any word" hint is a tinted strip with the timer.

Reader preferences still control passage font, size, line spacing, letter spacing, page theme, narration speed, and sentence focus. The interface font never replaces the passage font. Paper, cream, and night themes were retuned to the new palette and each defines its own button colors.

Questions are separate answer cards with lettered badges. Feedback explains the answer in a tinted panel with the supporting passage as a quotation. The result screen shows one star per question answered correctly on the first try.

### Practice, games, and saved words

Game tiles keep one color per game (mint, yellow, sky, coral) with the game mark on a white badge, the star count, and a Play pill. Reading skills are cards with a colored mark for each skill. Activities use a rounded progress bar, raised word tiles, and tinted feedback panels: mint for a correct first try, yellow when the clue is reviewed.

Saved words are cards with a round sound button and a "You know this" tag.

### Progress and grown-up controls

Progress opens with three colored stat tiles. The weekly chart draws a full-height track for every day, so an empty week still looks intentional. Milestones are a grid of medals: yellow when earned, locked otherwise. History rows are cards with the cover and a score tag. Progress does not invent results for an empty account.

The grown-up area, PIN dialog, and passage editor use the same type, color, and control system with calmer layouts. PIN, CSV, profile, preference, validation, and custom-story behavior are unchanged.

## Shared visual system

### Color

| Token | Value | Use |
| --- | --- | --- |
| ink | #1C2B24 | Main text |
| muted | #55645B | Secondary text |
| green | #1B7850 | Primary buttons, links, active states |
| greenDark | #145A3D | Button edge, dark cards, text on mint |
| mint / mintDeep | #DDF3E5 / #B5E2C6 | Green tint surfaces |
| paper / sand | #FBF6EB / #F4ECDB | Canvas, inset tracks |
| line / lineDark | #E9E0CE / #D6CAB2 | Borders, secondary button edge |
| sun / sunDark / sunTint / sunInk | #FFC94A / #DB9A0B / #FFF0C7 / #5C3D00 | Story call to action, stars, rewards |
| coral / coralTint / coralInk | #E8623D / #FDE4DA / #96391B | Favorites, Stretching group, notices |
| sky / skyTint / skyInk | #4B9FE1 / #DFEEFB / #1F4F85 | Third accent for tiles |

Contrast ratios for text pairs, computed with the WCAG 2 formula. Normal text needs 4.5 or more.

| Pair | Ratio |
| --- | --- |
| ink on paper | 13.7 |
| muted on paper / white / sand | 5.8 / 6.3 / 5.3 |
| green on paper / white / mint / sand | 5.1 / 5.5 / 4.7 / 4.6 |
| white on green / greenDark | 5.5 / 8.2 |
| greenDark on mint | 7.0 |
| sunInk on sun / sunTint | 6.5 / 8.7 |
| coralInk on coralTint | 6.0 |
| skyInk on skyTint | 7.1 |
| Reader paper: accent on soft, muted on canvas | 4.7, 5.9 |
| Reader cream: accent on soft, muted on canvas | 4.9, 6.0 |
| Reader night: accent on soft, muted on canvas | 7.3, 9.3 |

The white heart on coral is 3.4, which meets the 3.0 requirement for icons and is not used for text.

### Type

- Headings, buttons, and numbers: Fredoka (Medium and SemiBold).
- Body and labels: Nunito (SemiBold, Bold, ExtraBold).
- Story passages: the reader's chosen passage font (Georgia or the system sans), unchanged.
- Regular text is 15 points or larger. Compact metadata uses 13 to 14.

Both families are licensed under the SIL Open Font License. The five font files and both license texts are in `assets/fonts`.

### Shape and interaction

- Radii: 12, 16, 22, and 28, plus full pills for chips and tags.
- Primary and secondary buttons have a 4-point bottom edge and move down 2 points when pressed. Main button height is 52 points; compact buttons are 44.
- Cards are white on the cream canvas with a 1-point warm border and a soft shadow.
- Touch targets stay at 44 points or larger. Selected states use color plus weight or an icon, never color alone.
- The web build adds a short transition to press feedback and turns it off when reduced motion is requested. Web keyboard focus has a visible outline.

Illustrations and the mascot remain decorative for accessibility. Titles and actions are live accessible text.

## Implementation

Shared color, type, and controls are in `src/ui.tsx`. Feature, book, shelf, and rhythm components are in `src/Premium.tsx`. `App.tsx` owns navigation and data wiring. ReaderScreen, PracticeScreen, LearningGames, the word and comfort sheets, and the adult forms keep their separate responsibilities.

Two rules keep type consistent:

1. Import `Text` from `src/ui.tsx`, never from `react-native`. It picks the correct font file for `F.ui` or `F.display` plus a `fontWeight`, gives unstyled text the interface font, and leaves any other family (the passage font) alone.
2. Fonts load in `App.tsx` with `expo-font`. If the files have not loaded within four seconds, or fail, the app opens with system fonts and keeps them for that session.

Reader themes are defined in `readerPalette` in `src/ReadingComfortSheet.tsx`. Each theme supplies `accent` and `lip` for its raised buttons.

The device preview at `/phone.html` embeds the real app at 390, 430, or 768 pixels. Its outer device frame scales to fit the viewer; it is not a native device test.

## Verification boundary

See [VERIFICATION-UI-REFRESH.md](VERIFICATION-UI-REFRESH.md) for the checks performed on this revision. [VERIFICATION.md](VERIFICATION.md) and [VERIFICATION-V0.2.md](VERIFICATION-V0.2.md) record earlier revisions. Browser checks do not establish physical-device rendering or performance.
