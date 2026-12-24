# Sprout Reading website

The marketing site for Sprout Reading, built for https://sproutreadingai.com. It is plain HTML, CSS
and JavaScript: no build step, no framework, no cookies, no analytics, and no requests to other
companies. Fonts, pictures, the story narration and the welcome film are all in this folder.

**Status: live at https://sproutreadingai.com as a pre-launch site.** The app itself has not been
released, and the site says so. The open items are listed under "Open items" at the end of this file.

## Pages

| File | What it is |
| --- | --- |
| `index.html` | Home page: what's ready, stories, sample story, practice, garden, grown-ups, browser version, privacy, questions |
| `privacy.html` | Privacy policy. **Draft.** It carries a visible draft notice and a "Still to be completed" list |
| `support.html` | Help for families trying a test build |
| `404.html` | Shown for any address that does not exist |
| `_headers` | Cloudflare Pages response headers, including the content security policy |
| `downloads/Sprout-Reading-at-home.pdf` | The free printable pages linked from the home page |

## What the site says, and why

The app has not been released. The site therefore separates two things and labels each section:

| Label on the site | What it means | Checked against |
| --- | --- | --- |
| **In the current test build** | Merged into the app's `main` branch (version 0.3) | `main` at `c85688b` |
| **Next version · in review** | Built in pull request #6 but not merged | `integration/sprout-v9` at `d425d4e` |

Anything that is in neither branch is left off the site. That is why the site no longer mentions
word help in other languages, per-child listening modes, a fluency estimate, age and grade guidance,
Lexile measures or a family plan screen.

Numbers used on the site:

| | Current test build | Next version |
| --- | --- | --- |
| Stories | 60 (20 Starting, 20 Growing, 20 Stretching) | 61 (21, 20, 20) |
| Story questions | 180 | 183 |
| Word explanations | 240 | 244 |
| Starting word range | 72 to 89 | 72 to 113 |
| Read to me | The device's text-to-speech voice | Recorded narration |

When pull request #6 is merged, move the "Next version" items into the current list, change the
numbers above in `index.html`, and remove the labels that no longer apply.

The site gives no fiction and nonfiction counts on purpose. The app's documents say 43 fiction and
17 nonfiction (44 and 17 in the next version), but the app's own story data gives 44 and 16 (45 and
16). Settle that in the app first.

## Price

The planned price is $6.99 a month. The site says so in one answer under "Good things to know" and
in one line of the privacy draft, and both say that nothing can be bought yet. No branch of the app
contains purchases, a plan screen or billing. Do not add a buy button, a trial offer or a plan page
until billing exists and has been tested.

## Settings to fill in

Open `assets/js/config.js`. It has three lines:

```js
window.SPROUT_SITE = {
  appStoreUrl: "",
  webAppUrl: "",
  supportEmail: ""
};
```

1. **`appStoreUrl`**: leave it empty until the app is on the App Store. Filling it in changes the
   wording to "Now on iPhone and iPad" and shows "Get the app" buttons.
2. **`webAppUrl`**: leave it empty until the browser version is open to the public. Filling it in
   shows "Read online" buttons.
3. **`supportEmail`**: the intended address is `support@sproutreadingai.com`. It has not been
   confirmed as working. Send a test message first. When it arrives, paste the address between the
   quotes and the Support and Privacy pages will show it.

Filling in the first two changes what the site claims. Read the whole home page again before
publishing with either one set, because the status labels and several answers assume the app is
still in testing.

## The privacy draft

`privacy.html` describes what the app's code does on `main`, and says where the next version
differs. It makes no statement that the app meets any law. Its "Still to be completed" list names
what is missing: the publisher's legal name and contact details, a working contact address, a legal
review that covers children's privacy, the hosting service and its records, the Android backup
decision, how each platform's speech services handle audio and text, payment handling, and the
effective date. Keep the draft notice until every item is done.

## Preview and test on your computer

The pages link to each other with addresses such as `/privacy`, the way Cloudflare serves them, so
opening `index.html` by double-clicking will not follow those links. Use Cloudflare's local
emulator instead. It serves the folder the way Cloudflare Pages does and needs no Cloudflare login:

```bash
npx wrangler pages dev website --port 8791
```

Then open http://127.0.0.1:8791.

## How it is hosted

The site is served by Cloudflare Pages from a project named `sproutreading`. It answers at
https://sproutreadingai.com, https://www.sproutreadingai.com and https://sproutreading.pages.dev.
It was published on December 22, 2026 by direct upload to Cloudflare, not from GitHub.

**That project is not connected to this repository.** GitHub shows no deployments or build checks,
so pushing here does not change the live site. To publish a change:

1. Make and test the change in this folder.
2. Pack everything in this folder except `README.md` into a ZIP, with the files at the top level
   of the archive (not inside a `website` folder).
3. In Cloudflare, open **Workers & Pages**, then `sproutreading`, then **Create deployment**, and
   upload the ZIP.
4. Open the live site and check the pages, a wrong address, and the sample story's sound.

Cloudflare does not let a project made by direct upload be switched to GitHub later. To have GitHub
publish the site automatically, create a second Pages project connected to this repository with
the settings below, check its preview address, and then move the two domains to it.

| Setting | Value |
| --- | --- |
| Production branch | the branch that holds this folder (`website` today, `main` after pull request #7 merges) |
| Root directory | leave empty (the repository itself) |
| Build command | `exit 0` |
| Build output directory | `website` |
| Environment variable | `SKIP_DEPENDENCY_INSTALL` = `1`, so Cloudflare does not install the app's packages |
| Preview deployments | off, or limited to the website branch, so app branches are not built |

These GitHub settings have not been run on a real Cloudflare account yet.

Things in this folder that exist because of how Cloudflare serves files:

- **`404.html`**: without it, Cloudflare answers every wrong address with the home page.
- **Sound and video**: Cloudflare sends the whole file even when a browser asks for one part of it.
  So `assets/js/site.js` loads the narration (0.6 MB) and the welcome film (0.8 MB) completely and
  plays them from memory. Keep any sound or video added later small.
- **Page addresses**: Cloudflare drops `.html`, so the pages live at `/privacy` and `/support`.
- **`_headers`**: sets a content security policy that allows only this site's own files, and turns
  off microphone, camera, location and payment features for the pages.

Two Cloudflare features would make statements on the site untrue. **Web Analytics** adds a script
to every page, and **Bot Fight Mode** can set a cookie. The footer says the site has no tracking
scripts, and the privacy draft says the pages set no cookies. Leave both features off, or change
that wording first. On December 22 the session that published the site reported that Web Analytics
was adding its script to the live pages. Confirm that it has been turned off.

## The site's address

`https://sproutreadingai.com` is written into the top of `index.html`, `privacy.html` and
`support.html` (the `canonical`, `og:url`, `og:image` and `twitter:image` lines), and into
`robots.txt` and `sitemap.xml`. If the domain changes, search this folder for `sproutreadingai.com`.

## Where the content comes from

- The sample story is *Water for the Little Plant* from the next version. The recording is the
  app's own file, and the word timings, questions and word explanations in
  `assets/js/demo-data.js` match the app's data.
- The five phone screens, the two practice screens and the browser screenshot are captures of the
  next version. The site says so beside them.
- Milo is a boy, Luna is a girl and Bibi is a bluebird. Keep them that way in any new wording or
  picture descriptions.
- The story pack on the `story-pack/social-emotional` branch is not part of the app or this site.
  Its own notes say it must not be merged until Steve approves it.

## Open items

1. Pull requests #6 (next version) and #7 (this website) are open and unmerged. When #6 merges,
   update the labels and numbers as described above.
2. The privacy draft's "Still to be completed" list is open, and the draft has not had a legal review.
3. The support address has not been confirmed as working, so no contact address is shown.
4. Before publishing, the site was tested only in Chrome on a computer. It has not been tested on
   a real iPhone, iPad, Mac with Safari, Chromebook or Android device.
5. The reading-page screenshot shows "Florida Grade 1" and three standards codes for one story.
   Confirm that claim is intended and reviewed, or replace the screenshot.
6. Confirm Cloudflare Web Analytics and Bot Fight Mode are off for the domain (see above).

## Editing the look

Colors, type and spacing are variables at the top of `assets/css/site.css` and match the app's
design system (`docs/DESIGN.md`). Fredoka and Nunito are self-hosted under the SIL Open Font
License; the license files sit beside the fonts.
