// Haq service worker: the app opens from the copy saved on the phone after the first visit.
// Each build has its own cache, so its pages, code, pack list and packs always match. A new
// build installs in the background and takes over as soon as it is ready; "Update now" then
// reloads into it. The update check (no-store) always asks the network.
const CACHE = "haq-__BUILD_ID__";
const SHELL = [
  "./", "./index.html", "./report.html", "./compliance.html", "./style.css",
  "./common.js", "./engine.js", "./compliance.js", "./map.js", "./map-engine.js", "./report.js", "./report-engine.js",
  "./benefits.html", "./scam.html", "./scam.js", "./scam-engine.js", "./scam-i18n.js", "./community.html", "./privacy.html", "./benefits.js", "./benefits-engine.js", "./i18n.js", "./how.js", "./draft.js", "./nav.js", "./places-in.js", "./icons.js", "./chrome.js", "./search.js", "./describe.js", "./describe-ui.js", "./i18n-text.js", "./i18n-es.js", "./i18n-fr.js", "./i18n-de.js", "./theme.js", "./home.js", "./tips.js", "./logo.svg",
  "./icon.svg", "./app.webmanifest", "./examples/sample-privacy-notice.md",
];

self.addEventListener("install", (e) => {
  // App files plus every rule pack listed in the manifest, so all modules work offline.
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    await c.addAll(SHELL.map((u) => new Request(u, { cache: "reload" })));
    try {
      const res = await fetch("./manifest.json", { cache: "no-store" });
      if (!res.ok) throw 0; // never keep an error page as the pack list (it would switch the pack checks off)
      await c.put("./manifest.json", res.clone());
      const { packs = [] } = await res.json();
      await c.addAll(packs.map((p) => new Request(`./${p.path}`, { cache: "reload" })));
    } catch { /* packs are cached on first use instead */ }
  }).then(() => self.skipWaiting())); // take over at once, so a fixed build reaches everyone
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || e.request.cache === "no-store") return;
  const save = (res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(url.origin + url.pathname, copy)); } return res; };
  const cached = () => caches.match(e.request, { ignoreSearch: true });
  // Only a page falls back to Home; a missing file stays missing, so it is never read as a web page.
  // The host redirects /page.html to /page; a page answered with a redirected response fails
  // to load (ERR_FAILED), so it is handed over as a plain response.
  const plain = (r) => (r && r.redirected ? new Response(r.body, { status: r.status, statusText: r.statusText, headers: r.headers }) : r);
  e.respondWith(cached().then((hit) => plain(hit) || fetch(e.request).then(save).then(plain))
    .catch(() => (e.request.mode === "navigate" ? caches.match("./index.html").then(plain) : Response.error())));
});
