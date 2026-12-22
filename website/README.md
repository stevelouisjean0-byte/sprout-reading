# Sprout Reading website

The marketing site for Sprout Reading. It is plain HTML, CSS and JavaScript: no build step, no
framework, no cookies, no analytics, and no requests to other companies. Fonts, pictures, the story
narration and the welcome film are all in this folder.

## Pages

| File | What it is |
| --- | --- |
| `index.html` | Home page: stories, read-along demo, practice, garden, grown-ups, privacy, questions |
| `privacy.html` | Privacy policy (a plain-language draft; review it before the app is released) |
| `support.html` | Help for grown-ups |
| `downloads/Sprout-Reading-at-home.pdf` | The free printable pages linked from the home page |

## Two settings to fill in

Open `assets/js/config.js`. It has two lines:

```js
window.SPROUT_SITE = {
  appStoreUrl: "",
  supportEmail: ""
};
```

1. **`appStoreUrl`**: leave it empty until the app is on the App Store. While it is empty, the site
   says "Coming soon to iPhone and iPad". Paste the App Store link (it must start with `https://`)
   and every button switches to "Get the app" and the wording changes to "Now on iPhone and iPad".
2. **`supportEmail`**: the address families should write to. It appears on the Support and Privacy
   pages. While it is empty, those pages say contact details will be added before release.

## Preview it on your computer

Double-click `index.html`. Everything works from the file, including the read-along demo.

## Put it online

Upload the contents of this folder to any static host. Nothing needs to be installed or built.

- **Cloudflare Pages**: create a project, connect this repository, set the build command to empty
  and the output directory to `website`.
- **GitHub Pages**: in the repository settings, publish from a branch that contains these files at
  its root, or use a Pages workflow that uploads the `website` folder.
- **Netlify or any web host**: drag the folder in, or copy the files to the web root.

After the site has a real address, change the `og:image` line near the top of each page to the full
address of `og.jpg` (for example `https://your-domain/og.jpg`). Link previews in messages and social
apps need the full address.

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
