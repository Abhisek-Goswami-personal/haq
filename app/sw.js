// Haq service worker: the app opens from the copy saved on the phone after the first visit.
// Each build has its own cache, so its pages, code, pack list and packs always match. A new
// build installs in the background and takes over as soon as it is ready; "Update now" then
// reloads into it. The update check (no-store) always asks the network.
const CACHE = "haq-__BUILD_ID__";
// A sign-in page in front of the site answers 200 with "no-store" when nobody is signed in. That page must never be saved as if it were the app.
const isApp = (res) => res.ok && !/no-store/i.test(res.headers.get("Cache-Control") || "");
const addApp = (c, reqs) => Promise.all(reqs.map(async (r) => { const res = await fetch(r); if (!isApp(res)) throw new Error("not the app"); await c.put(r, res); }));
const SHELL = [
  "./", "./report", "./compliance", "./style.css",
  "./common.js", "./engine.js", "./compliance.js", "./map.js", "./map-engine.js", "./report.js", "./report-engine.js",
  "./benefits", "./scam", "./scam.js", "./scam-engine.js", "./scam-i18n.js", "./community", "./privacy", "./benefits.js", "./benefits-engine.js", "./i18n.js", "./how.js", "./draft.js", "./nav.js", "./places-in.js", "./icons.js", "./chrome.js", "./search.js", "./search-words.js", "./search-intent.js", "./search-model.js", "./emerg-bar.js", "./emerg-bar.css", "./describe.js", "./describe-ui.js", "./i18n-text.js", "./i18n-es.js", "./i18n-fr.js", "./i18n-de.js", "./i18n-mr.js", "./i18n-ta.js", "./i18n-te.js", "./i18n-ml.js", "./i18n-kn.js", "./i18n-ur.js", "./theme.js", "./next/next.js", "./next/next.css", "./next/shared.css", "./next/boot.js", "./next/faq-data.js", "./sos/lib/help.js", "./tips.js", "./logo.svg",
  "./icon.svg", "./app.webmanifest", "./examples/sample-privacy-notice.md",
];

self.addEventListener("install", (e) => {
  // App files plus every rule pack listed in the manifest, so all modules work offline.
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    await addApp(c, SHELL.map((u) => new Request(u, { cache: "reload" })));
    try {
      const res = await fetch("./manifest.json", { cache: "no-store" });
      if (!isApp(res)) throw 0; // never keep an error page as the pack list (it would switch the pack checks off)
      await c.put("./manifest.json", res.clone());
      const { packs = [] } = await res.json();
      await addApp(c, packs.map((p) => new Request(`./${p.path}`, { cache: "reload" })));
    } catch { /* packs are cached on first use instead */ }
  }).then(() => self.skipWaiting())); // take over at once, so a fixed build reaches everyone
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && !/^haq-(sos|phone)-/.test(k)).map((k) => caches.delete(k)))) // SOS and Know your data keep their own copies
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || e.request.cache === "no-store") return;
  // Pages are kept under the address the host serves them at (/report, not /report.html,
  // which it redirects), so a saved page is never a redirect and always opens.
  const key = url.origin + url.pathname.replace(/(index)?\.html$/, "");
  const save = (res) => { if (isApp(res) && !res.redirected) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(key, copy)); } return res; };
  // Only a page falls back to Home; a missing file stays missing, so it is never read as a web page.
  // A file that is not saved yet is asked for afresh ("no-cache"), so the browser's own older copy can never mix into a new build.
  // Only this build's own copy is read: SOS and Know your data keep some of the same files, maybe from an older build.
  e.respondWith(caches.match(key, { cacheName: CACHE }).then((hit) => hit || fetch(e.request, e.request.mode === "navigate" ? undefined : { cache: "no-cache" }).then(save))
    .catch(() => (e.request.mode === "navigate" ? caches.match("./", { cacheName: CACHE }) : Response.error())));
});
