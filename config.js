/* ============================================================
   CONFIG.JS — personal info & site settings
   (Case studies come from behance-feed.js automatically —
    see README.md. Images use fixed paths — see assets/images/README.md)
   ============================================================ */

const INFO = {
  name:        "Prashant Bedi",
  title:       "Senior Product & UI/UX Designer",
  email:       "bediprashant143@gmail.com",
  phone:       "+91 8360174105",
  phoneLink:   "+918360174105",
  location:    "Chandigarh, India",
  behance:     "https://www.behance.net/grafiction",
  linkedin:    "https://www.linkedin.com/in/prashant-kumar-028828169/",
  instagram:   "https://www.instagram.com/shots.by.prashant",
  instaHandle: "@shots.by.prashant",
  /* Contact form + Book Locator "request access" form: both are emailed to you through FormSubmit (formsubmit.co, free, no account).
     The very first request sends you an activation email — click it once and every request after that arrives in your inbox.
     After activating, you can replace your address below with the random alias FormSubmit gives you, to keep it out of the code. */
  bookLocatorRequestTo: "bediprashant143@gmail.com",
  defaultRole: "UIX Designer"
};

/* Hero look: "ascii" (the original animated ASCII wave field — default), "scan" (3D anatomy skull point cloud),
   "dots" / "symbols" (particle looks built from your portrait photo). */
const PORTRAIT_STYLE = "ascii";

/* How many case studies the Work page lists (newest first). The rest live on Behance. */
const WORK_LIMIT = 8;

/* How many NEWEST case studies show on the home page.
   Older ones live on the Work page only — nothing to delete. */
const HOME_LIMIT = 4;

/* Home page numbers. target:"cases" is counted automatically from Behance. */
const STATS = [
  { target: 7,       suffix: "+", label: "// YEARS IN PRODUCT DESIGN" },
  { target: 50,      suffix: "+", label: "// PRODUCTS SHIPPED" },
  { target: 8,       suffix: "",  label: "// DESIGNERS LED" },
  { target: "cases", suffix: "",  label: "// CASE STUDIES PUBLISHED" }
];

/* Admin Mode = a private helper for placing images (Ctrl+Shift+A, ?admin=<code>,
   or triple-click the logo). It is a convenience, NOT security: it only
   previews pictures in YOUR browser and downloads them under the right file
   name. Change the code if you like. */
const ADMIN_PASSCODE = "2025";
