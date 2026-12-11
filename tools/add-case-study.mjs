#!/usr/bin/env node
/* ============================================================
   add-case-study.mjs — add ONE Behance project by hand.
     node tools/add-case-study.mjs https://www.behance.net/gallery/123456789/My-Project
     node tools/add-case-study.mjs <url> --title "My Project" --cover <image-url>
   (Normally you do not need this — sync-behance.mjs finds new uploads by itself.)
   It adds the project to behance-feed.js and creates its image folder
   assets/images/case-studies/<slug>/ so you can drop your own pictures in.
   ============================================================ */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FEED_FILE = path.join(ROOT, 'behance-feed.js');
const av = process.argv.slice(2); const url = av.find((a) => /behance\.net\/gallery\/\d+/.test(a));
const opt = (k) => { const i = av.indexOf('--' + k); return i >= 0 ? av[i + 1] : ''; };
if (!url) { console.error('Usage: node tools/add-case-study.mjs <behance project url> [--title "…"] [--cover <image url>]'); process.exit(1); }
const id = +url.match(/\/gallery\/(\d+)/)[1];
const clean = url.split('?')[0];
const slug = (clean.match(/\/gallery\/\d+\/([^/?#]+)/) || [])[1];
let title = opt('title'), cover = opt('cover');
if (!title || !cover) {
  try {
    const r = await fetch(clean, { headers: { 'user-agent': 'Mozilla/5.0 Chrome/124 Safari/537.36' } }); const html = await r.text();
    title = title || ((html.match(/<meta property="og:title" content="([^"]+)"/) || [])[1] || '').replace(/&amp;/g, '&');
    cover = cover || (html.match(/<meta property="og:image" content="([^"]+)"/) || [])[1] || '';
  } catch { /* fall through */ }
}
if (!title) title = decodeURIComponent(slug || 'Project ' + id).replace(/-/g, ' ');
const src = fs.readFileSync(FEED_FILE, 'utf8'); const at = src.indexOf('window.BEHANCE_FEED =');
const feed = JSON.parse(src.slice(at + 21).trim().replace(/;\s*$/, ''));
if (feed.projects.some((p) => p.id === id)) { console.log('Already in the feed.'); process.exit(0); }
feed.projects.push({ id, url: clean, title, appreciations: 0, views: 0, ...(cover ? { cover } : {}) });
feed.projects.sort((a, b) => b.id - a.id); feed.updated = new Date().toISOString().slice(0, 10);
fs.writeFileSync(FEED_FILE, `${src.slice(0, at)}window.BEHANCE_FEED = ${JSON.stringify(feed, null, 2)};\n`);
const s = decodeURIComponent(slug || String(id)).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const dir = path.join(ROOT, 'assets', 'images', 'case-studies', s); fs.mkdirSync(dir, { recursive: true });
console.log(`✓ Added “${title}” — it now shows on the site.\n  Your images go in: assets/images/case-studies/${s}/   (cover.webp, hero.webp, gallery-1.webp …)`);
