# Sprout Reading website

The marketing site for Sprout Reading, built for https://sproutreadingai.com. It is plain HTML, CSS
and JavaScript: no build step, no framework, no cookies, no analytics, and no requests to other
companies. Fonts, pictures, the story narration and the welcome film are all in this folder.

## Pages

| File | What it is |
| --- | --- |
| `index.html` | Home page: stories, read-along demo, practice, garden, grown-ups, ways to read, privacy, questions |
| `privacy.html` | Privacy policy. **Draft.** It carries a visible draft notice until it has been reviewed |
| `support.html` | Help for grown-ups |
| `404.html` | Shown for any address that does not exist |
| `downloads/Sprout-Reading-at-home.pdf` | The free printable pages linked from the home page |

## Settings to fill in

Open `assets/js/config.js`. It has four lines:

```js
window.SPROUT_SITE = {
  appStoreUrl: "",
  webAppUrl: "",
  plansUrl: "",
  supportEmail: ""
};
```

1. **`appStoreUrl`**: leave it empty until the app is on the App Store. While it is empty, the site
   says the app is coming soon. Paste the App Store link (it must start with `https://`)
   and every button switches to "Get the app" and the wording changes to "Now on iPhone and iPad".
2. **`webAppUrl`**: the address of the web version. While it is empty, the site says the web version
   is opening soon. Paste the address (it must start with `https://`) and the "Read online" buttons
   appear in the menu, the opening section, "Ways to read", the closing section and Support.
3. **`plansUrl`**: the page where a grown-up can see plans and pay. Leave it empty until accounts and
   checkout work. While it is empty, no payment link shows anywhere.
4. **`supportEmail`**: the address families should write to. The intended address is
   `support@sproutreadingai.com`. It is **not switched on yet**, because mail for the domain was
   still being set up on December 22, 2026. While the line is empty, the Support and Privacy pages
   say contact details will be added before release. Send a test message to the address first.
   When it arrives, paste the address between the quotes.

## Before the privacy policy is final

`privacy.html` was written from how the app behaves in its code. It has not had a legal review.
When the review is done, update the wording and the "Last updated" date, then delete the one line
in `privacy.html` that starts with `<p class="draft-note"`.

## Preview it on your computer

Double-click `index.html`. Everything works from the file, including the read-along demo.
(`404.html` is the exception: its links start from the site's root, so it only looks right online.)

## Put it online with Cloudflare

Nothing needs to be installed or built. These settings follow Cloudflare's guide for plain HTML
sites; check them against the first preview build, because they have not been run on a real
Cloudflare account yet. In a Cloudflare Pages project connected to this repository:

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Root directory | leave empty (the repository itself) |
| Build command | `exit 0` |
| Build output directory | `website` |
| Environment variable | `SKIP_DEPENDENCY_INSTALL` = `1`, so Cloudflare does not install the app's packages |
| Build watch paths | include `website/*`, so app changes do not rebuild the site |

Then add `sproutreadingai.com` as the project's custom domain, and point `www` to it.

Three things in this folder exist because of how Cloudflare serves files:

- **`404.html`**: without it, Cloudflare answers every wrong address with the home page. Its links
  start with `/`, so the site must be served from the top of the domain, not from a subfolder.
- **Sound and video**: Cloudflare sends the whole file even when a browser asks for one part of it.
  Safari will not play media from a host that does that, and other browsers cannot skip ahead. So
  `assets/js/site.js` loads the narration (0.3 MB) and the welcome film (0.8 MB) completely and
  plays them from memory. Keep any sound or video added later small, or host it somewhere that
  supports partial requests.
- **Page addresses**: Cloudflare drops `.html` from addresses, so the pages live at `/privacy` and
  `/support`. The links inside the site keep `.html` so the folder also works from a file; Cloudflare
  redirects them.

## The site's address

`https://sproutreadingai.com` is written into the top of `index.html`, `privacy.html` and
`support.html` (the `canonical`, `og:url`, `og:image` and `twitter:image` lines) and into the small
data block in `index.html`. Link previews in messages and social apps need the full address. If the
domain ever changes, search this folder for `sproutreadingai.com` and replace it.

## Put the web version online

The web version is the app itself, exported for browsers. It is separate from this website and lives
at its own address. It needs no account system to open.

1. In Cloudflare, create a second Pages project connected to this repository. Use the app branch that
   families should get (`main` after version 9 is merged).
2. Set the build command to `npm ci && npm run build` and the output directory to `dist`. Leave the
   root directory empty. Add an environment variable `NODE_VERSION` with the value `24`.
3. Add the custom domain `read.sproutreadingai.com`.
4. Cloudflare sends whole files even when a browser asks for one part (see "Sound and video" above).
   Test narration in Safari on a Mac and an iPad as well as in Chrome.
5. Open it on a Chromebook, a Windows or Mac computer and an Android tablet. Play a story, finish it,
   close the browser and check that the progress is still there.
6. Put `https://read.sproutreadingai.com` in `webAppUrl` and publish this website again.

Before accounts, sync or payments go live, rewrite the passages that say there are no accounts: the
opening promises, "Private by design", "Can we use the web version and the app together?" and the
cost answer in `index.html`, "Moving to a new device" in `support.html`, and `privacy.html`.

## Where the content comes from

Every number and feature on the site was checked against the app's version 9 candidate
(`integration/sprout-v9`): 61 stories, 27 countries, 183 questions, 244 word explanations, the three
reading lands, the practice games, the garden and the grown-up area. The screenshots are real
captures of that build, and the read-along demo plays the app's own recording of *Water for the
Little Plant* with the app's own word timings (`assets/js/demo-data.js`).

If the app changes, update the matching line in `index.html`. The story shelf, the numbers and the
questions are ordinary text in that file.

## Editing the look

Colors, type and spacing are variables at the top of `assets/css/site.css` and match the app's
design system (`docs/DESIGN.md`). Fredoka and Nunito are self-hosted under the SIL Open Font
License; the license files sit beside the fonts.
