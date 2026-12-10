// Haq service worker: lets the app work offline after the first visit.
// Online: always the latest files from the network (and a fresh copy is cached).
// Offline: the cached copy of the app and every rule pack.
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
    await c.addAll(SHELL);
    try {
      const res = await fetch("./manifest.json");
      await c.put("./manifest.json", res.clone());
      const { packs = [] } = await res.json();
      await c.addAll(packs.map((p) => `./${p.path}`));
    } catch { /* packs are cached on first use instead */ }
  }).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  // Network first for everything, so an update never mixes old and new files.
  // The cache is used only when offline.
  e.respondWith(fetch(e.request).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((hit) => {
    if (hit) return hit;
    // Only a page falls back to Home; a missing file stays missing, so it is never read as a web page.
    return e.request.mode === "navigate" ? caches.match("./index.html") : Response.error();
  })));
});
