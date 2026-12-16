/* ============================================================
   APP.JS — Prashant Bedi portfolio
   • Case studies = BEHANCE_FEED (auto) + CASE_DETAILS (optional extras)
   • Images = fixed paths under assets/images/…  (see assets/images/README.md)
   • Admin Mode = private helper to preview / download images under the
     exact file names the site expects.
   ============================================================ */
(function () {
  "use strict";

  /* ---------- tiny helpers ---------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const up = (v) => String(v || "").toUpperCase();
  const reduceMQ = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };

  const comfort = { sound: false, motion: !reduceMQ.matches, nav: true, pointer: false };
  let toastTimer = null;
  function toast(msg) {
    const el = $("#toastMsg");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 3200);
  }
  function tick() {
    if (!comfort.sound) return;
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "triangle"; o.frequency.setValueAtTime(520, ctx.currentTime);
      g.gain.setValueAtTime(0.03, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.045);
      o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.05);
    } catch (e) { /* audio not available */ }
  }

  /* ============================================================
     1 · DATA — merge the Behance feed with optional details
     ============================================================ */
  const FEED = (window.BEHANCE_FEED && window.BEHANCE_FEED.projects) || [];
  const DETAILS = window.CASE_DETAILS || {};
  const LIMIT = typeof HOME_LIMIT === "number" ? HOME_LIMIT : 4;

  const slugFromUrl = (u) => {
    const m = String(u || "").match(/\/gallery\/\d+\/([^/?#]+)/);
    return m ? decodeURIComponent(m[1]).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") : "";
  };
  const idFromUrl = (u) => +((String(u || "").match(/\/gallery\/(\d+)/) || [])[1] || 0);

  function guessCategory(t) {
    t = String(t || "").toLowerCase();
    if (/health|patient|\brpm\b|\behr\b|medic|pharmac|clinic|hospital/.test(t)) return "Healthcare";
    if (/behavio|mental|\bai\b|intelligen/.test(t)) return "AI & Data";
    if (/universit|college|education|school|learning/.test(t)) return "Education";
    if (/transition|motion|animation|animated/.test(t)) return "UI Motion";
    if (/logo|brand|identity|menu|social media|poster|flyer|brochure/.test(t)) return "Branding & Graphics";
    if (/\bapp\b|application|mobile|android|ios/.test(t)) return "Mobile App";
    if (/web|site|landing|portal|dashboard|\bui\b/.test(t)) return "Web Design";
    return "Design";
  }
  function guessPlatform(t) {
    t = String(t || "").toLowerCase();
    const web = /web|site|landing|portal|dashboard/.test(t), mob = /mobile|\bapp\b|application|android|ios/.test(t);
    if (web && mob) return "Web + Mobile";
    if (mob) return "Mobile";
    if (web) return "Web";
    return "";
  }

  function buildStudies() {
    const out = [], seen = new Set();
    FEED.forEach((p) => {
      const slug = slugFromUrl(p.url) || "project-" + p.id;
      const d = DETAILS[slug] || {};
      if (d.hidden) { seen.add(slug); return; }
      seen.add(slug);
      out.push(make(slug, p, d));
    });
    // manual entries (not on Behance yet): details with a title
    Object.keys(DETAILS).forEach((slug) => {
      const d = DETAILS[slug];
      if (seen.has(slug) || !d || !d.title || d.hidden) return;
      out.push(make(slug, { id: idFromUrl(d.behance) || 0, url: d.behance || "", title: d.title }, d));
    });
    out.sort((a, b) => b.id - a.id);
    return out;
  }
  function make(slug, p, d) {
    const title = d.title || p.title;
    const category = d.category || guessCategory(title);
    const platform = d.platform || guessPlatform(title);
    const ov = Array.isArray(d.overview) ? d.overview : [];
    const summary = d.summary || ov[0] || (category + " project. Full case study on Behance.");
    return {
      slug, id: p.id || 0, title, category, platform,
      behance: p.url || INFO.behance,
      onBehance: !!p.url,
      views: p.views, appreciations: p.appreciations,
      remoteCover: p.cover || "",
      tags: (d.tags && d.tags.length ? d.tags : [category]).slice(0, 4),
      subtitle: d.subtitle || "",
      summary,
      problem: d.problem || ov[0] || (category + " project designed end-to-end. The goals, constraints and context are documented in the full case study on Behance."),
      solution: d.solution || ov[1] || "The research, flows, interface decisions and final screens are walked through step by step in the full case study on Behance.",
      highlights: d.highlights || [],
      tools: d.tools || [],
      role: d.role || INFO.defaultRole,
      domain: d.domain || category,
      year: d.year || "",
      duration: d.duration || "",
      metrics: d.metrics || null,
      featured: !!d.featured
    };
  }
  const STUDIES = buildStudies();
  const bySlug = (s) => STUDIES.find((c) => c.slug === s);

  function homeList() {
    const pinned = STUDIES.filter((c) => c.featured);
    const rest = STUDIES.filter((c) => !c.featured);
    return pinned.concat(rest).slice(0, LIMIT);
  }

  /* ============================================================
     2 · IMAGES — fixed paths + manual picking
     ============================================================ */
  const IMG_ROOT = "assets/images/";
  const EXTS = ["webp", "jpg", "jpeg", "png"];
  const PICK_KEY = "pb_picked_images_v2";
  let picked = {};
  const pickedFiles = {}; // slot -> File (this session only, used for download)
  try { picked = JSON.parse(localStorage.getItem(PICK_KEY) || "{}"); } catch (e) { picked = {}; }

  /* assets/images/manifest.js lists the files that exist (written by tools/scan-images.mjs, which the
     GitHub Action runs on every push). With it the site never has to guess file names. Without it —
     or in Admin Mode, or with ?probe in the address — the site tries the file names one by one. */
  const MANIFEST = Array.isArray(window.IMAGE_MANIFEST) ? new Set(window.IMAGE_MANIFEST) : null;
  const FORCE_PROBE = /[?&]probe\b/.test(location.search);
  const found = new Map(); // slot -> Promise<url|null>
  const MAP = window.__ASSET_MAP__ || null; // only set by the single-file preview build
  function probe(url) {
    if (MAP) return Promise.resolve(!!MAP[url]);
    return new Promise((res) => { const i = new Image(); i.onload = () => res(true); i.onerror = () => res(false); i.src = url; });
  }
  function findImage(slot) {
    if (picked[slot]) return Promise.resolve(picked[slot]);
    if (!found.has(slot)) {
      found.set(slot, (async () => {
        if (MANIFEST && !FORCE_PROBE && !isAdmin() && !MAP) {
          for (const ext of EXTS) { const rel = slot + "." + ext; if (MANIFEST.has(rel)) return IMG_ROOT + rel; }
          return null;
        }
        for (const ext of EXTS) { const u = IMG_ROOT + slot + "." + ext; if (await probe(u)) return MAP ? MAP[u] : u; }
        return null;
      })());
    }
    return found.get(slot);
  }
  const forget = (slot) => found.delete(slot);

  /* Put the first working source into <img>; otherwise mark the frame as empty. */
  async function fill(img, slots, remote, label) {
    const frame = img.parentElement;
    let src = null;
    // Behance serves each cover in several sizes: the 808px one is twice as sharp as the local copies, so it wins
    const big = remote ? remote.replace("/projects/404/", "/projects/max_808/") : "";
    if (big && big !== remote && (await probe(big))) src = big;
    if (!src) for (const s of slots) { src = await findImage(s); if (src) break; }
    if (!src && remote) src = remote;
    if (!src) { frame.classList.add("no-img"); frame.setAttribute("data-ph", label || ""); img.removeAttribute("src"); return; }
    frame.classList.remove("no-img");
    img.onerror = () => { img.onerror = null; img.removeAttribute("src"); frame.classList.add("no-img"); frame.setAttribute("data-ph", label || ""); };
    img.src = src;
  }

  async function hydrate(root) {
    $$("img[data-fill]", root).forEach((img) => {
      const slots = img.dataset.fill.split("|");
      fill(img, slots, img.dataset.remote, img.dataset.label);
    });
  }

  /* static images on the page (avatar, portrait, instagram avatar, Book Locator) */
  async function hydrateStatic() {
    for (const img of $$("img[data-slot]")) {
      const slot = img.dataset.slot;
      const url = await findImage(slot);
      if (url) { img.src = url; img.style.display = ""; if (slot === "book-locator/cover") { const m = $(".bl-mock"); if (m) m.style.display = "none"; } }
    }
    renderSnapshots();
  }

  /* ---- admin: pick a local picture ---- */
  let pending = null;
  function isAdmin() { return document.body.classList.contains("admin-mode"); }
  function pick(slot) {
    if (!isAdmin()) { openModal("adminUnlockModal"); return; }
    pending = slot;
    const input = $("#localImageFileInput");
    input.value = ""; input.click();
  }
  $("#localImageFileInput").addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file || !pending) return;
    const slot = pending;
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace("jpeg", "jpg");
    const fname = slot.split("/").pop() + "." + (/^(webp|jpg|png)$/.test(ext) ? ext : "jpg");
    const reader = new FileReader();
    reader.onload = (ev) => {
      picked[slot] = ev.target.result;
      pickedFiles[slot] = { file, fname };
      try { localStorage.setItem(PICK_KEY, JSON.stringify(picked)); } catch (err) { /* too big to remember – still shown this session */ }
      forget(slot);
      download(file, fname);
      toast("Saved as " + fname + " → put it in assets/images/" + slot.split("/").slice(0, -1).join("/") + "/");
      route(true);
      hydrateStatic();
    };
    reader.readAsDataURL(file);
  });
  function download(file, name) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(file); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  function downloadAllPicked() {
    const keys = Object.keys(pickedFiles);
    if (!keys.length) { toast("Nothing picked in this session yet."); return; }
    keys.forEach((k, i) => setTimeout(() => download(pickedFiles[k].file, pickedFiles[k].fname), i * 350));
    toast("Downloading " + keys.length + " image(s) with their correct names…");
  }

  /* admin enable / disable */
  function enableAdmin(silent) {
    document.body.classList.add("admin-mode");
    found.clear(); // admin always looks for the real files (so a freshly dropped image shows at once)
    try { localStorage.setItem("pb_admin", "1"); } catch (e) { /* ignore */ }
    if (!silent) toast("Admin Mode on. “Choose image” buttons are visible.");
    renderSnapshots();
  }
  function exitAdmin() {
    document.body.classList.remove("admin-mode");
    found.clear();
    try { localStorage.removeItem("pb_admin"); } catch (e) { /* ignore */ }
    toast("Admin Mode locked.");
    renderSnapshots();
  }

  /* ---- slots panel: every picture, exact path, status ---- */
  async function openSlots() {
    openModal("slotsModal");
    const list = $("#slotsList");
    list.innerHTML = '<p class="live-feed-note">Checking files…</p>';
    const groups = [];
    groups.push(["Profile", [["profile/avatar", "Nav avatar (square)"], ["profile/portrait", "About portrait (4:5)"], ["profile/hero-ascii", "Hero ASCII portrait (square; falls back to the About portrait)"], ["profile/instagram-avatar", "Instagram avatar (square)"]]]);
    groups.push(["Book Locator", [["book-locator/cover", "App screens image (16:10)"]]]);
    groups.push(["Photography (Design snapshots)", [1, 2, 3, 4].map((n) => ["photography/snap-" + n, "Snapshot " + n + " (square)"])]);
    for (const c of STUDIES) {
      const rows = [["case-studies/" + c.slug + "/cover", "Card thumbnail (16:10)", c.remoteCover], ["case-studies/" + c.slug + "/hero", "Top image of the case-study page (optional)"], ["case-studies/" + c.slug + "/image-1", "Project image 1 (under the story, 16:10)"], ["case-studies/" + c.slug + "/image-2", "Project image 2 (under the story, 16:10)"]];
      let n = 1;
      while (n <= 12) {
        const s = "case-studies/" + c.slug + "/gallery-" + n;
        rows.push([s, "Interface detail " + n]);
        if (!(await findImage(s))) break;
        n++;
      }
      groups.push([c.title, rows]);
    }
    let html = "";
    for (const [g, rows] of groups) {
      html += '<div class="slot-group">' + esc(g) + "</div>";
      for (const [slot, what, remote] of rows) {
        const u = await findImage(slot);
        const st = u ? (picked[slot] ? '<span class="st ok">PICKED</span>' : '<span class="st ok">FOUND</span>') : remote ? '<span class="st fb">BEHANCE</span>' : '<span class="st">MISSING</span>';
        html += '<div class="slot-row"><div><code>' + IMG_ROOT + esc(slot) + ".webp|jpg|png</code><br><span style=\"color:var(--text-muted)\">" + esc(what) + "</span></div>" + st + '<button type="button" class="btn" style="padding:0.3rem 0.6rem;font-size:0.62rem;" data-pick="' + esc(slot) + '">Choose</button></div>';
      }
    }
    list.innerHTML = html;
  }

  /* ============================================================
     3 · RENDERING
     ============================================================ */
  const frameImg = (c, slotList, remote, label) =>
    '<img data-fill="' + esc(slotList) + '"' + (remote ? ' data-remote="' + esc(remote) + '"' : "") + ' data-label="' + esc(label) + '" alt="' + esc(c.title) + '" loading="lazy" decoding="async">';

  function tagsHtml(c, withYear, max) {
    return c.tags.slice(0, max || 99).map((t) => '<span class="work-pill-tag">' + esc(up(t)) + "</span>").join("") + (withYear && c.year ? '<span class="work-pill-tag">' + esc(c.year) + "</span>" : "");
  }
  function pickBtn(slot, text) { return '<button type="button" class="quick-img-upload-btn" data-pick="' + esc(slot) + '">' + (text || "+ CHOOSE IMAGE") + "</button>"; }
  const coverSlot = (c) => "case-studies/" + c.slug + "/cover";

  function rowCard(c, idx) {
    return '<article class="work-row-card" style="--stack-idx:' + idx + ';">' +
      "<div>" +
      '<div class="work-tags-row">' + tagsHtml(c, true, 2) + "</div>" +
      '<h3 class="work-row-title" data-open="' + esc(c.slug) + '">' + esc(c.title) + "</h3>" +
      '<p class="work-row-excerpt">' + esc(c.summary) + "</p>" +
      '<div class="work-actions">' +
      '<button type="button" class="btn btn-primary" data-open="' + esc(c.slug) + '">[ OPEN CASE STUDY → ]</button>' +
      '<a href="' + esc(c.behance) + '" target="_blank" rel="noopener noreferrer" class="btn" style="background:transparent;">BEHANCE ↗</a>' +
      "</div></div>" +
      '<div class="work-media-frame" data-open="' + esc(c.slug) + '">' + frameImg(c, coverSlot(c), c.remoteCover, c.title) + pickBtn(coverSlot(c)) + "</div>" +
      "</article>";
  }
  function gridCard(c) {
    return '<article class="grid-case-card">' +
      '<div class="work-media-frame" data-open="' + esc(c.slug) + '">' + frameImg(c, coverSlot(c), c.remoteCover, c.title) + pickBtn(coverSlot(c)) + "</div>" +
      '<div class="grid-case-card-content"><div>' +
      '<div class="work-tags-row">' + tagsHtml(c, true, 2) + "</div>" +
      '<h3 class="work-row-title" style="font-size:1.35rem;" data-open="' + esc(c.slug) + '">' + esc(c.title) + "</h3>" +
      '<p class="work-row-excerpt" style="font-size:0.9rem; margin-bottom:0;">' + esc(c.summary) + "</p></div>" +
      '<div class="work-actions">' +
      '<button type="button" class="btn btn-primary" data-open="' + esc(c.slug) + '">[ OPEN CASE STUDY → ]</button>' +
      '<a href="' + esc(c.behance) + '" target="_blank" rel="noopener noreferrer" class="btn" style="background:transparent;">BEHANCE ↗</a>' +
      "</div></div></article>";
  }

  function renderHome() {
    const L = homeList();
    $("#homeWorkList").innerHTML = L.map(rowCard).join("");
    $("#homeWorkKicker").textContent = "// CASE STUDIES [ " + String(L.length).padStart(3, "0") + " ] · LATEST FROM BEHANCE";
    $("#viewAllBtn").textContent = "[ VIEW ALL " + STUDIES.length + " CASE STUDIES → ]";
    hydrate($("#homeWorkList"));
    updateScrollEffects();
  }

  let filter = "all", density = "2col";
  function renderWork() {
    const cats = [];
    STUDIES.forEach((c) => { if (cats.indexOf(c.category) < 0) cats.push(c.category); });
    if (filter !== "all" && cats.indexOf(filter) < 0) filter = "all";
    $("#workFilters").innerHTML =
      '<button type="button" class="filter-pill' + (filter === "all" ? " active" : "") + '" data-filter="all">All Projects (' + STUDIES.length + ")</button>" +
      cats.map((k) => '<button type="button" class="filter-pill' + (filter === k ? " active" : "") + '" data-filter="' + esc(k) + '">' + esc(k) + " (" + STUDIES.filter((c) => c.category === k).length + ")</button>").join("");
    const WL = typeof WORK_LIMIT === "number" ? WORK_LIMIT : 8;
    const list = STUDIES.filter((c) => filter === "all" || c.category === filter).slice(0, WL);
    const grid = $("#allWorkList");
    grid.classList.toggle("compact-3col", density === "3col");
    grid.innerHTML = list.map(gridCard).join("");
    $("#resultCount").textContent = "// LATEST " + list.length + " OF " + STUDIES.length + " · MORE ON BEHANCE";
    $("#archiveKicker").textContent = "// CASE STUDIES [ " + String(list.length).padStart(3, "0") + " ] · LATEST FROM BEHANCE";
    const upd = window.BEHANCE_FEED && window.BEHANCE_FEED.updated;
    $("#feedNote").innerHTML = "<b>●</b> Live from Behance · " + FEED.length + " projects" + (upd ? " · last synced " + esc(upd) : "");
    hydrate(grid);
  }

  async function renderDetail(slug) {
    const i = STUDIES.findIndex((c) => c.slug === slug);
    const c = STUDIES[i];
    if (!c) return false;
    $("#detailTagsRow").innerHTML = tagsHtml(c, true);
    $("#detailTitle").textContent = c.title;
    $("#detailDesc").textContent = c.subtitle ? c.subtitle + ". " + c.summary : c.summary;
    $("#detailRole").textContent = c.role;
    $("#detailDomain").textContent = c.domain;
    $("#detailPlatform").textContent = c.platform || "-";
    $("#detailProblemText").textContent = c.problem;
    $("#detailSolutionText").textContent = c.solution;

    const metrics = c.metrics || [];   // only custom metrics are shown (no Behance views / appreciations)
    $("#detailMetricsGrid").style.display = metrics.length ? "" : "none";
    $("#detailMetricsGrid").innerHTML = metrics.map((m) => '<div class="exp-card"><div class="metric-num">' + esc(m.value) + '</div><div class="metric-caption">// ' + esc(String(m.label).replace(/^\/\/\s*/, "")) + "</div></div>").join("");

    $("#detailHighlightsCard").style.display = c.highlights.length || c.tools.length ? "" : "none";
    $("#detailHighlightsList").innerHTML = c.highlights.map((h) => '<li><span style="color:var(--accent); font-family:var(--font-mono); margin-right:0.5rem;">→</span>' + esc(h) + "</li>").join("");
    $("#detailTools").innerHTML = c.tools.map((t) => '<span class="work-pill-tag">' + esc(up(t)) + "</span>").join("");

    // project images: image-1, image-2. A page without them shows its story as text only (no cover, no placeholders).
    const feat = [];
    for (let n = 1; n <= 2; n++) { const s = "case-studies/" + c.slug + "/image-" + n; feat.push({ s, n, u: await findImage(s) }); }
    if (location.hash.replace("#", "") !== "case-" + slug) return true;
    const adm = isAdmin();
    const hasImages = feat.some((x) => x.u);

    // hero: the sharp Behance cover, shown whole at its own proportions → local hero.* / cover.* if Behance is unreachable
    const heroImg = $("#detailCoverImg");
    heroImg.alt = c.title;
    $("#detailCoverUploadBtn").setAttribute("data-pick", "case-studies/" + c.slug + "/hero");
    $("#detailHeroFrame").style.display = hasImages || adm ? "" : "none";
    if (hasImages || adm) fill(heroImg, ["case-studies/" + c.slug + "/hero", coverSlot(c)], c.remoteCover, c.title);
    else heroImg.removeAttribute("src");

    const fh = feat.map((x) => x.u
      ? '<div class="media-upload-wrap"><img src="' + esc(x.u) + '" alt="' + esc(c.title) + ", project image " + x.n + '" loading="lazy">' + (adm ? pickBtn(x.s, "+ REPLACE IMAGE 0" + x.n) : "") + "</div>"
      : adm ? '<div class="media-upload-wrap no-img" data-ph="' + esc(c.title) + ' · visual 0' + x.n + '" role="img" aria-label="Project image ' + x.n + '">' + pickBtn(x.s, "+ ADD IMAGE 0" + x.n) + "</div>" : "").join("");
    $("#detailFeaturePlates").innerHTML = fh;
    $("#detailFeatureSection").style.display = fh ? "" : "none";

    // gallery: gallery-1, gallery-2 … until one is missing
    const urls = [];
    for (let n = 1; n <= 12; n++) {
      const s = "case-studies/" + c.slug + "/gallery-" + n;
      const u = await findImage(s);
      if (!u) break;
      urls.push({ s, u });
    }
    if (location.hash.replace("#", "") !== "case-" + slug) return true; // user moved on while probing
    const admin = isAdmin();
    let g = urls.map((x, k) => '<div class="media-upload-wrap"><img src="' + esc(x.u) + '" alt="' + esc(c.title) + " interface detail " + (k + 1) + '" loading="lazy">' + pickBtn(x.s, "+ REPLACE SCREEN 0" + (k + 1)) + "</div>").join("");
    if (admin) {
      const s = "case-studies/" + c.slug + "/gallery-" + (urls.length + 1);
      g += '<div class="media-upload-wrap no-img" data-ph="Add gallery-' + (urls.length + 1) + '">' + pickBtn(s, "+ ADD SCREEN 0" + (urls.length + 1)) + "</div>";
    }
    $("#detailGalleryPlates").innerHTML = g;
    $("#detailGallerySection").style.display = g ? "" : "none";

    $("#detailTopBehanceBtn").href = c.behance;
    $("#detailBottomBehanceBtn").href = c.behance;
    const newer = STUDIES[i - 1], older = STUDIES[i + 1];
    const pb = $("#detailPrevBtn"), nb = $("#detailNextBtn");
    pb.disabled = !newer; nb.disabled = !older;
    pb.style.opacity = newer ? "" : ".35"; nb.style.opacity = older ? "" : ".35";
    pb.onclick = newer ? () => open(newer.slug) : null;
    nb.onclick = older ? () => open(older.slug) : null;
    document.title = c.title + " | Prashant Bedi";
    return true;
  }

  /* Instagram snapshots */
  async function renderSnapshots() {
    const grid = $("#instagramGalleryGrid");
    if (!grid) return;
    const tiles = [];
    for (let n = 1; n <= 4; n++) {
      const slot = "photography/snap-" + n, num = "0" + n;
      const u = await findImage(slot);
      if (u) {
        tiles.push('<div class="insta-tile"><a href="' + esc(INFO.instagram) + '" target="_blank" rel="noopener noreferrer" style="display:block;"><img src="' + esc(u) + '" alt="Photography snapshot ' + n + '" loading="lazy"></a>' + pickBtn(slot, "+ REPLACE PHOTO") + "</div>");
      } else if (isAdmin()) {
        tiles.push('<div class="insta-tile insta-empty"><button type="button" class="insta-add" data-pick="' + slot + '"><b aria-hidden="true">+</b><span>ADD PHOTO ' + num + '</span><small>choose from your computer</small></button></div>');
      } else {
        tiles.push('<div class="insta-tile insta-empty"><a class="insta-ph" href="' + esc(INFO.instagram) + '" target="_blank" rel="noopener noreferrer" aria-label="See more frames on Instagram"><span class="mono-tag">// SNAP ' + num + '</span><span class="insta-ph-handle">' + esc(INFO.instaHandle) + "</span></a></div>");
      }
    }
    grid.innerHTML = tiles.join("");
    // phones & tablets: the gallery is a swipeable carousel with arrows, dots and mouse-drag
    let nav = $("#instaNav");
    if (!nav) {
      nav = document.createElement("div"); nav.id = "instaNav"; nav.className = "insta-nav";
      nav.innerHTML = '<button type="button" class="insta-arrow" data-d="-1" aria-label="Previous photo">←</button><div class="insta-dots" id="instaDots"></div><button type="button" class="insta-arrow" data-d="1" aria-label="Next photo">→</button>';
      grid.insertAdjacentElement("afterend", nav);
    }
    const dotsEl = $("#instaDots");
    dotsEl.innerHTML = tiles.map((_, i) => '<button type="button" aria-label="Go to photo ' + (i + 1) + '"' + (i === 0 ? ' class="on"' : "") + "></button>").join("");
    const step = () => { const t = grid.children[0], g = parseFloat(getComputedStyle(grid).columnGap) || 0; return t ? t.getBoundingClientRect().width + g : grid.clientWidth; };
    const go = (i) => grid.scrollTo({ left: Math.max(0, Math.min(tiles.length - 1, i)) * step(), behavior: comfort.motion ? "smooth" : "auto" });
    const cur = () => Math.round(grid.scrollLeft / (step() || 1));
    const sync = () => { const i = cur(), max = grid.scrollWidth - grid.clientWidth - 2; $$("#instaDots button").forEach((d, k) => d.classList.toggle("on", k === i)); const [pv, nx] = $$("#instaNav .insta-arrow"); if (pv) pv.disabled = grid.scrollLeft <= 2; if (nx) nx.disabled = grid.scrollLeft >= max; };
    dotsEl.onclick = (ev) => { const b = ev.target.closest("button"); if (b) go([...dotsEl.children].indexOf(b)); };
    $$("#instaNav .insta-arrow").forEach((b) => (b.onclick = () => go(cur() + Number(b.dataset.d))));
    if (!grid._bound) {
      grid._bound = true;
      grid.addEventListener("scroll", sync, { passive: true }); window.addEventListener("resize", sync);
      // mouse drag (touch already scrolls natively)
      let down = false, sx = 0, sl = 0, moved = false;
      grid.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse" || e.button !== 0 || grid.scrollWidth <= grid.clientWidth + 2) return; down = true; moved = false; sx = e.clientX; sl = grid.scrollLeft; });
      window.addEventListener("pointermove", (e) => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 4) { moved = true; grid.classList.add("dragging"); } grid.scrollLeft = sl - dx; });
      window.addEventListener("pointerup", () => { if (!down) return; down = false; grid.classList.remove("dragging"); if (moved) go(cur()); });
      grid.addEventListener("dragstart", (e) => e.preventDefault());
      grid.addEventListener("click", (e) => { if (moved) { e.preventDefault(); moved = false; } }, true);
      grid.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") { go(cur() + 1); e.preventDefault(); } if (e.key === "ArrowLeft") { go(cur() - 1); e.preventDefault(); } });
    }
    sync();
  }

  /* stats */
  function renderStats() {
    const el = $("#statsLedger");
    el.innerHTML = STATS.map((s) => {
      const target = s.target === "cases" ? STUDIES.length : s.target;
      return '<div class="metric-cell"><div class="metric-num"><b class="count" data-to="' + target + '" style="font-weight:inherit">' + target + "</b>" + (s.suffix ? "<span>" + esc(s.suffix) + "</span>" : "") + '</div><div class="metric-caption">' + esc(s.label) + "</div></div>";
    }).join("");
  }
  let counted = false;
  function countUp() {
    if (counted) return;
    const el = $("#statsLedger");
    if (!el || !comfort.motion) return;
    const r = el.getBoundingClientRect();
    if (r.top > innerHeight * 0.92) return;
    counted = true;
    $$(".count", el).forEach((n) => {
      const to = +n.dataset.to, t0 = performance.now();
      (function f(t) { const p = Math.min(1, (t - t0) / 900); n.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(f); })(t0);
    });
  }

  /* ============================================================
     4 · ROUTING
     ============================================================ */
  const PAGES = ["overview", "work", "case-detail", "about", "contact"];
  const TITLES = { overview: "Prashant Bedi | Senior Product & UI/UX Designer", work: "Work | Prashant Bedi", about: "About | Prashant Bedi", contact: "Contact | Prashant Bedi" };
  const ANCHORS = ["book-locator", "expertise", "snapshots", "work-home"];

  function show(page) {
    PAGES.forEach((p) => $("#page-" + p).classList.toggle("active", p === page));
    document.body.classList.toggle("on-overview", page === "overview");
    $$(".nav-btn[data-page]").forEach((b) => b.classList.toggle("active", b.dataset.page === page || (page === "case-detail" && b.dataset.page === "work")));
    if (TITLES[page]) document.title = TITLES[page];
  }
  function go(page) {
    tick();
    const h = page === "overview" ? "#home" : "#" + page;
    if (location.hash === h) { lastKey = ""; route(); } else location.hash = h;
    closeMobile();
  }
  function open(slug) { tick(); const h = "#case-" + slug; if (location.hash === h) { lastKey = ""; route(); } else location.hash = h; }

  let lastKey = "";
  async function route(keepScroll) {
    const h = decodeURIComponent((location.hash || "#home").slice(1));
    let page = "overview", anchor = "";
    if (h.indexOf("case-") === 0 && bySlug(h.slice(5))) page = "case-detail";
    else if (h === "work" || h === "about" || h === "contact") page = h;
    else if (ANCHORS.indexOf(h) >= 0) anchor = h;
    show(page);
    if (page === "case-detail") await renderDetail(h.slice(5));
    if (page === "work") renderWork();
    if (page === "overview" && !$("#homeWorkList").children.length) renderHome();
    if (keepScroll === true) return;
    if (lastKey === h) return;
    lastKey = h;
    if (anchor) { const t = document.getElementById(anchor); if (t) t.scrollIntoView({ behavior: comfort.motion ? "smooth" : "auto", block: "start" }); }
    else window.scrollTo({ top: 0, behavior: "auto" });
    updateScrollEffects();
  }

  function setMenu(on) {
    const d = $("#mobileNavDrawer"), tg = $("#menuToggle");
    if (on === d.classList.contains("open")) return;
    d.classList.toggle("open", on); d.setAttribute("aria-hidden", String(!on));
    tg.setAttribute("aria-expanded", String(on));
    document.documentElement.classList.toggle("menu-open", on);
    if (on) { const first = d.querySelector(".nav-btn.active") || d.querySelector(".nav-btn"); setTimeout(() => first && first.focus(), 30); }
    else if (document.activeElement && d.contains(document.activeElement)) tg.focus();
  }
  function closeMobile() { setMenu(false); }

  /* ============================================================
     5 · MODALS, COMFORT, ADMIN
     ============================================================ */
  function openModal(id) { $("#" + id).classList.add("open"); if (id === "adminUnlockModal") { const i = $("#adminPassInput"); i.value = ""; setTimeout(() => i.focus(), 50); } }
  function closeModals() {
    $$(".modal-backdrop.open").forEach((m) => { if (m.id !== "a11yComfortModal") m.classList.remove("open"); });
    setA11y(false);
  }
  function toggleComfort(key) {
    comfort[key] = !comfort[key];
    const ids = { sound: ["comfortSoundCard", "comfortSoundState"], motion: ["comfortMotionCard", "comfortMotionState"], nav: ["comfortNavCard", "comfortNavState"], pointer: ["comfortPointerCard", "comfortPointerState"] }[key];
    const sw = $("#" + ids[0]);
    sw.classList.toggle("on", comfort[key]); sw.setAttribute("aria-checked", String(comfort[key]));
    $("#" + ids[1]).textContent = comfort[key] ? "On" : "Off";
    if (key === "motion" && !comfort.motion && window.HeroCam && HeroCam.active && CAM.off) CAM.off();
    if (key === "motion") { document.body.classList.toggle("reduced-motion", !comfort.motion); drawPortrait(performance.now(), !comfort.motion); }
    if (key === "nav") document.body.classList.toggle("hide-live-status", !comfort.nav);
    if (key === "pointer") document.body.classList.toggle("large-pointer-active", comfort.pointer);
    tick();
  }
  function setContrast(on) {
    document.body.classList.toggle("high-contrast", on);
    const sw = $("#a11yContrastSwitch"); sw.classList.toggle("on", on); sw.setAttribute("aria-checked", String(on));
    sw.querySelector(".a11y-switch-state").textContent = on ? "On" : "Off";
  }
  function textScale(delta, reset) {
    const cur = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--text-scale")) || 1;
    const next = reset ? 1 : Math.max(0.88, Math.min(1.2, cur + delta));
    document.documentElement.style.setProperty("--text-scale", next.toFixed(2));
    $("#a11yTextVal").textContent = Math.round(next * 100) + "%";
  }
  function resetA11y() {
    textScale(0, true); setContrast(false);
    ["sound", "pointer"].forEach((k) => { if (comfort[k]) toggleComfort(k); });
    ["motion", "nav"].forEach((k) => { if (!comfort[k]) toggleComfort(k); });
  }
  let a11yReturn = null;
  function setA11y(on) {
    const m = $("#a11yComfortModal"), b = $("#a11yPanelTriggerBtn");
    if (on === m.classList.contains("open")) return;
    m.classList.toggle("open", on); b.setAttribute("aria-expanded", String(on));
    document.documentElement.classList.toggle("a11y-open", on);
    if (on) { a11yReturn = document.activeElement; setTimeout(() => $("#a11yCloseBtn").focus(), 30); }
    else if (a11yReturn && a11yReturn.focus) { a11yReturn.focus(); a11yReturn = null; }
  }

  function copy(text) {
    const done = () => { tick(); toast("Copied: " + text); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
    function fallback() {
      const t = document.createElement("textarea"); t.value = text; t.style.position = "fixed"; t.style.opacity = "0"; document.body.appendChild(t); t.select();
      try { document.execCommand("copy"); } catch (e) { /* ignore */ } t.remove(); done();
    }
  }

  /* ============================================================
     6 · EVENTS
     ============================================================ */
  let brandClicks = 0, brandTimer = null;
  document.addEventListener("click", (e) => {
    const t = e.target;
    const pickEl = t.closest("[data-pick]");
    if (pickEl) { e.stopPropagation(); e.preventDefault(); pick(pickEl.dataset.pick); return; }
    const brand = t.closest("#brandHomeLink");
    if (brand) {
      brandClicks++; clearTimeout(brandTimer);
      if (brandClicks >= 3) { brandClicks = 0; e.preventDefault(); isAdmin() ? exitAdmin() : openModal("adminUnlockModal"); return; }
      brandTimer = setTimeout(() => (brandClicks = 0), 600);
      e.preventDefault(); go("overview"); return;
    }
    const pg = t.closest("[data-page]");
    if (pg) { e.preventDefault(); go(pg.dataset.page); return; }
    const op = t.closest("[data-open]");
    if (op && !t.closest("a[href]")) { e.preventDefault(); open(op.dataset.open); return; }
    const cp = t.closest("[data-copy]");
    if (cp) { copy(cp.dataset.copy); return; }
    const fl = t.closest("[data-filter]");
    if (fl) { filter = fl.dataset.filter; renderWork(); return; }
    const dn = t.closest("[data-density]");
    if (dn) { density = dn.dataset.density; $$(".view-mode-btn").forEach((b) => b.classList.toggle("active", b === dn)); renderWork(); return; }
    const cf = t.closest("[data-comfort]");
    if (cf) { toggleComfort(cf.dataset.comfort); return; }
    const led = t.closest(".ledger-entry");
    if (led) { $$("#aboutCareerLedger .ledger-entry").forEach((x) => x.classList.remove("active")); led.classList.add("active"); return; }
    const act = t.closest("[data-act]");
    if (act) {
      const a = act.dataset.act;
      if (a === "slots") openSlots();
      else if (a === "download-all") downloadAllPicked();
      else if (a === "lock") exitAdmin();
      else if (a === "close-modals") closeModals();
      else if (a === "text-down") textScale(-0.08);
      else if (a === "text-up") textScale(0.08);
      else if (a === "text-reset") textScale(0, true);
      else if (a === "contrast") setContrast(!document.body.classList.contains("high-contrast"));
      else if (a === "a11y-reset") resetA11y();
      else if (a === "owner") { if (isAdmin()) toast("Edit mode is already on. Use the “+” buttons on any picture."); else openModal("adminUnlockModal"); }
      return;
    }
    if (t.closest("#a11yPanelTriggerBtn")) {
      setA11y(!$("#a11yComfortModal").classList.contains("open")); tick();
      const b = $("#a11yPanelTriggerBtn"); b.classList.remove("is-clicking"); void b.offsetWidth; b.classList.add("is-clicking"); setTimeout(() => b.classList.remove("is-clicking"), 220);
      return;
    }
    if (t.closest("#menuToggle")) { setMenu(!$("#mobileNavDrawer").classList.contains("open")); return; }
    if (t.closest("#menuClose")) { setMenu(false); return; }
    // click outside modals
    if (t.classList && t.classList.contains("modal-backdrop") && t.id !== "a11yComfortModal") closeModals();
    const cm = $("#a11yComfortModal");
    if (cm.classList.contains("open") && !t.closest("#a11yComfortPanel") && !t.closest("#a11yPanelTriggerBtn")) setA11y(false);
  });

  window.addEventListener("resize", () => { if (innerWidth > 960) closeMobile(); });
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "a") { e.preventDefault(); isAdmin() ? exitAdmin() : openModal("adminUnlockModal"); }
    if (e.key === "Escape") { closeModals(); closeMobile(); }
    if (e.key === "Tab") {   // keep keyboard focus inside whichever dialog is open
      const box = $("#mobileNavDrawer").classList.contains("open") ? $("#mobileNavDrawer") : ($("#a11yComfortModal").classList.contains("open") ? $("#a11yComfortPanel") : null);
      if (box) {
        const f = $$("button, a[href], [tabindex]:not([tabindex='-1'])", box).filter((x) => x.offsetParent !== null);
        if (f.length) {
          const first = f[0], last = f[f.length - 1];
          if (e.shiftKey && (document.activeElement === first || !box.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
      }
    }
    if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches(".work-row-title[data-open]")) { e.preventDefault(); open(e.target.dataset.open); }
  });

  $("#adminForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if ($("#adminPassInput").value.trim() === String(ADMIN_PASSCODE)) { closeModals(); enableAdmin(); route(true); }
    else toast("Incorrect admin code.");
  });

  /* contact form → sent from the page through FormSubmit (same inbox as the Book Locator requests); email app only if that fails */
  (function () {
    const f = $("#contact-form"), note = $("#form-note"), sub = f.querySelector('button[type="submit"]');
    const to = (typeof INFO !== "undefined" && (INFO.contactFormTo || INFO.bookLocatorRequestTo)) || INFO.email;
    const say = (html, cls) => { note.className = "form-note" + (cls ? " " + cls : ""); note.innerHTML = html; };
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      let ok = true;
      ["name", "email", "message"].forEach((n) => { const el = f.elements[n]; const bad = !el.value.trim() || (n === "email" && !/^\S+@\S+\.\S+$/.test(el.value.trim())); el.classList.toggle("bad", bad); if (bad) ok = false; });
      if (!ok) { say("Please fill in your name, a valid email and a short message.", "err"); return; }
      if (f.elements._honey && f.elements._honey.value) return;     // a bot filled the hidden field
      const name = f.elements.name.value.trim(), email = f.elements.email.value.trim(), topic = f.elements.topic.value, msg = f.elements.message.value.trim();
      const subject = "[Portfolio] " + topic + ": " + name;
      sub.disabled = true; say("Sending your message…");
      try {
        const r = await fetch("https://formsubmit.co/ajax/" + encodeURI(to), {
          method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ name: name, email: email, topic: topic, message: msg, _subject: subject, _replyto: email, _template: "table", _captcha: "false" })
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || String(j.success) === "false") throw new Error(j.message || "failed");
        f.reset();
        say("Thanks, " + esc(name) + "! Your message was sent. I’ll reply to <b>" + esc(email) + "</b> soon.", "ok");
      } catch (err) {
        const body = msg + "\n\nFrom " + name + " (" + email + ")";
        say('Couldn’t send that from the page. <a href="mailto:' + INFO.email + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body) + '">Send it from your email app instead →</a>', "err");
      } finally { sub.disabled = false; }
    });
    f.addEventListener("input", (e) => e.target.classList && e.target.classList.remove("bad"));
  })();

  /* ============================================================
     7 · GEMINI-DESIGN INTERACTIONS (ASCII, glow, magnetic buttons)
     ============================================================ */
  let t = 0, mx = 0.5, my = 0.5, lastFrame = 0;

  /* ---------- Hero particle portrait (right side) ----------
     A full-bleed particle field that fills the whole box. The cut-out portrait is drawn as large, bright dots/symbols whose size
     follows the picture's light and shade (with local contrast so eyes, glasses and beard read); everything around it is a quiet
     field of tiny dots that ripples like a wave, so the face emerges from the field instead of sitting on an empty background.
     The whole thing is always moving (flow, sway, a sweeping highlight) and never fully static. Hover/touch disperses the particles
     (they flash orange while flying) and they drift back at their own pace. Touch screens get an automatic "ghost" sweep.
     config.js → PORTRAIT_STYLE = "dots" | "symbols". The picture is profile/hero-ascii (transparent PNG/WebP works best, any picture works).
     Falls back to the animated wave if the picture can't be read (e.g. the page is opened from disk with file://). */
  const AP = { ready: false, m: 0, cols: 0, rows: 0, px: -9999, py: -9999, inside: false, t0: 0, dpr: 1, touch: false };
  const RAMP = [" ", ".", ":", "-", "=", "+", "*", "#", "%", "@"];
  const SCRAM = ["/", "\\", "|", "<", ">", "{", "}", "[", "]", "0", "1", "$", "&", "?", "!", ";", "~", "^"];
  const DOTS = () => (typeof PORTRAIT_STYLE === "undefined" ? "scan" : PORTRAIT_STYLE) !== "symbols";   // config.js → PORTRAIT_STYLE = "dots" | "symbols"
  const CELL_ASPECT = () => (DOTS() ? 1 : 1.75);   // cell height / width
  const BOX_AR = 0.8;                                // the portrait box is 4:5
  function boxBlur(src, w, h, r) {                   // separable box blur
    const tmp = new Float32Array(src.length), out = new Float32Array(src.length);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let t = 0, n = 0; for (let k = -r; k <= r; k++) { const xx = x + k; if (xx >= 0 && xx < w) { t += src[y * w + xx]; n++; } } tmp[y * w + x] = t / n; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let t = 0, n = 0; for (let k = -r; k <= r; k++) { const yy = y + k; if (yy >= 0 && yy < h) { t += tmp[yy * w + x]; n++; } } out[y * w + x] = t / n; }
    return out;
  }
  /* ---------- Hero anatomy scan (default hero style: PORTRAIT_STYLE = "scan") ----------
     No photo: a skull, cervical spine and collar-bones are built procedurally as a voxel point cloud, like a depth / anatomy
     scanner. The structure is built up, turns left and right in true 3D (lit from one side, back faces hidden), then destructs
     and rebuilds in a loop. Blue tracking squares are pinned to anatomical landmarks with their names, plus a data readout and
     waveforms. Hover/touch pushes the voxels away; they spring back. */
  const SC = { on: false };
  const SC_COLORS = ["#2b2d31", "#4b4e54", "#7a7e85", "#aeb2b9", "#dadde1", "#ffffff"];   // shade ramp for points on a transparent / dark ground
  function skelField(x, y, z) {   // 0 = empty, 1 bone, 2 teeth, 3 vertebra, 4 clavicle / rib   (x right, y down, z toward the viewer)
    const q = (v) => v * v, ax = Math.abs(x);
    // carved first: eye sockets and the nasal opening
    if (q((ax - 0.3) / 0.2) + q((y + 0.02) / 0.17) + q((z - 0.72) / 0.32) < 1) return 0;
    if (q(x / 0.1) + q((y - 0.3) / 0.2) + q((z - 0.9) / 0.35) < 1) return 0;
    if (q(x / 0.17) + q((y - 0.14) / 0.1) + q((z - 0.86) / 0.3) < 1) return 0;
    // teeth: upper row on the maxilla, lower row on the jaw (with little gaps)
    if (y > 0.6 && y < 0.7 && z > 0.28) { const ex = x / 0.3, ez = (z - 0.28) / 0.42, e = Math.hypot(ex, ez); if (e > 0.86 && e < 1.1 && Math.sin(Math.atan2(ex, ez) * 9) > -0.55) return 2; }
    if (y > 0.74 && y < 0.82 && z > 0.05) { const ex = x / 0.36, ez = (z - 0.12) / 0.5, e = Math.hypot(ex, ez); if (e > 0.8 && e < 0.98 && Math.sin(Math.atan2(ex, ez) * 9 + 1) > -0.55) return 2; }
    // skull: cranium, face block, cheek bones, brow ridge
    if (y < 0.14 && q(x / 0.78) + q((y + 0.5) / 0.82) + q((z + 0.02) / 0.92) < 1) return 1;
    if (q(x / 0.46) + q((y - 0.32) / 0.42) + q((z - 0.5) / 0.42) < 1) return 1;
    if (q((ax - 0.62) / 0.16) + q((y - 0.1) / 0.12) + q((z - 0.28) / 0.4) < 1) return 1;
    if (q(x / 0.56) + q((y + 0.22) / 0.1) + q((z - 0.8) / 0.14) < 1) return 1;
    // lower jaw: U-shaped body, chin and the two rising rami
    if (y > 0.82 && y < 1.04 && z > -0.2) { const e = Math.hypot(x / 0.44, (z - 0.12) / 0.54); if (e > 0.82 && e < 1.1) return 1; }
    if (q(x / 0.15) + q((y - 0.94) / 0.11) + q((z - 0.64) / 0.12) < 1) return 1;
    if (q((ax - 0.5) / 0.06) + q((y - 0.5) / 0.4) + q((z + 0.16) / 0.16) < 1) return 1;
    // cervical spine: stacked vertebrae with spinous processes
    if (y > 0.62 && y < 1.3 && (y - 0.62) % 0.14 < 0.1) { if (q(x / 0.17) + q((z + 0.3) / 0.17) < 1) return 3; if (q(x / 0.05) + q((z + 0.58) / 0.13) < 1) return 3; }
    // collar-bones and the top ring of the rib cage
    for (const sg of [-1, 1]) {
      const bx = sg * 0.08, by = 1.1, bz = 0.22, cx = sg * 1.12, cy = 1.2, cz = -0.04, dx = cx - bx, dy = cy - by, dz = cz - bz;
      let t = ((x - bx) * dx + (y - by) * dy + (z - bz) * dz) / (dx * dx + dy * dy + dz * dz); t = Math.max(0, Math.min(1, t));
      if (Math.hypot(x - bx - dx * t, y - by - dy * t, z - bz - dz * t) < 0.055) return 4;
    }
    if (y > 1.22 && y < 1.29) { const e = Math.hypot(x / 0.66, (z - 0.02) / 0.5); if (e > 0.88 && e < 1.05) return 4; }
    return 0;
  }
  function buildSkeleton() {
    const Nx = innerWidth < 520 ? 50 : 66, X0 = -1.3, d = 2.6 / (Nx - 1), Y0 = -1.38, Ny = Math.ceil((1.32 - Y0) / d) + 1, Z0 = -1.15, Nz = Math.ceil((1.15 - Z0) / d) + 1;
    const occ = new Uint8Array(Nx * Ny * Nz), id = (ix, iy, iz) => (iz * Ny + iy) * Nx + ix;
    for (let iz = 0; iz < Nz; iz++) for (let iy = 0; iy < Ny; iy++) for (let ix = 0; ix < Nx; ix++) occ[id(ix, iy, iz)] = skelField(X0 + ix * d, Y0 + iy * d, Z0 + iz * d);
    const out = { Nx, Ny, Nz, d, X0, Y0, Z0, px: [], py: [], pz: [], nx: [], ny: [], nz: [], mat: [] };
    const at = (ix, iy, iz) => (ix < 0 || iy < 0 || iz < 0 || ix >= Nx || iy >= Ny || iz >= Nz) ? 0 : occ[id(ix, iy, iz)];
    for (let iz = 0; iz < Nz; iz++) for (let iy = 0; iy < Ny; iy++) for (let ix = 0; ix < Nx; ix++) {
      const m = occ[id(ix, iy, iz)]; if (!m) continue;
      if (at(ix - 1, iy, iz) && at(ix + 1, iy, iz) && at(ix, iy - 1, iz) && at(ix, iy + 1, iz) && at(ix, iy, iz - 1) && at(ix, iy, iz + 1)) continue;   // inside: skip
      let nx = 0, ny = 0, nz = 0;
      for (let dz = -2; dz <= 2; dz++) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (at(ix + dx, iy + dy, iz + dz)) { nx -= dx; ny -= dy; nz -= dz; }
      const nl = Math.hypot(nx, ny, nz) || 1;
      out.px.push(ix); out.py.push(iy); out.pz.push(iz); out.nx.push(nx / nl); out.ny.push(ny / nl); out.nz.push(nz / nl); out.mat.push(m);
    }
    return out;
  }
  async function initScan(cv, wrap) {
    const sk = buildSkeleton(), n = sk.px.length, cols = sk.Nx, rows = sk.Ny;
    Object.assign(SC, {
      cols, rows, n, sk,
      PX: Float32Array.from(sk.px), PY: Float32Array.from(sk.py), PZ: Float32Array.from(sk.pz), NX: Float32Array.from(sk.nx), NY: Float32Array.from(sk.ny), NZ: Float32Array.from(sk.nz),
      T: new Float32Array(n), R: new Float32Array(n), R2: new Float32Array(n), DL: new Float32Array(n), DD: new Float32Array(n),
      OX: new Float32Array(n), OY: new Float32Array(n), VX: new Float32Array(n), VY: new Float32Array(n),
      SX: new Float32Array(n), SY: new Float32Array(n), SW: new Float32Array(n), SH: new Float32Array(n), B: new Uint8Array(n), E: new Float32Array(n), G: new Float32Array(n), NZR: new Float32Array(n),
      bIdx: [0, 1, 2, 3, 4, 5].map(() => new Uint32Array(n)), bCnt: new Uint32Array(6),
      cx0: (cols - 1) / 2, cy0: (-0.1 - sk.Y0) / sk.d, cz0: (0 - sk.Z0) / sk.d
    });
    const tone = [0, 0.55, 0.95, 0.5, 0.6];
    for (let k = 0; k < n; k++) {
      SC.T[k] = tone[sk.mat[k]]; SC.R[k] = Math.random(); SC.R2[k] = Math.random();
      SC.DL[k] = (SC.PY[k] / rows) * 2.3 + Math.random() * 0.35; SC.DD[k] = (SC.PX[k] / cols) * 1.7 + Math.random() * 0.4;
    }
    // tracking markers pinned to anatomical landmarks (snapped to the nearest surface voxel)
    const LM = [["orbit.L", -0.3, -0.02, 0.78], ["orbit.R", 0.3, -0.02, 0.78], ["glabella", 0, -0.2, 0.86], ["nasal_aperture", 0, 0.3, 0.95], ["zygomatic", 0.66, 0.1, 0.3], ["maxilla", 0, 0.5, 0.7],
      ["mandible", 0.5, 0.9, 0.35], ["mental_protub.", 0, 1.0, 0.72], ["cranium", 0.3, -1.1, 0.1], ["sagittal_suture", 0, -1.3, 0], ["C1–C7", 0, 0.95, -0.4], ["clavicle", 0.6, 1.17, 0.1], ["temporal", -0.74, -0.3, 0.1], ["occipital", 0, -0.5, -0.94]];
    SC.marks = LM.map((p) => {
      let best = 0, bd = 1e9; for (let k = 0; k < n; k++) { const dd = (sk.X0 + sk.px[k] * sk.d - p[1]) ** 2 + (sk.Y0 + sk.py[k] * sk.d - p[2]) ** 2 + (sk.Z0 + sk.pz[k] * sk.d - p[3]) ** 2; if (dd < bd) { bd = dd; best = k; } }
      return { k: best, name: p[0], x: 0, y: 0, lag: 0.12 + Math.random() * 0.1 };
    });
    SC.debris = []; const right = []; for (let k = 0; k < n; k++) if (SC.PX[k] / cols > 0.6) right.push(k);
    for (let i = 0; i < 240 && right.length; i++) SC.debris.push({ k: right[(Math.random() * right.length) | 0], ph: Math.random(), r: Math.random() });
    SC.nums = []; SC.numT = 0; SC.dpr = Math.min(2, devicePixelRatio || 1); SC.touch = window.matchMedia("(hover: none)").matches;
    SC.on = true; AP.scan = true; AP.ready = true; AP.t0 = performance.now(); AP.px = AP.py = -9999; AP.inside = false;
    sizeScan(true);
    wrap.classList.add("scan-mode"); const vp = wrap.closest(".ascii-viewport"); if (vp) vp.classList.add("scan-clear"); $("#asciiRenderPre").hidden = true; cv.hidden = false;
    const local2 = (e) => { const r = cv.getBoundingClientRect(); AP.px = ((e.clientX - r.left) / r.width) * cv.width; AP.py = ((e.clientY - r.top) / r.height) * cv.height; AP.inside = true; };
    const leave = () => { AP.inside = false; AP.px = AP.py = -9999; };
    wrap.addEventListener("mousemove", local2); wrap.addEventListener("mouseenter", local2); wrap.addEventListener("mouseleave", leave);
    wrap.addEventListener("touchstart", (e) => local2(e.touches[0]), { passive: true });
    wrap.addEventListener("touchmove", (e) => local2(e.touches[0]), { passive: true });
    wrap.addEventListener("touchend", leave); wrap.addEventListener("touchcancel", leave);
    let last = 0;
    if ("ResizeObserver" in window) new ResizeObserver(() => { const w = wrap.clientWidth; if (Math.abs(w - last) > 1) { last = w; sizeScan(false); } }).observe(wrap); else window.addEventListener("resize", () => sizeScan(false));
    drawScan(performance.now(), !comfort.motion);
  }
  function sizeScan(intro) {
    const cv = $("#asciiPortrait"), wrap = cv.parentElement, dpr = SC.dpr;
    const W = Math.round(Math.max(200, wrap.clientWidth || 320) * dpr), H = Math.round(W * 1.25);
    cv.width = W; cv.height = H; SC.W = W; SC.H = H;
    SC.cell = (W * 0.84) / SC.cols; SC.x0 = W / 2; SC.y0 = H * 0.1; SC.scy = SC.y0 + SC.cy0 * SC.cell;
    if (intro) SC.t0 = performance.now();
    drawScan(performance.now(), !comfort.motion);
  }
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  function drawScan(now, still) {
    if (!SC.on) return;
    const cv = $("#asciiPortrait"), ctx = cv.getContext("2d"), W = SC.W, H = SC.H, dpr = SC.dpr, cell = SC.cell, n = SC.n, cols = SC.cols;
    const s = still ? 6 : (now - SC.t0) / 1000;
    ctx.globalAlpha = 1; ctx.clearRect(0, 0, W, H);
    let pxx = AP.px, pyy = AP.py, active = AP.inside;
    if (!active && SC.touch && !still && s > 3) { const ph0 = (s - 3) % 8, dur = 2.6; if (ph0 < dur) { const u = ph0 / dur; pxx = W * (0.15 + 0.7 * u); pyy = H * (0.36 + 0.15 * Math.sin(u * 6.283)); active = true; } }
    const R = W * 0.19, R2 = R * R;
    const yaw = still ? 0.5 : 0.85 * Math.sin(s * 0.45) + 0.12 * Math.sin(s * 1.1 + 1), pit = still ? 0.05 : 0.09 * Math.sin(s * 0.31);
    const c = Math.cos(yaw), sn = Math.sin(yaw), cp = Math.cos(pit), sp = Math.sin(pit);
    const yawV = still ? 0 : Math.abs(0.38 * Math.cos(s * 0.45) + 0.13 * Math.cos(s * 1.1 + 1));
    const D = cols * cell * 3.4, bob = still ? 0 : Math.sin(s * 0.8) * cell * 0.7;
    const Lx = -0.52, Ly = -0.5, Lz = 0.69, bCnt = SC.bCnt; bCnt.fill(0);
    const { PX, PY, PZ, NX, NY, NZ, T, R: RR, R2: RR2, DL, DD, E, G: GG, OX, OY, VX, VY, SX, SY, SW, SH, B, NZR, bIdx } = SC;
    const CYC = 12.5, tD = 8.4, ph = still ? 5 : s % CYC;   // one cycle: built (0–3.4 s), held (to 8.4 s), destructs (to ~11.5 s)
    const halfW = cols * cell * 0.5, cx0 = SC.cx0, cy0 = SC.cy0, cz0 = SC.cz0;
    for (let k = 0; k < n; k++) {
      const mx = (PX[k] - cx0) * cell, my = (PY[k] - cy0) * cell, mz = (PZ[k] - cz0) * cell;
      const x1 = mx * c + mz * sn, z1 = -mx * sn + mz * c, y2 = my * cp - z1 * sp, z2 = my * sp + z1 * cp, f = 1 / (1 - z2 / D);
      // normal turns with the head; faces turned away are hidden
      const nx1 = NX[k] * c + NZ[k] * sn, nz1 = -NX[k] * sn + NZ[k] * c, ny2 = NY[k] * cp - nz1 * sp, nz2 = NY[k] * sp + nz1 * cp;
      NZR[k] = nz2;
      let sx = SC.x0 + x1 * f, sy = SC.scy + (y2 + bob) * f;
      let pw = cell * 0.98 * f, ph2 = cell * 0.94 * f;
      // ragged right edge: voxels break away to the right and thin out
      const un = x1 / halfW, nzz = 0.5 + 0.5 * Math.sin(s * 0.5 + RR[k] * 6.283);
      const dd = still ? 0 : smooth(0, 1, (un - 0.8 + 0.3 * nzz) / 0.35);
      if (dd > 0) { sx += dd * (2 + 8 * RR[k]) * cell; sy += (RR2[k] - 0.6) * dd * 4 * cell; const sh = 1 - 0.7 * dd; pw *= sh; ph2 *= sh; }
      const fy = PY[k] / SC.rows; if (fy > 0.88) { const sh = 1 - (fy - 0.88) / 0.12 * 0.75; pw *= sh; ph2 *= sh; }
      // build: voxels stream in from scattered places, top to bottom; destruct: they break away left → right, drift off and vanish
      let e = 1, g = 0;
      if (!still) {
        e = smooth(0, 1, (ph - DL[k]) / 1.0); g = smooth(0, 1, (ph - tD - DD[k]) / 1.5);
        if (e < 1) { sx += (RR[k] - 0.5) * W * 0.9 * (1 - e); sy += (RR2[k] - 0.5) * H * 0.5 * (1 - e); }
        if (g > 0) { sx += g * (4 + 16 * RR[k]) * cell; sy += (RR2[k] - 0.5) * g * 14 * cell + g * g * 7 * cell * RR2[k]; const sh = 1 - 0.85 * g; pw *= sh; ph2 *= sh; }
        if (e < 1) { const sh = 0.35 + 0.65 * e; pw *= sh; ph2 *= sh; }
      }
      E[k] = e; GG[k] = g;
      if (nz2 < -0.08 || e <= 0.01 || g >= 0.995) { SW[k] = 0; SH[k] = 0; continue; }
      // pointer: push away, spring back
      let ox = OX[k], oy = OY[k], vx = VX[k], vy = VY[k];
      if (active) { const dx = sx + ox - pxx, dy = sy + oy - pyy, d2 = dx * dx + dy * dy; if (d2 < R2) { const dist = Math.sqrt(d2) + 0.001, ff = 1 - dist / R, pu = ff * ff * 2.8 * dpr; vx += (dx / dist) * pu + (Math.random() - 0.5) * ff * 1.8 * dpr; vy += (dy / dist) * pu + (Math.random() - 0.5) * ff * 1.8 * dpr; } }
      vx += -ox * 0.07; vy += -oy * 0.07; vx *= 0.86; vy *= 0.86; ox += vx; oy += vy; OX[k] = ox; OY[k] = oy; VX[k] = vx; VY[k] = vy;
      sx += ox; sy += oy; SX[k] = sx; SY[k] = sy; SW[k] = pw; SH[k] = ph2;
      // shading: material tone + a light from the upper left + a little depth cue
      const lam = nx1 * Lx + ny2 * Ly + nz2 * Lz;
      let it = 0.22 + 0.4 * T[k] + 0.6 * (lam - 0.3) + 0.25 * (z2 / halfW); it = Math.min(1, Math.max(0, it)); it = Math.pow(it, 0.9);
      const fly = Math.abs(vx) + Math.abs(vy); if (fly > 0.8) it = Math.min(1, it + 0.5);
      const bkt = Math.min(5, (it * 6) | 0); B[k] = bkt; bIdx[bkt][bCnt[bkt]++] = k;
    }
    for (let bk = 0; bk < 6; bk++) { ctx.fillStyle = SC_COLORS[bk]; const arr = bIdx[bk], cnt = bCnt[bk]; for (let i = 0; i < cnt; i++) { const k = arr[i], w = SW[k], h = SH[k]; ctx.fillRect(SX[k] - w / 2, SY[k] - h / 2, w, h); } }
    // debris: fragments that drift off to the right and fade away
    if (!still) {
      ctx.fillStyle = "#cfd3d9";
      for (const p of SC.debris) {
        const t = (s * 0.16 + p.ph) % 1, k = p.k; if (E[k] < 0.9 || SW[k] === 0) continue; const sz = Math.max(1, cell * (0.75 * (1 - t) + 0.12));
        ctx.globalAlpha = Math.min(1, (1 - t) * 1.3) * 0.9;
        ctx.fillRect(SX[k] + t * W * 0.42 * (0.35 + p.r), SY[k] + (p.r - 0.55) * t * H * 0.22 + Math.sin(s * 2.5 + p.ph * 9) * cell * 0.5, sz, sz * 0.7);
      }
      ctx.globalAlpha = 1;
    }
    // blue tracking squares pinned to anatomical landmarks, with their names
    const ms = 9 * dpr; ctx.font = (10 * dpr) + "px 'JetBrains Mono', ui-monospace, Menlo, monospace"; ctx.textBaseline = "alphabetic";
    SC.marks.forEach((m, i) => {
      if (E[m.k] < 0.95 || GG[m.k] > 0.05 || NZR[m.k] < 0.15 || SW[m.k] === 0) { m.x = 0; return; }   // only while built and facing the viewer
      const tx = SX[m.k], ty = SY[m.k]; if (!m.x) { m.x = tx; m.y = ty; } m.x += (tx - m.x) * m.lag; m.y += (ty - m.y) * m.lag;
      ctx.fillStyle = "#2f6bff"; ctx.fillRect(m.x - ms / 2, m.y - ms / 2, ms, ms);
      ctx.lineWidth = 3 * dpr; ctx.strokeStyle = "rgba(8,9,12,0.9)"; ctx.strokeText(m.name, m.x + 8 * dpr, m.y - 7 * dpr); ctx.fillStyle = "#8fc0ff"; ctx.fillText(m.name, m.x + 8 * dpr, m.y - 7 * dpr);
    });
    // scan lines + status while building / destructing
    if (!still) {
      let status, pct;
      if (ph < 3.4) { status = "RECONSTRUCT"; pct = Math.min(1, ph / 3.2); } else if (ph < tD) { status = "STRUCTURE LOCK"; pct = 1; } else if (ph < tD + 3.2) { status = "DECAY"; pct = Math.min(1, (ph - tD) / 3.1); } else { status = "RESET"; pct = 0; }
      if (ph < 3.0) { const yy = SC.y0 + (ph / 2.65) * SC.rows * cell; ctx.fillStyle = "rgba(47,107,255,0.2)"; ctx.fillRect(W * 0.1, yy - 7 * dpr, W * 0.8, 14 * dpr); ctx.fillStyle = "#4d84ff"; ctx.fillRect(W * 0.1, yy, W * 0.8, Math.max(1, 1.5 * dpr)); }
      if (ph >= tD && ph < tD + 2.4) { const xx = SC.x0 + ((ph - tD) / 1.9 - 0.5) * cols * cell; ctx.fillStyle = "rgba(255,255,255,0.3)"; ctx.fillRect(xx - 6 * dpr, H * 0.1, 12 * dpr, H * 0.68); ctx.fillStyle = "rgba(255,255,255,0.9)"; ctx.fillRect(xx, H * 0.1, Math.max(1, 1.5 * dpr), H * 0.68); }
      ctx.font = (10 * dpr) + "px 'JetBrains Mono', ui-monospace, Menlo, monospace"; ctx.fillStyle = "rgba(96,165,255,0.95)";
      ctx.fillText("skeleton.mesh // " + status + (status === "RESET" || status === "STRUCTURE LOCK" ? "" : " " + Math.round(pct * 100) + "%"), 18 * dpr, 24 * dpr);
      ctx.fillText("yaw " + yaw.toFixed(2) + "  pitch " + pit.toFixed(2), 18 * dpr, 38 * dpr);
    }
    const pBoost = (ph < 3.4 || (ph >= tD && ph < tD + 3.2)) ? 1.4 : 0;
    // data readout (top right) and waveforms (bottom)
    if (!still && now - SC.numT > 130) { SC.numT = now; SC.nums = []; for (let i = 0; i < 6; i++) SC.nums.push(String((Math.random() * 9e6) | 0).padStart(6, "0")); }
    ctx.fillStyle = "rgba(255,255,255,0.75)"; ctx.font = (9 * dpr) + "px 'JetBrains Mono', ui-monospace, Menlo, monospace";
    (SC.nums.length ? SC.nums : ["866809", "223545", "654325", "017335", "791780", "912306"]).forEach((t, i) => ctx.fillText(t, W - 58 * dpr, 34 * dpr + i * 12 * dpr));
    const wx = W * 0.2, ww = W * 0.6, wy = H * 0.845; ctx.fillStyle = "#fff";
    for (let i = 0; i < 70; i++) { const amp = 0.25 + 0.75 * Math.abs(Math.sin(i * 1.7 + s * 9) * Math.sin(i * 0.37 - s * 3)), hh = (1.5 + 9 * amp * (0.35 + 6 * yawV * 0.5 + pBoost + (active ? 1.2 : 0))) * dpr; ctx.fillRect(wx + (i / 70) * ww, wy - hh / 2, Math.max(1, dpr), hh); }
    ctx.strokeStyle = "rgba(255,255,255,0.95)"; ctx.lineWidth = Math.max(1, dpr); ctx.beginPath();
    for (let i = 0; i <= 90; i++) { const x = wx + (i / 90) * ww, y = H * 0.893 + (Math.sin(i * 0.9 + s * 4) * 1.6 + Math.sin(i * 2.3 - s * 6) * 1.2) * dpr; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.stroke(); ctx.fillStyle = "rgba(255,255,255,0.9)"; ctx.fillRect(W * 0.62, H * 0.93, 14 * dpr, dpr); ctx.fillRect(W * 0.72, H * 0.93, 18 * dpr, dpr);
    ctx.fillStyle = "rgba(96,165,255,0.9)"; ctx.fillText("scan " + (s % 100).toFixed(1) + "s", W * 0.2, H * 0.94);
  }

  async function initPortrait() {
    const cv = $("#asciiPortrait"), wrap = $("#asciiViewportBox");
    if (!cv) return;
    const fallback = () => { cv.hidden = true; const p = $("#asciiRenderPre"); if (p) p.hidden = false; };
    const style = typeof PORTRAIT_STYLE === "undefined" ? "ascii" : PORTRAIT_STYLE;
    if (style === "ascii") return fallback();   // the original ASCII wave field (pure text, no canvas)
    const vpEl = wrap.closest(".ascii-viewport"); if (vpEl) vpEl.classList.remove("ascii-classic");
    { const lb = (sel, txt) => { const e = $(sel); if (e) e.textContent = txt; };
      if (style === "scan") { lb("#heroTag", "// ANATOMY.SCAN_01"); lb("#heroFootL", "POINT CLOUD · LIVE"); lb("#heroFootR", "HOVER TO DISPERSE"); }
      else { lb("#heroTag", "// PIXEL.RENDER_01"); lb("#heroFootL", "PORTRAIT → PIXELS · LIVE"); lb("#heroFootR", "HOVER TO SCATTER"); } }
    try {
      if (style === "scan") return await initScan(cv, wrap);   // anatomy scan: needs no picture
      const url = (await findImage("profile/hero-ascii")) || (await findImage("profile/portrait"));
      if (!url) return fallback();
      const im = new Image(); im.src = url; await im.decode();
      const cols = DOTS() ? (innerWidth < 520 ? 52 : 72) : (innerWidth < 520 ? 54 : 76);
      const rows = Math.round(cols / (BOX_AR * CELL_ASPECT()));
      // cover-fit the picture into the box (face centred, top-aligned, shoulders bleed off the edges)
      const iw = im.naturalWidth, ih = im.naturalHeight; let sw, sh;
      if (iw / ih > BOX_AR) { sh = ih; sw = sh * BOX_AR; } else { sw = iw; sh = Math.min(ih, sw / BOX_AR); }
      const sx = Math.max(0, Math.min(iw - sw, iw * 0.5 - sw / 2)), sy = 0;
      const off = document.createElement("canvas"); off.width = cols; off.height = rows;
      const octx = off.getContext("2d", { willReadFrequently: true });
      octx.clearRect(0, 0, cols, rows);
      octx.drawImage(im, sx, sy, sw, sh, 0, 0, cols, rows);
      const raw = octx.getImageData(0, 0, cols, rows).data;       // throws on file:// → fallback
      const N = cols * rows, lum = new Float32Array(N), alp = new Float32Array(N), wl = new Float32Array(N);
      for (let q = 0; q < N; q++) {
        alp[q] = raw[q * 4 + 3] / 255;
        lum[q] = (0.299 * raw[q * 4] + 0.587 * raw[q * 4 + 1] + 0.114 * raw[q * 4 + 2]) / 255;
        wl[q] = lum[q] * alp[q];
      }
      const bn = boxBlur(wl, cols, rows, 3), bd = boxBlur(alp, cols, rows, 3);   // local average of light (figure only)
      const bgCell = [], figCell = [], figG = [], figA = [];
      for (let q = 0; q < N; q++) {
        const gx = q % cols, gy = (q / cols) | 0;
        if (alp[q] < 0.5) { if ((gx + 2 * gy) % 3 === 0) bgCell.push(q); continue; }
        const local = bd[q] > 0.05 ? bn[q] / bd[q] : lum[q];
        let l = (lum[q] - 0.12) / 0.8 + 1.15 * (lum[q] - local);              // tone + local contrast
        l = Math.min(1, Math.max(0, l)); l = Math.pow(l * l * (3 - 2 * l), 1.15);
        figCell.push(q); figG.push(2 + Math.min(6, Math.floor(l * 6.999))); figA.push(0.66 + 0.34 * l);
      }
      const nb = bgCell.length, nf = figCell.length, m = nb + nf;
      AP.cell = Uint32Array.from(bgCell.concat(figCell)); AP.G = new Uint8Array(m); AP.A = new Float32Array(m);
      for (let q = 0; q < nf; q++) { AP.G[nb + q] = figG[q]; AP.A[nb + q] = figA[q]; }
      for (let q = 0; q < nb; q++) { AP.G[q] = 1; AP.A[q] = 0.3; }
      AP.cols = cols; AP.rows = rows; AP.m = m; AP.nb = nb;
      AP.touch = window.matchMedia("(hover: none)").matches;
      AP.dpr = Math.min(2, devicePixelRatio || 1);
      Object.assign(AP, {
        X: new Float32Array(m), Y: new Float32Array(m), VX: new Float32Array(m), VY: new Float32Array(m),
        HX: new Float32Array(m), HY: new Float32Array(m), K: new Float32Array(m), D: new Float32Array(m), DL: new Float32Array(m),
        PH: new Float32Array(m), ON: new Uint8Array(m), C: new Uint8Array(m)
      });
      for (let q = 0; q < m; q++) { AP.K[q] = 0.03 + Math.random() * 0.07; AP.D[q] = 0.8 + Math.random() * 0.1; AP.C[q] = AP.G[q]; AP.PH[q] = Math.random() * 6.2832; }
      AP.t0 = performance.now(); AP.ready = true;
      try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch (e) { /* ignore */ }
      sizePortrait(true);
      $("#asciiRenderPre").hidden = true; cv.hidden = false;
      const local2 = (e) => { const r = cv.getBoundingClientRect(); AP.px = ((e.clientX - r.left) / r.width) * cv.width; AP.py = ((e.clientY - r.top) / r.height) * cv.height; AP.inside = true; };
      const leave = () => { AP.inside = false; AP.px = AP.py = -9999; };
      wrap.addEventListener("mousemove", local2);
      wrap.addEventListener("mouseenter", local2);
      wrap.addEventListener("mouseleave", leave);
      wrap.addEventListener("touchstart", (e) => local2(e.touches[0]), { passive: true });
      wrap.addEventListener("touchmove", (e) => local2(e.touches[0]), { passive: true });
      wrap.addEventListener("touchend", leave);
      wrap.addEventListener("touchcancel", leave);
      let last = 0;
      const ro = "ResizeObserver" in window ? new ResizeObserver(() => { const w = wrap.clientWidth; if (Math.abs(w - last) > 1) { last = w; sizePortrait(false); } }) : null;
      if (ro) ro.observe(wrap); else window.addEventListener("resize", () => sizePortrait(false));
      drawPortrait(performance.now(), !comfort.motion);
    } catch (e) { fallback(); }
  }
  function sizePortrait(intro) {
    if (!AP.ready) return;
    const cv = $("#asciiPortrait"), wrap = cv.parentElement, dpr = AP.dpr;
    const w = Math.max(200, wrap.clientWidth || 320);
    const cw = (w * dpr) / AP.cols, ch = cw * CELL_ASPECT();
    cv.width = Math.round(cw * AP.cols); cv.height = Math.round(ch * AP.rows);
    AP.cw = cw; AP.ch = ch;
    // sprite atlas: every symbol (or dot size) drawn once, then stamped per particle
    const gw = Math.ceil(cw) + 2, gh = Math.ceil(ch) + 2, all = RAMP.concat(SCRAM);
    const at = document.createElement("canvas"); at.width = gw * all.length; at.height = gh;
    const actx = at.getContext("2d");
    if (DOTS()) {
      // dots: size follows brightness (RAMP index 1..9); the "scramble" slots are bigger dots in the accent orange
      all.forEach((g, i) => {
        if (i === 0) return;
        const lvl = i < 10 ? i / 9 : 0.45 + ((i - 10) % 6) / 9, r = Math.max(0.45 * dpr, cw * 0.47 * Math.sqrt(lvl));
        actx.fillStyle = i < 10 ? "#fff" : "#f06430";
        actx.beginPath(); actx.arc(i * gw + gw / 2, gh / 2, r, 0, 6.2832); actx.fill();
      });
    } else {
      actx.fillStyle = "#fff"; actx.textAlign = "center"; actx.textBaseline = "middle";
      actx.font = "600 " + Math.round(ch * 0.82) + "px 'JetBrains Mono', ui-monospace, Menlo, monospace";
      all.forEach((g, i) => { if (g !== " ") actx.fillText(g, i * gw + gw / 2, gh / 2 + ch * 0.04); });
    }
    AP.atlas = at; AP.gw = gw; AP.gh = gh;
    const cols = AP.cols, W = cv.width, H = cv.height;
    for (let q = 0; q < AP.m; q++) {
      const c = AP.cell[q];
      AP.HX[q] = ((c % cols) + 0.5) * cw; AP.HY[q] = (((c / cols) | 0) + 0.5) * ch;
      if (intro && comfort.motion) {   // start scattered, stream in at their own moment
        AP.X[q] = AP.HX[q] + (Math.random() - 0.5) * W * 1.4; AP.Y[q] = AP.HY[q] + (Math.random() - 0.5) * H * 1.4;
        AP.VX[q] = AP.VY[q] = 0; AP.ON[q] = 0;
        AP.DL[q] = Math.random() * 0.9 + (Math.hypot(AP.HX[q] - W / 2, AP.HY[q] - H * 0.4) / W) * 0.8;
        AP.C[q] = 10 + ((Math.random() * SCRAM.length) | 0);
      } else { AP.X[q] = AP.HX[q]; AP.Y[q] = AP.HY[q]; AP.VX[q] = AP.VY[q] = 0; AP.ON[q] = 1; AP.DL[q] = 0; AP.C[q] = AP.G[q]; }
    }
    drawPortrait(performance.now(), !comfort.motion);
  }
  function drawPortrait(now, still) {
    if (AP.scan) return drawScan(now, still);
    if (!AP.ready || !AP.atlas) return;
    const cv = $("#asciiPortrait"), ctx = cv.getContext("2d"), W = cv.width, H = cv.height;
    const s = (now - AP.t0) / 1000, dpr = AP.dpr, m = AP.m, nb = AP.nb, gw = AP.gw, gh = AP.gh, atlas = AP.atlas, cw = AP.cw, dots = DOTS();
    const R = W * 0.17, R2 = R * R;
    const { X, Y, VX, VY, HX, HY, K, D, DL, ON, C, G, A, PH } = AP;
    ctx.globalAlpha = 1; ctx.clearRect(0, 0, W, H);
    let pxx = AP.px, pyy = AP.py, active = AP.inside;
    if (!active && AP.touch && !still && s > 2.6) {
      const ph = (s - 2.6) % 7, dur = 2.4;
      if (ph < dur) { const u = ph / dur; pxx = W * (0.12 + 0.76 * u); pyy = H * (0.42 + 0.22 * Math.sin(u * Math.PI * 2)); active = true; }
    }
    const swayX = Math.sin(s * 0.33) * cw * 1.0, swayY = Math.cos(s * 0.27) * cw * 0.6;
    const band = (((s * 0.16) % 1.5) - 0.25) * H;                           // a highlight travels top → bottom
    for (let q = 0; q < m; q++) {
      const fig = q >= nb;
      let x, y, al, c;
      if (still) { x = X[q] = HX[q]; y = Y[q] = HY[q]; ON[q] = 1; C[q] = G[q]; }
      else {
        if (!ON[q]) { if (s < DL[q]) continue; ON[q] = 1; }
        const hx = HX[q], hy = HY[q];
        // flow field: the field ripples widely, the figure only breathes so it stays readable
        const amp = fig ? cw * (0.22 + 0.5 * (0.5 + 0.5 * Math.sin(hx * 0.012 + s * 0.35) * Math.cos(hy * 0.014 - s * 0.28))) : cw * 0.55;
        const ox = swayX * (fig ? 1 : 0.5) + (Math.sin(hy * 0.021 + s * 0.9 + PH[q] * 0.3) + Math.sin((hx + hy) * 0.012 - s * 0.6)) * amp * 0.75;
        const oy = swayY * (fig ? 1 : 0.5) + (Math.cos(hx * 0.022 + s * 0.8) + Math.cos((hy - hx) * 0.013 + s * 0.5 + PH[q] * 0.2)) * amp * 0.75;
        let vx = VX[q], vy = VY[q];
        x = X[q]; y = Y[q];
        vx += (hx + ox - x) * K[q]; vy += (hy + oy - y) * K[q];
        if (active) {
          const dx = x - pxx, dy = y - pyy, d2 = dx * dx + dy * dy;
          if (d2 < R2) {
            const d = Math.sqrt(d2) + 0.001, f = 1 - d / R, push = f * f * 2.6 * dpr;
            vx += (dx / d) * push + (Math.random() - 0.5) * f * 1.8 * dpr; vy += (dy / d) * push + (Math.random() - 0.5) * f * 1.8 * dpr;
          }
        }
        vx *= D[q]; vy *= D[q]; x += vx; y += vy; X[q] = x; Y[q] = y; VX[q] = vx; VY[q] = vy;
        const sp = Math.abs(vx) + Math.abs(vy);
        if (sp > 1.1) { if (Math.random() < 0.3) C[q] = 10 + ((Math.random() * SCRAM.length) | 0); }   // scramble while flying
        else if (sp < 0.45) {
          if (fig) {   // the figure shimmers one step up/down the ramp (symbols mode also sparkles a random symbol)
            const k = Math.sin(s * 1.9 + PH[q] * 5);
            C[q] = (!dots && k > 0.992) ? 10 + (((PH[q] * 37) | 0) % SCRAM.length) : k > 0.6 ? Math.min(RAMP.length - 1, G[q] + 1) : k < -0.6 ? Math.max(2, G[q] - 1) : G[q];
          } else {     // the field: size ripples as a travelling wave
            const w = 0.5 + 0.5 * Math.sin(hx * 0.04 + hy * 0.028 - s * 0.9) * Math.cos(hy * 0.03 + s * 0.45);
            C[q] = 1 + Math.min(2, Math.floor(w * 2.99)); A[q] = 0.2 + 0.32 * w;
          }
        }
      }
      al = A[q];
      if (!still && !fig) { /* field alpha already set */ }
      c = C[q];
      if (c === 0) continue;
      const px = (x - gw / 2) | 0, py = (y - gh / 2) | 0;
      if (px < -gw || py < -gh || px > W || py > H) continue;
      if (!still) { const bd = Math.abs(HY[q] - band); if (bd < 8 * dpr) al = Math.min(1, al + (1 - bd / (8 * dpr)) * (fig ? 0.35 : 0.3)); }
      if (c >= 10) al = Math.max(al, 0.85);
      ctx.globalAlpha = al;
      ctx.drawImage(atlas, c * gw, 0, gw, gh, px, py, gw, gh);
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- Camera mode: the visitor as shaded pixels ----------
     The face is a 3D surface rebuilt from the 478 face landmarks and lit by a virtual light, so every pixel's brightness
     comes from its shadow (eye sockets, under the nose, lips) and never from the camera picture. The body is the
     silhouette, shaded the same way. Smiling warms the pixels, opening the mouth sprays pixels, blinking glitches. */
  const CAM_STYLE = "mirror";   // "mirror" = the whole visitor in ASCII; "scan" = shaded face pixels (needs USE_FACE in camera-fx.js)
  const CAM = { flo: 0, fhi: 1, buf: null, hud: null, parts: [], energy: 0, glitch: 0, lastBlink: 0, pbuf: null, off2: null };
  function drawCamHud(pre) {
    const hud = CAM.hud; if (!hud) return;
    if (CAM_STYLE !== "scan") { if (hud.width) { hud.getContext("2d").clearRect(0, 0, hud.width, hud.height); } return; }
    const wrap = hud.parentElement, dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = wrap.clientWidth, H = wrap.clientHeight;
    if (hud.width !== Math.round(W * dpr) || hud.height !== Math.round(H * dpr)) { hud.width = Math.round(W * dpr); hud.height = Math.round(H * dpr); }
    const ctx = hud.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    if (!(window.HeroCam && HeroCam.active)) { CAM.energy = 0; CAM.parts.length = 0; return; }
    const pw = pre.clientWidth, ph = pre.clientHeight, cell = pw < 380 ? 4 : 5, cols = Math.floor(pw / cell), rows = Math.floor(ph / cell);
    const body = (CAM.pbuf = HeroCam.sample(cols, rows, pw, ph, CAM.pbuf)); if (!body) return;
    const sc = HeroCam.scene(), now = performance.now() / 1000, B = sc ? sc.blend : { jaw: 0, smile: 0, blink: 0 };
    CAM.energy += (Math.min(1, B.smile * 1.1) - CAM.energy) * 0.1;
    if (B.blink > 0.55 && now - CAM.lastBlink > 0.4) { CAM.glitch = 1; CAM.lastBlink = now; }
    CAM.glitch *= 0.88;
    // 1 · light the face mesh on a tiny canvas, one pixel per cell
    let face = null;
    if (sc && sc.conn.tri && sc.conn.tri.length) {
      const o = CAM.off2 || (CAM.off2 = document.createElement("canvas")), oc = o.getContext("2d", { willReadFrequently: true });
      if (o.width !== cols || o.height !== rows) { o.width = cols; o.height = rows; }
      oc.setTransform(1, 0, 0, 1, 0, 0); oc.clearRect(0, 0, cols, rows); oc.setTransform(1 / cell, 0, 0, 1 / cell, 0, 0);
      const P = sc.pts, T = sc.conn.tri, Lx = -0.35, Ly = -0.45, Lz = 0.82;     // light from the upper left, in front
      const order = [];                                                       // paint far triangles first
      for (let t = 0; t < T.length; t += 3) order.push([P[T[t] * 3 + 2] + P[T[t + 1] * 3 + 2] + P[T[t + 2] * 3 + 2], t]);
      order.sort((a, b) => a[0] - b[0]);
      for (const [, t] of order) {
        const a = T[t] * 3, b = T[t + 1] * 3, c = T[t + 2] * 3;
        const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
        let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const nl = Math.hypot(nx, ny, nz) || 1;
        nx /= nl; ny /= nl; nz /= nl; if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
        const lit = Math.max(0, nx * Lx + ny * Ly + nz * Lz), v = Math.round(255 * Math.min(1, 0.06 + Math.pow(lit, 1.6) * 0.98));
        oc.fillStyle = "rgb(" + v + "," + v + "," + v + ")"; oc.beginPath(); oc.moveTo(P[a], P[a + 1]); oc.lineTo(P[b], P[b + 1]); oc.lineTo(P[c], P[c + 1]); oc.closePath(); oc.fill(); oc.strokeStyle = oc.fillStyle; oc.lineWidth = 0.6 * cell; oc.stroke();
      }
      const dark = (idx, rr) => { oc.fillStyle = "rgba(0,0,0,0.75)"; idx.forEach((i) => { oc.beginPath(); oc.arc(P[i * 3], P[i * 3 + 1], rr, 0, Math.PI * 2); oc.fill(); }); };
      if (sc.n >= 478) { const eh = Math.abs(P[145 * 3 + 1] - P[159 * 3 + 1]); dark([468, 473], Math.max(cell * 0.6, eh * 0.55)); }   // pupils sit in shadow
      face = oc.getImageData(0, 0, cols, rows).data;
    }
    // 2 · draw every cell as a square pixel whose brightness is its shade
    const warm = CAM.energy, ox = pre.offsetLeft, oy = pre.offsetTop;
    const r0 = 232, g0 = 226, b0 = 213, r1 = 240, g1 = 100, b1 = 48;                 // off-white → accent when smiling
    const glitchRow = CAM.glitch > 0.05 ? Math.floor((now * 37) % rows) : -99;
    for (let y = 0; y < rows; y++) {
      const shift = Math.abs(y - glitchRow) < 3 ? Math.round((Math.random() - 0.5) * 8 * CAM.glitch) : 0;
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x, sx = x - shift; if (sx < 0 || sx >= cols) continue;
        const si = y * cols + sx; let v = 0;
        const fa = face ? face[si * 4 + 3] : 0;
        if (fa > 60) v = (face[si * 4] / 255) * (fa / 255);
        else { const p = body.p[si]; if (p > 0.3) v = 0.07 + 0.16 * p * (1 - Math.abs(y / rows - 0.6) * 0.6) + (body.m[si] > 0.45 ? 0.15 * body.m[si] : 0); }
        if (v < 0.04) continue;
        const k = Math.min(1, warm * v * 1.4);
        ctx.fillStyle = "rgb(" + Math.round((r0 + (r1 - r0) * k) * v) + "," + Math.round((g0 + (g1 - g0) * k) * v) + "," + Math.round((b0 + (b1 - b0) * k) * v) + ")";
        ctx.fillRect(ox + x * cell, oy + y * cell, cell - 1, cell - 1);
      }
    }
    // 3 · open mouth → pixels spray out; smile → pixels float up off the cheeks
    if (sc) {
      const P = sc.pts, mouth = [(P[13 * 3] + P[14 * 3]) / 2, (P[13 * 3 + 1] + P[14 * 3 + 1]) / 2];
      if (B.jaw > 0.3 && CAM.parts.length < 160) for (let k = 0; k < 1 + B.jaw * 4; k++) { const an = Math.PI / 2 + (Math.random() - 0.5) * 2.2, sp = 1 + Math.random() * 3 * B.jaw; CAM.parts.push({ x: mouth[0], y: mouth[1], vx: Math.cos(an) * sp * (Math.random() < 0.5 ? -1 : 1), vy: Math.sin(an) * sp * 0.6, life: 1 }); }
      if (B.smile > 0.45 && CAM.parts.length < 160 && Math.random() < B.smile) [234, 454].forEach((i) => CAM.parts.push({ x: P[i * 3], y: P[i * 3 + 1], vx: (i === 234 ? -1 : 1) * (0.6 + Math.random()), vy: -0.5 - Math.random(), life: 1 }));
    }
    const acc = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#f06430";
    ctx.fillStyle = acc;
    CAM.parts = CAM.parts.filter((q) => { q.x += q.vx; q.y += q.vy; q.vy += 0.04; q.life -= 0.022; if (q.life <= 0) return false; ctx.globalAlpha = q.life; ctx.fillRect(ox + Math.round(q.x / cell) * cell, oy + Math.round(q.y / cell) * cell, cell - 1, cell - 1); return true; });
    ctx.globalAlpha = 1;
    // 4 · small live expression meters (they tell visitors what to try)
    if (sc) {
      ctx.font = "500 9px 'JetBrains Mono', monospace"; ctx.textAlign = "left"; ctx.textBaseline = "bottom";
      const meter = (name, v, row) => { const yy = oy + ph - 6 - row * 13; ctx.fillStyle = "rgba(9,9,11,0.75)"; ctx.fillRect(ox + 2, yy - 11, 142, 12); ctx.fillStyle = "#a39e93"; ctx.fillText(name, ox + 6, yy); let bar = ""; for (let k = 0; k < 8; k++) bar += k < Math.round(v * 8) ? "▮" : "▯"; ctx.fillStyle = v > 0.4 ? acc : "#e8e2d5"; ctx.fillText(bar, ox + 52, yy); };
      meter("SMILE", Math.min(1, B.smile * 1.2), 2); meter("MOUTH", Math.min(1, B.jaw * 1.5), 1); meter("BLINK", B.blink, 0);
    }
  }
  /* ---------- Book Locator: request the prototype link by email ---------- */
  function initBookLocatorRequest() {
    const btn = $("#blRequestBtn"), form = $("#blRequestForm"), input = $("#blRequestEmail"), note = $("#blRequestNote");
    if (!btn || !form) return;
    const to = (typeof INFO !== "undefined" && INFO.bookLocatorRequestTo) || "bediprashant143@gmail.com";
    const owner = (typeof INFO !== "undefined" && INFO.email) || "bediprashant143@gmail.com";
    btn.addEventListener("click", () => {
      const open = form.hidden; form.hidden = !open; btn.setAttribute("aria-expanded", String(open));
      if (open) setTimeout(() => input.focus(), 30);
    });
    const say = (html, cls) => { note.className = "form-note" + (cls ? " " + cls : ""); note.innerHTML = html; };
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = input.value.trim(), sub = form.querySelector('button[type="submit"]');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { input.classList.add("bad"); say("Please enter a valid email address.", "err"); input.focus(); return; }
      input.classList.remove("bad");
      if (form.elements._honey.value) return;          // a bot filled the hidden field
      sub.disabled = true; say("Sending your request…");
      const mailto = "mailto:" + owner + "?subject=" + encodeURIComponent("Book Locator prototype access") + "&body=" + encodeURIComponent("Hi Prashant, please send the Book Locator prototype link to " + email + ".");
      try {
        const r = await fetch("https://formsubmit.co/ajax/" + encodeURI(to), {
          method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ email: email, request: "Book Locator prototype access", page: location.href, _subject: "Book Locator prototype access request from " + email, _template: "table", _captcha: "false", _replyto: email })
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || String(j.success) === "false") throw new Error(j.message || "failed");
        form.classList.add("sent");
        say("Thanks! Your request is in. I’ll send the prototype link to <b>" + esc(email) + "</b> soon.", "ok");
      } catch (err) {
        say('Couldn’t send that automatically. <a href="' + mailto + '">Email me your request instead →</a>', "err");
      } finally { sub.disabled = false; }
    });
  }

  function initCamMode() {
    const btn = $("#heroCamBtn"), wrap = $("#asciiViewportBox"), pre = $("#asciiRenderPre");
    if (!btn || !wrap || !pre || !window.HeroCam) return;
    if (!HeroCam.supported || pre.hidden) { btn.hidden = true; return; }
    btn.hidden = false;
    const hud = document.createElement("canvas"); hud.className = "hero-cam-hud"; hud.setAttribute("aria-hidden", "true"); wrap.appendChild(hud); CAM.hud = hud;
    const footL = $("#heroFootL"), footR = $("#heroFootR"), tag = $("#heroTag");
    const orig = { l: footL.textContent, r: footR.textContent, tag: tag.textContent };
    const ui = (state) => {
      btn.classList.toggle("on", state === "on"); btn.setAttribute("aria-pressed", state === "on" ? "true" : "false");
      btn.textContent = state === "on" ? "◉ CAMERA ON" : state === "wait" ? "◌ STARTING…" : "○ CAMERA MODE";
      if (state === "on") {
        tag.textContent = "// SUBJECT.TRACK_01";
        footL.textContent = HeroCam.mode === "ai" ? "AI: ON-DEVICE BODY TRACKING" : "MODE: ON-DEVICE MOTION TRACKING";
        footR.textContent = "TRY: WAVE · MOVE · LEAN IN";
      } else { tag.textContent = orig.tag; footL.textContent = orig.l; footR.textContent = orig.r; }
    };
    const on = async (auto) => {
      if (!comfort.motion) { if (!auto) toast("Turn Motion on in Accessibility to use camera mode"); return; }
      ui("wait");
      try { await HeroCam.start(); ui("on"); if (!auto) toast(HeroCam.mode === "ai" ? "Camera mode on. Tracked on your device, nothing is uploaded" : "Camera mode on (motion only). Nothing is uploaded"); }
      catch (e) { HeroCam.stop(false); ui("off"); if (!auto) toast(e && e.name === "NotAllowedError" ? "Camera permission was blocked, showing the standard field" : "No camera available, showing the standard field"); }
    };
    CAM.off = () => { HeroCam.stop(); ui("off"); drawCamHud(pre); };
    /* the camera only runs while the home page is showing; it comes back on its own when the visitor returns */
    window.addEventListener("hashchange", () => setTimeout(() => {
      const home = document.body.classList.contains("on-overview");
      if (!home && HeroCam.active) { HeroCam.stop(false); CAM.resume = true; ui("off"); }
      else if (home && CAM.resume) { CAM.resume = false; on(true); }
    }, 350));
    btn.addEventListener("click", () => { if (HeroCam.active) { HeroCam.stop(); ui("off"); drawCamHud(pre); } else if (!HeroCam.starting) on(false); });
    HeroCam.shouldAutoStart().then((yes) => { if (yes) on(true); });
  }

  /* ASCII hero: the character grid is computed from the box, so the wave always fills it with the same margin on every side */
  const ASC = { w: 0, h: 0, cols: 48, rows: 24, cw: 0 };
  function fitAscii(pre) {
    const w = pre.clientWidth, h = pre.clientHeight, cam = !!(window.HeroCam && HeroCam.active);
    if (!w || !h) return ASC;
    if (w === ASC.w && h === ASC.h && cam === ASC.cam) return ASC;
    ASC.w = w; ASC.h = h; ASC.cam = cam;
    const fs = cam ? (w < 380 ? 7 : 8) : w < 300 ? 8 : w < 380 ? 9 : w < 520 ? 10 : 11;
    pre.style.fontSize = fs + "px"; pre.style.letterSpacing = "0px"; pre.style.lineHeight = Math.round(fs * 1.1) + "px";
    const probe = document.createElement("span"); probe.style.cssText = "position:absolute;visibility:hidden;white-space:pre"; probe.textContent = "M".repeat(40); pre.appendChild(probe);
    const cw = probe.getBoundingClientRect().width / 40; probe.remove();
    const lh = Math.round(fs * 1.1);
    ASC.cols = Math.max(12, Math.floor(w / cw)); ASC.rows = Math.max(6, Math.floor(h / lh));
    pre.style.letterSpacing = ((w - ASC.cols * cw) / ASC.cols).toFixed(3) + "px";   // spread the leftover pixels so the edges are even
    pre.style.lineHeight = (h / ASC.rows).toFixed(3) + "px";
    return ASC;
  }
  function frame(now) {
    requestAnimationFrame(frame);
    if (!comfort.motion || document.hidden) return;
    if (AP.ready && document.body.classList.contains("on-overview")) drawPortrait(now);   // full frame-rate for the pixels
    if (CAM.hud && document.body.classList.contains("on-overview")) { const pre0 = $("#asciiRenderPre"); if (pre0 && !pre0.hidden) drawCamHud(pre0); }
    if (now - lastFrame < 42) return;
    lastFrame = now; t += 0.06;
    if (!document.body.classList.contains("on-overview")) return;
    const pre = $("#asciiRenderPre"), bg = $("#homepageBgAsciiPre");
    const chars = ".:-=+*#%@";
    if (pre && !pre.hidden) {
      const g = fitAscii(pre), cols = g.cols, rows = g.rows; let out = "";
      const cam = window.HeroCam && HeroCam.active ? (CAM.buf = HeroCam.sample(cols, rows, pre.clientWidth, pre.clientHeight, CAM.buf)) : null;
      let cx = mx, cy = my, llo = 0, lhi = 1;
      if (cam) {   // contrast is stretched over the visitor only, so they read in any room light
        const hist = new Uint16Array(32); let cnt = 0;
        for (let i = 0; i < cam.p.length; i++) if (cam.p[i] > 0.3) { hist[Math.min(31, Math.floor(cam.l[i] * 32))]++; cnt++; }
        if (cnt > 20) { let acc = 0, lo = -1, hi = 31; for (let b = 0; b < 32; b++) { acc += hist[b]; if (lo < 0 && acc > cnt * 0.04) lo = b; if (acc >= cnt * 0.97) { hi = b; break; } } llo = Math.max(0, lo) / 32; lhi = Math.max(llo + 0.08, (hi + 1) / 32); }
        if (cam.hasFace) {   // the face gets its own contrast so its light and shade show more detail
          let fl = 1, fh = 0; for (let i = 0; i < cam.z.length; i++) if (cam.z[i] > 0.5) { const l = cam.l[i]; if (l < fl) fl = l; if (l > fh) fh = l; }
          CAM.flo = fl; CAM.fhi = Math.max(fl + 0.1, fh);
        }
      }
      if (cam) { const f = cam.map(HeroCam.face); if (f) { cx = f.x + f.w / 2; cy = f.y + f.h / 2; } }   // the ripple follows the visitor's face
      for (let y = 0; y < rows; y++) { const ny = y / rows - 0.5;
        const shift = cam ? Math.round(Math.sin(y * 0.32 + t * 2.4) * 1.4 + (Math.random() < 0.03 ? (Math.random() - 0.5) * 6 : 0)) : 0;   // rows slide on a wave, with the odd glitch
        for (let x = 0; x < cols; x++) {
        const nx = (x / cols - 0.5) * (cols / rows) * 0.5 , dx = (x / cols - 0.5) - (cx - 0.5) * 0.65, dy = ny - (cy - 0.5) * 0.65, d = Math.sqrt(dx * dx + dy * dy);
        let w = Math.sin((x / cols - 0.5) * 9 + t) * Math.cos(ny * 8 - t * 0.8) + Math.sin(d * 16 - t * 2.2) * 0.65;
        let v = Math.max(0, Math.min(1, (w + 1.65) / 3.3));
        if (cam) {
          const sx = Math.max(0, Math.min(cols - 1, x + shift)), k = y * cols + sx;
          const p = cam.p[k], m = cam.m[k];
          const l = Math.max(0, Math.min(1, (cam.l[k] - llo) / (lhi - llo)));
          v = v * 0.24;                                                  // the wave field keeps running behind the visitor
          if (p > 0.3) {                                                 // the visitor: their light and shade, as characters, rippled by the wave
            v = 0.34 + Math.pow(l, 0.85) * 0.62 + 0.06 * Math.sin(x * 0.5 + y * 0.2 - t * 3);   // never darker than the field, so the whole figure reads
            const fz = cam.z[k];
            if (fz > 0) {                                                // face: local contrast + shadows at eyes, brows, nose and lips
              const fl = Math.max(0, Math.min(1, (cam.l[k] - CAM.flo) / (CAM.fhi - CAM.flo)));
              const fv = (0.42 + fl * 0.55) * (1 - cam.s[k] * 0.72);
              v = v + (fv - v) * fz;
            }
            if (m > 0.5) v = Math.max(v, 0.75 + m * 0.25);               // movement flares to the densest characters
          } else if (p > 0.15) v = Math.max(v, 0.26);                    // soft edge
        }
        out += chars[Math.floor(Math.max(0, Math.min(1, v)) * (chars.length - 1))];
      } out += "\n"; }
      pre.textContent = out;
    }
    if (bg) {
      const bgc = "  · . : + ", cols = Math.max(96, Math.ceil(innerWidth / 11)), rows = Math.max(42, Math.ceil(innerHeight / 20)); let o = "";
      for (let y = 0; y < rows; y++) { for (let x = 0; x < cols; x++) { const v = Math.sin(x * 0.14 + t * 0.45) + Math.cos(y * 0.2 - t * 0.35); o += bgc[Math.max(0, Math.min(bgc.length - 1, Math.floor(((v + 2) / 4) * (bgc.length - 1))))]; } o += "\n"; }
      bg.textContent = o;
    }
  }
  function initFx() {
    const box = $("#asciiViewportBox");
    box.addEventListener("mousemove", (e) => { const r = box.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width; my = (e.clientY - r.top) / r.height; });
    const ring = $("#largePointerRing"), amb = $("#homepageAmbientBg");
    document.addEventListener("mousemove", (e) => { ring.style.left = e.clientX + "px"; ring.style.top = e.clientY + "px"; amb.style.setProperty("--bg-mx", e.clientX + "px"); amb.style.setProperty("--bg-my", e.clientY + "px"); });
    requestAnimationFrame(frame);

    const SEL = ".btn, .nav-btn, .a11y-btn, .filter-pill, .view-mode-btn, .mobile-menu-toggle";
    document.addEventListener("mouseover", (e) => { const b = e.target.closest(SEL); if (!b) return; const from = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest(SEL) : null; if (b !== from) scramble(b); });
    document.addEventListener("mousemove", (e) => {
      const b = e.target.closest && e.target.closest(".btn"); if (!b) return;
      const r = b.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      b.style.setProperty("--mx", x + "px"); b.style.setProperty("--my", y + "px");
      if (comfort.motion) { b.style.setProperty("--tx", (((x / r.width) - 0.5) * 5).toFixed(1) + "px"); b.style.setProperty("--ty", (((y / r.height) - 0.5) * 4).toFixed(1) + "px"); }
    });
    document.addEventListener("mouseout", (e) => { const b = e.target.closest && e.target.closest(".btn"); if (b) { b.style.setProperty("--tx", "0px"); b.style.setProperty("--ty", "0px"); } });
  }
  function scramble(el) {
    if (!comfort.motion || el.children.length > 0) return;
    const orig = el.dataset.scrambleOrig || el.textContent.trim(); el.dataset.scrambleOrig = orig;
    if (el.textContent.trim() !== orig && !el._sc) { el.dataset.scrambleOrig = el.textContent.trim(); }
    const o = el.dataset.scrambleOrig;
    if (el._sc) cancelAnimationFrame(el._sc);
    const G = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/+-*#", keep = new Set([" ", "[", "]", "/", "→", "←", "↗", "↓", "·", "@", ".", "(", ")", "-", "+", ",", "—"]);
    const total = Math.max(12, Math.min(22, o.length)); let f = 0;
    (function step() {
      f++; const n = Math.floor((f / total) * o.length); let s = "";
      for (let i = 0; i < o.length; i++) s += i < n || keep.has(o[i]) ? o[i] : G[Math.floor(Math.random() * G.length)];
      el.textContent = s;
      if (f < total) el._sc = requestAnimationFrame(step); else { el.textContent = o; el._sc = null; }
    })();
  }

  function updateScrollEffects() {
    const d = document.documentElement, max = d.scrollHeight - d.clientHeight;
    $("#scrollLine").style.width = (max > 0 ? (scrollY / max) * 100 : 0) + "%";
    const cards = $$("#homeWorkList .work-row-card");
    cards.forEach((c, i) => {
      const nx = cards[i + 1];
      if (!nx || innerWidth <= 900 || !comfort.motion) { c.style.transform = ""; c.style.opacity = "1"; return; }
      const r = c.getBoundingClientRect(), n = nx.getBoundingClientRect();
      const ov = Math.max(0, Math.min(1, (r.bottom - n.top) / r.height));
      c.style.transform = "scale(" + (1 - ov * 0.035).toFixed(4) + ")"; c.style.opacity = String(Math.max(0.55, 1 - ov * 0.35));
    });
    countUp();
  }

  function clocks() {
    try {
      const s = new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
      $("#heroLiveClock").textContent = "// LOCAL TIME " + s + " IST · CHANDIGARH, IN";
      $("#footerLiveClock").textContent = "// LOCAL TIME " + s + " IST (GMT+5:30)";
    } catch (e) { /* ignore */ }
  }

  /* ============================================================
     8 · START
     ============================================================ */
  function start() {
    if (reduceMQ.matches) { document.body.classList.add("reduced-motion"); $("#comfortMotionCard").classList.remove("active"); $("#comfortMotionState").textContent = "Off"; }
    const params = new URLSearchParams(location.search);
    let sess = false; try { sess = localStorage.getItem("pb_admin") === "1"; } catch (e) { /* ignore */ }
    if (params.get("admin") === String(ADMIN_PASSCODE) || sess) enableAdmin(true);
    renderStats();
    renderHome();
    renderWork();
    hydrateStatic();
    initFx();
    initPortrait();
    initCamMode();
    initBookLocatorRequest();
    clocks(); setInterval(clocks, 1000);
    window.addEventListener("hashchange", () => route());
    window.addEventListener("scroll", updateScrollEffects, { passive: true });
    window.addEventListener("resize", updateScrollEffects);
    route();
    updateScrollEffects();
  }
  start();
})();
