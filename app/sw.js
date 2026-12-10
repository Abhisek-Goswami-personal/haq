// Haq service worker: makes the app open from the phone after the first visit.
// Each build has its own cache, so the app files in it always match each other. They are
// served from the phone at once; a new build installs in the background and is used from
// the next open. Only the pack list (manifest.json) is asked from the network first, with
// a 3-second limit, so a weak connection never holds the app up.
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
  const save = (res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return res; };
  const cached = () => caches.match(e.request, { ignoreSearch: true });
  if (url.pathname.endsWith("/manifest.json")) {
    const late = new Promise((ok) => setTimeout(ok, 3000)).then(cached);
    e.respondWith(Promise.race([fetch(e.request).then(save), late.then((hit) => hit || fetch(e.request))]).catch(cached));
    return;
  }
  // Only a page falls back to Home; a missing file stays missing, so it is never read as a web page.
  e.respondWith(cached().then((hit) => hit || fetch(e.request).then(save))
    .catch(() => (e.request.mode === "navigate" ? caches.match("./index.html") : Response.error())));
});
