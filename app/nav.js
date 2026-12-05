// The app navigation: a pill bar under the header on wide screens, and a
// bottom tab bar on phones, like a native app. Imported by common.js before
// i18n.js, so its labels are translated with the rest of the page.

const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  report: '<path d="M12 3 4 6v6c0 4.4 3.4 8.3 8 9 4.6-.7 8-4.6 8-9V6z"/><path d="M12 8v4m0 3.5v.5"/>',
  benefits: '<path d="M3 10 12 4l9 6"/><path d="M5 10v8m4-8v8m6-8v8m4-8v8M3 20h18"/>',
  compliance: '<path d="M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="m9 14 2 2 4-4"/>',
  community: '<path d="M21 12a8 8 0 0 1-11.8 7L4 20l1.1-4.4A8 8 0 1 1 21 12z"/>',
};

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
  nav.innerHTML = ITEMS.map(([id, href, key, label]) => `<a href="${href}"${id === page ? ' aria-current="page"' : ""}><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[id]}</svg><span data-i18n="${key}">${label}</span></a>`).join("");
  const top = document.querySelector("header.top .wrap");
  if (top) top.appendChild(nav);
  else document.body.prepend(nav);
  document.body.classList.add("has-appnav");
}

build();
