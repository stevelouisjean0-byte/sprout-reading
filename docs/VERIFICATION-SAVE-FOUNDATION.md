# Task 1 · Save compatibility and browser checks

Based on `integration/sprout-v9` at `d425d4e`. Checked on December 22, 2026 with Node 24.24.0.

## Release order

Keep the current storage key and schema. Existing readers have no session length or new paper checks until a later feature explicitly saves them. The original 15 lessons and worksheet order stay in place. Release this version before enabling any screen that writes the new fields or activity. Once those writes are enabled, rolling back to an earlier validator can block saves or discard new data.

The imported helpers for future sessions, paper checks, groups, reader IDs, decoding and draft lessons have no new screens. The 28-day paper review interval is a design choice. The lesson drafts still need educator and audio review. No database, accounts, payments, new recording or web cache were enabled.

## Checks completed

- Clean install, TypeScript and 126 Node tests passed. The unmodified branch had 103 passing tests. Applying both starter patches and copying the supplied app files brought the count to 113.
- Web, iOS and Android Expo exports succeeded. Both native exports included all 224 MP3 tracks.
- The exported HTML linked the manifest, its two PNG icons and the generated JavaScript. Chromium reported no manifest or installability errors on localhost. The web app still needs an internet connection.
- Chromium and WebKit on Linux displayed the welcome screen at 390 × 844, 820 × 1180, 1366 × 768 and 1920 × 1080. Also tested a 320 × 568 phone, 844 × 390 landscape phone and 1024 × 768 tablet. The film advanced on portrait screens. Landscape, reduced motion and blocked video showed the still artwork.
- Tab and Enter opened the Library. At simulated 130% text, the welcome buttons remained reachable. This simulation enlarged browser text and line heights.
- A synthetic two-reader version 9 save opened unchanged. Adding a favorite for one reader preserved the other reader's data through reload. Damaged JSON remained untouched. Read-only storage and silently dropped writes showed the browser warning.
- Both engines completed all five pages and three questions in *A Light on the Path* with and without storage access. No narration, microphone, account or external requests were needed. With storage, exactly one completion survived reload. Without storage, the child could still finish in memory.
- In a separate playback run, the welcome and story tracks loaded with HTTP 200. Highlighting advanced one word at a time. The browser test samples the displayed color to catch overlap during CSS transitions.

[Phone screenshot](screenshots/welcome-390x844.jpg) · [Desktop screenshot](screenshots/welcome-1366x768.jpg)

## Repeat the browser checks

Run `npm run build` and serve `dist` from the root of a local server. For example, use `python3 -m http.server 8081 --bind 127.0.0.1 --directory dist`. With Playwright and its browser binaries available to Node, run these optional checks from the app directory.

```sh
node tests/check-web.cjs http://127.0.0.1:8081/
BROWSER=webkit node tests/check-web.cjs http://127.0.0.1:8081/
```

The script checks five viewport sizes, playback, reduced motion, blocked storage, video fallback, highlighting and a page turn. Set `BROWSER_PATH` only to use a specific browser executable. The script runs in temporary browser contexts and needs no student data.

## Still needed before release

- On a fresh signed iPhone build, upgrade over an existing test install. Confirm the two readers, bookmark, paper note and favorites survive. Use invented nicknames.
- With the microphone off, play a page and a sentence through the speaker, toggle silent mode, then switch to Bluetooth. Seek to a word, background the app and return. Check for overlapping sound.
- Try VoiceOver, large text, Reduce Motion and the grown-up PIN. Confirm that closing the PIN screen returns to the same sentence.
- From the actual Cloudflare preview, check Safari on a Mac and iPad. Try the welcome film, still fallback, narration, seeking and reload. Confirm installation and saved progress on a Chromebook and repeat the reading flow on Android.
- Review the shoe markings on the trio art, welcome film and *Water for the Little Plant* cover before any public release.

Full device checks are in [Device review](DEVICE-REVIEW.md) and [Narration verification](VERIFICATION-NARRATION.md).
