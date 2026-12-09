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
  if ((e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey)) { e.preventDefault(); open(""); }
});

// Large titles get smaller once you scroll, like iOS.
let ticking = false;
addEventListener("scroll", () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => { document.documentElement.classList.toggle("scrolled", scrollY > 24); ticking = false; });
}, { passive: true });

// No page transition while a sheet or dialog is open (browsers refuse it then).
addEventListener("pageswap", (e) => { if (document.querySelector("dialog[open]")) e.viewTransition?.skipTransition(); });

build();
hydrateIcons();
