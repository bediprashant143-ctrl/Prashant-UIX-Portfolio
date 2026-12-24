# Prashant Kumar — UI/UX portfolio

Static site (HTML + CSS + JS, no build step) for GitHub Pages — **www.graffictions.com**.
Design: dark editorial theme (orange accent, Cormorant Garamond / Inter / JetBrains Mono / Plus Jakarta Sans — all bundled in `assets/fonts`).

## How case studies get on the site (automatic)
* `behance-feed.js` is the **live feed** of your Behance projects. A GitHub Action (`.github/workflows/sync-behance.yml`)
  checks `behance.net/grafiction` every 6 hours and adds new projects, so **a new Behance upload appears on the site by itself** —
  newest first, in Behance upload order. The newest **4** show on the home page (`HOME_LIMIT` in `config.js`); the rest are on **Work**.
* Run it yourself any time: `node tools/sync-behance.mjs` (add `--dry-run` to preview). Add one project manually:
  `node tools/add-case-study.mjs <behance-url>`.
* Want a richer page for a project? Add an optional entry in `case-studies.js` (summary, problem, solution, highlights, tools, tags…).
  The key is the last part of the Behance link, lowercase with dashes. Nothing is required there.

## Images — the easy way
Open **`add-images.html`** (full beginner steps: `HOW-TO-ADD-IMAGES.md`), click a box (or drop a picture on it) for every spot you want to fill, then press
**Save into my site folder** (Chrome / Edge) or **Download as ZIP**. Pictures are resized/converted and saved under the exact
file names the site expects — details and the full folder map are in **`assets/images/README.md`**.
Missing images fall back to the Behance cover.

## Settings (`config.js`)
Name, email, phone (`+91 8360174105`), social links, `HOME_LIMIT`, the four home-page numbers (the last one counts case studies automatically) and the Admin code.

## Pages
`#home` · `#work` · `#case-<project>` · `#about` · `#contact` (“Let’s talk” opens it; the form is sent from the page through FormSubmit to your inbox).

## Publish
Push to GitHub → Settings → Pages → deploy from branch. `CNAME` keeps the custom domain.
