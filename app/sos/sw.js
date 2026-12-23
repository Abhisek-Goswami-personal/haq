// Haq SOS service worker: SOS works offline from the first visit. Same-origin files only;
// it never fetches anything else. Bump VERSION when a file changes.
const VERSION = "haq-sos-__BUILD_ID__"; // the build stamps this, so every release replaces the saved copy; a hand-kept number was easy to forget and left phones on an old SOS
// A sign-in page in front of the site answers 200 with "no-store" when nobody is signed in. That page must never be saved as if it were the app.
const isApp = (res) => res.ok && !/no-store/i.test(res.headers.get("Cache-Control") || "");
const addApp = (c, reqs) => Promise.all(reqs.map(async (r) => { const res = await fetch(r); if (!isApp(res)) throw new Error("not the app"); await c.put(r, res); }));
const FILES = ["./sos.html", "./sos.css", "./sos.js", "./lib/i18n.js", "./lib/classify.js", "./lib/combine.js", "./lib/decide.js", "./lib/message.js", "./lib/trip.js", "./lib/situation.js", "./lib/sun.js", "./lib/light.js", "./lib/sound.js", "./lib/usecase.js", "./senses.js", "./lib/science.js", "./lib/logic.js", "./lib/maths.js", "./sim/sim.js", "./lib/people.js", "../report-engine.js", "./lib/live.js", "./lib/help.js", ...["bn", "de", "es", "fr", "kn", "ml", "mr", "ta", "te", "ur"].map((c) => `./lang/${c}.js`)];

// Cloudflare shortens /sos/sos.html to /sos/sos. A saved page that went through a redirect is refused by the
// browser for a page load (ERR_FAILED), so the page is stored again without the redirect, under both addresses.
const clean = (r) => (r && r.redirected ? r.blob().then((b) => new Response(b, { status: r.status, statusText: r.statusText, headers: r.headers })) : r);
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then(async (c) => {
    await addApp(c, FILES);
    const page = await clean(await c.match("./sos.html"));
    await c.put("./sos.html", page.clone()); await c.put("./sos", page);
  }).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION && k.startsWith("haq-sos-")).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (!u.pathname.includes("/lib/") && /\/(live(\.html|\.js|\.css)?|vendor\/.*)$/.test(u.pathname)) return; // the live-location map page is not SOS: always from the network, never swapped for the saved SOS page
  // Cache first: an SOS page must open instantly, even with no signal.
  // Never fail the page: if the network is down or the sign-in has run out, fall back to the saved SOS page.
  const page = e.request.mode === "navigate"; // the only page here is SOS, whatever the address looks like
  if (u.pathname.includes("/sos/vision/")) { // the people detector (about 6 MB): kept after the first use, not on every first visit
    e.respondWith(caches.match(e.request, { cacheName: VERSION }).then((hit) => hit || fetch(e.request).then((r) => { if (isApp(r)) { const c = r.clone(); caches.open(VERSION).then((k) => k.put(e.request, c)); } return r; })));
    return;
  }
  e.respondWith(caches.match(page ? "./sos.html" : e.request, { ignoreSearch: true, cacheName: VERSION })
    .then((hit) => hit || fetch(e.request).catch(() => caches.match("./sos.html", { cacheName: VERSION })))
    .then((r) => (r ? clean(r) : fetch(e.request))));
});
