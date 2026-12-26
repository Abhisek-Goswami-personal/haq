// Know your data service worker: the page opens offline after the first visit.
// Same-origin files only; it never fetches anything else. Bump VERSION when a file changes.
const VERSION = "haq-phone-__BUILD_ID__"; // stamped by the build
// A sign-in page in front of the site answers 200 with "no-store" when nobody is signed in. That page must never be saved as if it were the app.
const isApp = (res) => res.ok && !/no-store/i.test(res.headers.get("Cache-Control") || "");
const FILES = ["./phone.html", "./phone.css", "./phone.js", "./theme.js", "./worker.js", "./lib/live.js", "./lib/tr.js", "./lib/flow.js", "../icons.js", "../style.css", "../emerg-bar.css", "../emerg-bar.js", "../sos/lib/help.js", "./lib/match.js", "./lib/apps.js", "./lib/habits.js", "./lib/tips.js", "./lib/contacts.js", "./lib/ocr.js", "./lib/reply.js", "./lib/compare.js", "./lib/lists.js", "./lib/textscan.js", "./lib/pdftext.js", "./lib/lawmap.js", "./lib/report.js", "./lib/companies.js", "./lib/risk.js", "./lib/findings.js", "./lib/rules.js", "./lib/proof.js", "./lib/selfaudit.js", "./lib/ics.js", "./lib/between.js", "./lib/glossary.js", "./lib/terminal.js", "./lib/ports.js", "./lib/ledger.js", "./lib/onetap.js", "./lib/usage.js", "./lib/tracking.js", "./lib/patterns.js", "./lib/icons.js", "./lib/packmap.js"];
// The page needs its words too. Only the language the person chose is saved (sw.js?lang=hi), because all eleven together are 4 MB.
const LANG = /^\?lang=(hi|bn|mr|ta|te|kn|ml|ur|es|fr|de)$/.exec(self.location.search || "")?.[1];
// Cloudflare shortens /phone/phone.html to /phone/phone, and a browser refuses a saved page that went through a
// redirect (an empty page, #259). So the page is stored again without the redirect, under both addresses.
const clean = async (r) => new Response(await r.blob(), { status: r.status, statusText: r.statusText, headers: r.headers });
self.addEventListener("install", (e) => { e.waitUntil(caches.open(VERSION).then(async (c) => { await c.addAll(LANG ? [...FILES, `./lang/${LANG}.js`] : FILES); for (const k of await c.keys()) if (!isApp(await c.match(k))) { await caches.delete(VERSION); throw new Error("not the app"); } const page = await clean(await c.match("./phone.html")); await c.put("./phone.html", page.clone()); await c.put("./phone", page); }).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION && k.startsWith("haq-phone-")).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  // The list update goes straight to the network and is never saved on the phone.
  if (u.pathname.endsWith("/lists.json")) return;
  // Newest copy first, so a new release shows at once. The saved copy is only for when there is no signal.
  e.respondWith(fetch(e.request).then((res) => { if (isApp(res)) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); } return res; }).catch(async () => (await caches.match(e.request.mode === "navigate" ? "./phone.html" : e.request, { ignoreSearch: true, cacheName: VERSION })) || Response.error()));
});
