#!/usr/bin/env node
/* ============================================================
   sync-behance.mjs — keeps behance-feed.js (the live feed) up to date.

     node tools/sync-behance.mjs                  # sync now
     node tools/sync-behance.mjs --dry-run        # show what would change
     node tools/sync-behance.mjs --download-covers  # also save new covers to
                                                  # assets/images/case-studies/<slug>/cover.jpg

   • Reads your public Behance project list (RSS feed first, profile pages as a fallback).
   • New projects are ADDED to behance-feed.js and appear on the site automatically
     (newest first, newest 4 on the home page).
   • Existing projects get their title / cover refreshed. Nothing is ever deleted.
   • Your own cover images in assets/images/ always win over Behance's.
   Options:  --user <name>   --feed <url>   --dry-run   --download-covers
   Exit code 2 = Behance could not be read (the scheduled job then shows as failed).
   ============================================================ */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FEED_FILE = path.join(ROOT, 'behance-feed.js');
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const flags = {}; const av = process.argv.slice(2);
for (let i = 0; i < av.length; i++) if (av[i].startsWith('--')) { const k = av[i].slice(2); flags[k] = ['dry-run', 'download-covers'].includes(k) ? true : av[++i]; }
const dry = !!flags['dry-run']; const say = (m = '') => console.log(m);

const gid = (u = '') => (u.match(/\/gallery\/(\d+)/) || [])[1] || '';
const slugOf = (u) => { const m = String(u).match(/\/gallery\/\d+\/([^/?#]+)/); return m ? decodeURIComponent(m[1]).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') : ''; };
const decode = (s = '') => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&').trim();
const tag = (x, t) => decode((x.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`, 'i')) || [])[1] || '');
const get = async (url, bin) => { const r = await fetch(url, { headers: { 'user-agent': UA, accept: '*/*', 'accept-language': 'en' }, redirect: 'follow' }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return bin ? Buffer.from(await r.arrayBuffer()) : r.text(); };

function username() {
  if (flags.user) return flags.user;
  try { const m = fs.readFileSync(path.join(ROOT, 'config.js'), 'utf8').match(/behance:\s*"https?:\/\/(?:www\.)?behance\.net\/([\w.-]+)/i); if (m) return m[1]; } catch { /* ignore */ }
  throw new Error('Could not work out your Behance username. Use --user <name>.');
}
function fromFeed(xml) {
  const out = [];
  for (const m of xml.matchAll(/<item[\s>][\s\S]*?<\/item>/gi)) {
    const it = m[0]; const link = tag(it, 'link') || (it.match(/<guid[^>]*>([^<]+)/i) || [])[1] || ''; const id = gid(link); if (!id) continue;
    const desc = tag(it, 'description') + ' ' + tag(it, 'content:encoded');
    const img = (desc.match(/<img[^>]+src=["']([^"']+)/i) || [])[1] || (it.match(/<media:(?:content|thumbnail)[^>]+url=["']([^"']+)/i) || [])[1] || (it.match(/<enclosure[^>]+url=["']([^"']+)/i) || [])[1] || '';
    out.push({ id: +id, url: link.split('?')[0], title: tag(it, 'title'), cover: img });
  }
  return out;
}
async function profileItems(user) {
  let url = `https://www.behance.net/${encodeURIComponent(user)}`; const all = new Map(), seen = new Set();
  while (url && !seen.has(url) && seen.size < 12) {
    seen.add(url); const html = await get(url), covers = new Map();
    for (const m of html.matchAll(/https:\/\/mir-s3-cdn-cf\.behance\.net\/projects\/404\/[0-9a-f]{6}(\d{8,10})\.[^"'\s)<>]+/g)) covers.set(m[1], m[0]);
    for (const m of html.matchAll(/\/gallery\/(\d+)\/([\w%.-]+)/g)) if (!all.has(m[1])) all.set(m[1], { id: +m[1], url: `https://www.behance.net/gallery/${m[1]}/${m[2]}`, title: decodeURIComponent(m[2]).replace(/-/g, ' '), cover: '' });
    for (const [id, c] of covers) if (all.has(id)) all.get(id).cover = c;
    const nx = (html.match(/href="([^"]*[?&]after=[^"&]+[^"]*)"/) || [])[1];
    url = nx ? new URL(decode(nx), 'https://www.behance.net').href : '';
  }
  return [...all.values()];
}
async function readBehance(user) {
  const tried = []; const feed = flags.feed || `https://www.behance.net/feeds/user?username=${encodeURIComponent(user)}`;
  try { const items = fromFeed(await get(feed)); if (items.length) return { items, via: 'RSS feed' }; tried.push('feed returned no projects'); } catch (e) { tried.push(`feed: ${e.message}`); }
  try { const items = await profileItems(user); if (items.length) return { items, via: 'profile page' }; tried.push('profile page had no project links'); } catch (e) { tried.push(`profile: ${e.message}`); }
  throw Object.assign(new Error('Could not read Behance (' + tried.join('; ') + ')'), { unreachable: true });
}

/* ---------- read / write behance-feed.js ---------- */
function readFeed() {
  const src = fs.readFileSync(FEED_FILE, 'utf8'); const at = src.indexOf('window.BEHANCE_FEED =');
  return { header: src.slice(0, at), feed: JSON.parse(src.slice(at + 'window.BEHANCE_FEED ='.length).trim().replace(/;\s*$/, '')) };
}

let user, found;
try { user = username(); say(`\n→ Behance user: ${user}`); found = await readBehance(user); }
catch (e) { console.error(`\n✖ ${e.message}\n  Nothing was changed.\n`); process.exit(e.unreachable ? 2 : 1); }
say(`✓ Found ${found.items.length} project(s) via ${found.via}${dry ? '   [dry run]' : ''}\n`);

const { header, feed } = readFeed();
const byId = new Map(feed.projects.map((p) => [String(p.id), p]));
const added = [], updated = [];
for (const it of found.items) {
  const ex = byId.get(String(it.id));
  if (!ex) { const p = { id: it.id, url: it.url, title: it.title, appreciations: 0, views: 0, ...(it.cover ? { cover: it.cover } : {}) }; byId.set(String(it.id), p); added.push(p); continue; }
  const before = JSON.stringify(ex);
  if (it.title && it.title !== ex.title && !/^[a-z0-9 ]+$/.test(it.title)) ex.title = it.title;   // keep nicer existing titles when the fallback gives slug-words
  if (it.cover && it.cover !== ex.cover) ex.cover = it.cover;
  if (JSON.stringify(ex) !== before) updated.push(ex);
}
feed.projects = [...byId.values()].sort((a, b) => b.id - a.id);
feed.updated = new Date().toISOString().slice(0, 10);

if (!dry && (added.length || updated.length)) {
  fs.writeFileSync(FEED_FILE, `${header}window.BEHANCE_FEED = ${JSON.stringify(feed, null, 2)};\n`);
}
if (!dry && flags['download-covers']) {
  for (const p of added) {
    if (!p.cover) continue;
    try { const dir = path.join(ROOT, 'assets', 'images', 'case-studies', slugOf(p.url)); fs.mkdirSync(dir, { recursive: true });
      const hi = p.cover.replace('/projects/404/', '/projects/808/'); let buf; try { buf = await get(hi, true); } catch { buf = await get(p.cover, true); }
      fs.writeFileSync(path.join(dir, 'cover.jpg'), buf); say(`  ↓ cover saved for ${p.title}`);
    } catch (e) { say(`  ! cover download failed for ${p.title}: ${e.message}`); }
  }
}
const lines = (t, a) => a.length && say(`${t}\n${a.map((x) => '  • ' + x.title).join('\n')}\n`);
lines(dry ? 'Would add:' : 'Added to the site:', added); lines(dry ? 'Would refresh:' : 'Refreshed:', updated);
if (!added.length && !updated.length) say('Already up to date — nothing to change.\n');
