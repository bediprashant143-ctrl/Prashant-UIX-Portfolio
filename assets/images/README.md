# Where every picture goes

Every picture on the site has ONE fixed path. Put a file at that path and it shows up — no code to edit.
Accepted: `.webp` (best), `.jpg`, `.jpeg`, `.png`. Anything missing falls back gracefully
(case-study covers fall back to the Behance cover, then to a title card).

```
assets/images/
├─ profile/
│   ├─ avatar.webp             small round photo in the top bar (square, ≥160px)
│   ├─ portrait.webp           About page portrait (4:5, ≥800px wide)
│   ├─ hero-ascii.webp         only used if PORTRAIT_STYLE is "dots"/"symbols" in config.js (the default ASCII header needs no picture)
│   ├─ instagram-avatar.webp   round picture beside “Design snapshots” (square)
│   ├─ social.jpg              link-preview image (1200×630)
│   └─ favicon.png             browser-tab icon (square)
├─ book-locator/
│   └─ cover.webp              Book Locator section image (16:10). Until you add it, an on-page illustration is shown.
├─ photography/
│   └─ snap-1 … snap-4 .webp   “Design snapshots” tiles (portrait 4:5). Only tiles you add are shown.
└─ case-studies/
    └─ <project-name>/         one folder per Behance project (name = last part of its Behance link, lowercase)
        ├─ cover.webp          card thumbnail (16:10, ~1200px wide)
        ├─ hero.webp           big image on top of the case-study page (optional; falls back to cover)
        ├─ image-1.webp, image-2.webp   two fixed images under the story
        └─ gallery-1.webp, gallery-2.webp, gallery-3.webp …   “Interface details” (numbering must have no gaps)
```

Each case-study folder already exists (with a small `_put-images-here.txt`), and new Behance projects
get their folder automatically.

## After adding pictures
* **On GitHub Pages:** just commit/push — the “Sync Behance & images” Action rebuilds `manifest.js` for you (about a minute).
* **Working locally:** run `node tools/scan-images.mjs` once, or open the site with `?probe` at the end of the address
  (e.g. `index.html?probe`) to make the browser look for the files directly.

## The easy way: `add-images.html` (no folders to remember)
Open **`add-images.html`** (it sits next to `index.html`; it is not linked from the website).
1. Click any box — or drop a picture on it — for the spot you want to fill (profile photos, the four Instagram snapshots,
   Book Locator, and for every case study: card picture, top picture, two project images and up to six screens).
   Pictures are resized and converted to WebP automatically and named exactly as the site expects.
2. Press **Save into my site folder** (Chrome / Edge: pick the folder that contains `index.html`) —
   or **Download as ZIP** (any browser), unzip it and drop the `assets` folder over your site (or upload it on GitHub:
   *Add file → Upload files*). The page also refreshes `assets/images/manifest.js` for you.
3. Publish as usual. Done.
