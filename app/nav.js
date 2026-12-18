// The app navigation: a pill bar at the top on wide screens, and a bottom tab
// bar on phones, like a native app. The build puts the bar and the search button
// into each page, so they show with the first paint; this script only fills them
// in if a page was opened without the build (for example during development).
// Imported by common.js before i18n.js, so its labels are translated with the page.

import { hydrateIcons } from "./icons.js";
import { navHtml, SEARCH_BUTTON, SEARCH_PILL } from "./chrome.js";

function currentPage() {
  const last = location.pathname.split("/").pop().replace(/\.html$/, "");
  return !last || last === "index" ? "home" : last;
}

function build() {
  const page = currentPage();
  if (!document.querySelector(".appnav")) {
    const bar = document.querySelector("header.top .topbar");
    if (bar) bar.insertAdjacentHTML("afterend", SEARCH_PILL + navHtml(page));
    else document.body.insertAdjacentHTML("afterbegin", navHtml(page));
  }
  const right = document.querySelector("header.top .topright");
  if (right && !right.querySelector("[data-search]")) right.insertAdjacentHTML("afterbegin", SEARCH_BUTTON);
  document.body.classList.add("has-appnav");
}

// Search loads only when someone opens it, so pages stay light.
const open = (q) => import("./search.js").then((m) => m.openSearch(q));
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-search]");
  if (b) { e.preventDefault(); open(b.dataset.search || ""); }
});
document.addEventListener("keydown", (e) => {
  const el = document.activeElement;
  const typing = /^(input|textarea|select)$/i.test(el?.tagName || "") || el?.isContentEditable;
  if (document.querySelector("dialog.srch[open]")) return;
  const key = (e.key || "").toLowerCase();
  if ((key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey)) { e.preventDefault(); open(""); }
});

// Large titles, like iOS: once the big title scrolls away, a small glass bar shows it at the top.
let ticking = false;
addEventListener("scroll", () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => { document.documentElement.classList.toggle("scrolled", scrollY > 24); ticking = false; });
}, { passive: true });
function miniBar() {
  const title = document.querySelector("h1.page-title, .hero h1, main h1");
  if (!title || document.querySelector(".nx-top") || !("IntersectionObserver" in window)) return; // the home page has its own top bar
  const bar = document.createElement("div");
  bar.className = "minibar";
  bar.setAttribute("aria-hidden", "true");
  const label = document.createElement("span");
  bar.append(label);
  document.body.append(bar);
  // It sits just under the red help strip, which stays on screen (--strip is its height).
  const place = () => { const s = document.querySelector("body > .emergency"); document.documentElement.style.setProperty("--strip", (s ? s.offsetHeight : 0) + "px"); };
  place();
  // The short page name from the tab bar (Report, Schemes…) fits a phone; the big title may not.
  const sync = () => { label.textContent = (document.querySelector('.appnav [aria-current="page"] span') || title).textContent.trim(); };
  sync();
  new MutationObserver(sync).observe(title, { childList: true, subtree: true, characterData: true });
  new IntersectionObserver(([e]) => { place(); bar.classList.toggle("on", !e.isIntersecting && e.boundingClientRect.top < 0); }).observe(title);
}

// No page transition while a sheet or dialog is open (browsers refuse it then).
addEventListener("pageswap", (e) => { if (document.querySelector("dialog[open]")) e.viewTransition?.skipTransition(); });
// A link that jumps to a section (#step1, #map) scrolls while the page loads, which would cancel the animation with an error.
addEventListener("pagereveal", (e) => { if (location.hash) e.viewTransition?.skipTransition(); });

build();
hydrateIcons();
miniBar();

// On a phone the sample picker folds into one line, so the first question is not pushed below the fold.
// The picker, its handlers and "Start over" stay the same elements; only where they sit changes.
if (matchMedia("(max-width:720px)").matches) {
  document.querySelectorAll(".example-bar").forEach((bar) => {
    const b = bar.querySelector(".eb-label b"), reset = bar.querySelector(".eb-reset");
    if (!b || bar.closest(".ex-wrap")) return;
    const wrap = document.createElement("div"), fold = document.createElement("details"), sum = document.createElement("summary");
    wrap.className = "ex-wrap"; fold.className = "ex-fold";
    sum.append(b.cloneNode(true));
    bar.before(wrap);
    fold.append(sum, bar);
    wrap.append(fold);
    if (reset) wrap.append(reset);
  });
}
