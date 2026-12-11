// The navigation bar and search button markup, shared by nav.js and the build.
import { icon } from "./icons.js";

const ICONS = { home: "home", report: "shield", scam: "alert", benefits: "landmark", compliance: "doc", community: "chat" };

export const ITEMS = [
  ["home", "./", "nav.home", "Home"],
  ["report", "report.html", "nav.report", "Report"],
  ["scam", "scam.html", "nav.scam", "Scam"],
  ["benefits", "benefits.html", "nav.schemes", "Schemes"],
  ["compliance", "compliance.html", "nav.check", "Compliance"],
  ["community", "community.html", "nav.forum", "Community"],
];

export function navHtml(page) {
  return `<nav class="appnav" aria-label="Haq">${ITEMS.map(([id, href, key, label]) => `<a href="${href}"${id === page ? ' aria-current="page"' : ""}>${icon(ICONS[id])}<span data-i18n="${key}">${label}</span></a>`).join("")}</nav>`;
}

export const SEARCH_BUTTON = `<button type="button" class="btn ghost small srch-btn" data-search aria-label="Search"><span data-icon="search"></span><span class="srch-l" data-i18n="search.open">Search</span><kbd aria-hidden="true">/</kbd></button>`;

export const SEARCH_PILL = `<button type="button" class="srch-pill" data-search><span data-icon="search"></span><span data-i18n="search.pill">Search Haq</span></button>`;
