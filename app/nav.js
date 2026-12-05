// The app navigation: a pill bar under the header on wide screens, and a
// bottom tab bar on phones, like a native app. Imported by common.js before
// i18n.js, so its labels are translated with the rest of the page.

import { icon, hydrateIcons } from "./icons.js";

const ICONS = { home: "home", report: "shield", benefits: "landmark", compliance: "doc", community: "chat" };

const ITEMS = [
  ["home", "./", "nav.home", "Home"],
  ["report", "report.html", "nav.report", "Report"],
  ["benefits", "benefits.html", "nav.schemes", "Schemes"],
  ["compliance", "compliance.html", "nav.check", "Check"],
  ["community", "community.html", "nav.forum", "Community"],
];

function currentPage() {
  const last = location.pathname.split("/").pop().replace(/\.html$/, "");
  return !last || last === "index" ? "home" : last;
}

function build() {
  if (document.querySelector(".appnav")) return;
  const page = currentPage();
  const nav = document.createElement("nav");
  nav.className = "appnav";
  nav.setAttribute("aria-label", "Haq");
  nav.innerHTML = ITEMS.map(([id, href, key, label]) => `<a href="${href}"${id === page ? ' aria-current="page"' : ""}>${icon(ICONS[id])}<span data-i18n="${key}">${label}</span></a>`).join("");
  const top = document.querySelector("header.top .wrap");
  if (top) top.appendChild(nav);
  else document.body.prepend(nav);
  document.body.classList.add("has-appnav");
}

build();
hydrateIcons();
