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
  if (!title || !("IntersectionObserver" in window)) return;
  const bar = document.createElement("div");
  bar.className = "minibar";
  bar.setAttribute("aria-hidden", "true");
  const label = document.createElement("span");
  bar.append(label);
  document.body.append(bar);
  // The short page name from the tab bar (Report, Schemes…) fits a phone; the big title may not.
  const sync = () => { label.textContent = (document.querySelector('.appnav [aria-current="page"] span') || title).textContent.trim(); };
  sync();
  new MutationObserver(sync).observe(title, { childList: true, subtree: true, characterData: true });
  new IntersectionObserver(([e]) => bar.classList.toggle("on", !e.isIntersecting && e.boundingClientRect.top < 0)).observe(title);
}

// No page transition while a sheet or dialog is open (browsers refuse it then).
addEventListener("pageswap", (e) => { if (document.querySelector("dialog[open]")) e.viewTransition?.skipTransition(); });

// The red strip shows the emergency number of the country picked on the Scam page
// (kept on this device). India keeps 112, 181, 1098 and SOS. Numbers come from the
// Scam pack at build time.
const EMERGENCY = {/*__EMERGENCY__*/};
function emergencyStrip() {
  let c = ""; try { c = localStorage.getItem("haq.country") || ""; } catch { /* storage blocked: India */ }
  const num = EMERGENCY[c], strip = document.querySelector(".emergency");
  if (!strip || c === "IN" || !/^[0-9]{2,6}$/.test(num || "")) return;
  strip.innerHTML = `<strong data-i18n="emergency.text">In danger right now?</strong> <span data-i18n="em.call">Call</span> <a href="tel:${num}">${num}</a>.`;
}

build();
hydrateIcons();
miniBar();
emergencyStrip();
