// Haq live location, receiver side. Reads #id.key from the link, fetches the scrambled points from Haq's relay
// and unlocks them here, in this browser. Haq's server never sees the key. Nothing is stored on this device.
// The map is Leaflet (open source) with OpenStreetMap pictures: one pin, its accuracy circle and the path.
import { readLink, open } from "./lib/live.js";
import * as L from "./vendor/leaflet/leaflet.js";
import { here, callFor } from "./lib/help.js";
const $ = (id) => document.getElementById(id);
const W = {
  en: { STILL: "not moving, no answer", title: "Live location", open: "Opening the link…", bad: "This link is not complete. Ask for the whole link again.", wait: "No location shared yet. This page checks again every few seconds.", gone: "This link has expired or was deleted.", ended: "They stopped sharing. This was the last place.", live: "Sharing now. Updates every few seconds.", ago: "Shared {t} ago", old: "Last shared {t} ago: no update for a while", maps: "Open in Maps", call: "Call {x}", privacy: "Haq cannot read this location. It is locked with a key that exists only in your link. It is deleted at the latest 4 hours after sharing started.", s: "s", m: "min", tapped: "They tapped: {x}", guess: "Phone's guess: {x} (not confirmed)", farbtn: "How far am I from them?", far: "They are about {d} to the {dir} of you. Roughly {drive} min by vehicle or {walk} min on foot. This is a straight-line estimate, not a route. Your own place stays on this phone.", near: "You are within about 50 m of them.", farno: "This phone did not give your location. Allow location for this page and tap again.", dirs: ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"], their: "Their phone is here: {x} (not your own place).", nomap: "The map picture did not load. The place is still right: {x}. Tap Open in Maps.", people: "{x} people seen nearby", s_moving: "Moving now", s_still: "Not moving", s_vehicle: "In a vehicle", s_stopped: "Vehicle stopped", bat: "Battery {x}%", accident: "Accident", fire: "Fire", followed: "Someone is following me", hurt: "Someone is hurting me", other: "Other", self: "I might hurt myself", FALL: "a fall", ACCIDENT: "an accident" },
  hi: { STILL: "कोई हलचल नहीं, कोई जवाब नहीं", title: "लाइव लोकेशन", open: "लिंक खुल रहा है…", bad: "यह लिंक पूरा नहीं है। पूरा लिंक दोबारा माँगें।", wait: "अभी कोई लोकेशन साझा नहीं हुई। यह पेज हर कुछ सेकंड में फिर देखता है।", gone: "यह लिंक खत्म हो गया है या मिटा दिया गया है।", ended: "उन्होंने साझा करना बंद कर दिया। यह आख़िरी जगह थी।", live: "अभी साझा हो रही है। हर कुछ सेकंड में अपडेट।", ago: "{t} पहले साझा", old: "आख़िरी बार {t} पहले साझा: काफ़ी देर से कोई अपडेट नहीं", maps: "मैप में खोलें", call: "{x} पर कॉल करें", privacy: "Haq यह लोकेशन नहीं पढ़ सकता। यह एक चाबी से बंद है जो सिर्फ़ आपके लिंक में है। साझा करना शुरू होने के ज़्यादा से ज़्यादा 4 घंटे बाद यह मिट जाती है।", s: "से", m: "मिनट", tapped: "उन्होंने चुना: {x}", guess: "फ़ोन का अंदाज़ा: {x} (पक्का नहीं)", farbtn: "मैं उनसे कितनी दूर हूँ?", far: "वे आपसे लगभग {d} दूर, {dir} दिशा में हैं। गाड़ी से करीब {drive} मिनट या पैदल {walk} मिनट। यह सीधी दूरी का अंदाज़ा है, रास्ता नहीं। आपकी अपनी जगह इसी फ़ोन पर रहती है।", near: "आप उनसे लगभग 50 मीटर के अंदर हैं।", farno: "इस फ़ोन ने आपकी लोकेशन नहीं दी। इस पेज के लिए लोकेशन की अनुमति दें और फिर टैप करें।", dirs: ["उत्तर", "उत्तर-पूर्व", "पूर्व", "दक्षिण-पूर्व", "दक्षिण", "दक्षिण-पश्चिम", "पश्चिम", "उत्तर-पश्चिम"], their: "उनका फ़ोन यहाँ है: {x} (यह आपकी अपनी जगह नहीं है)।", nomap: "नक्शे की तस्वीर लोड नहीं हुई। जगह फिर भी सही है: {x}। Maps में खोलें दबाएँ।", people: "पास में {x} लोग दिखे", s_moving: "अभी चल रहे हैं", s_still: "रुके हुए हैं", s_vehicle: "गाड़ी में हैं", s_stopped: "गाड़ी रुकी है", bat: "बैटरी {x}%", accident: "दुर्घटना", fire: "आग", followed: "कोई मेरा पीछा कर रहा है", hurt: "कोई मुझे चोट पहुँचा रहा है", other: "अन्य", self: "मैं खुद को चोट पहुँचा सकता/सकती हूँ", FALL: "गिरना", ACCIDENT: "दुर्घटना" },
};
// The helper's own language: English and Hindi are here; the others load from livelang/<code>.js. Anything missing stays English.
const CODE = (navigator.language || "en").slice(0, 2).toLowerCase(), MORE = ["bn", "de", "es", "fr", "kn", "ml", "mr", "ta", "te", "ur"];
const LANG = W[CODE] || MORE.includes(CODE) ? CODE : "en";
const w = { ...W.en, ...(W[LANG] || (await import(`./livelang/${LANG}.js`).then((m) => m.default, () => ({})))) };
if (LANG === "ur") document.documentElement.dir = "rtl";
const t = (k, v = {}) => w[k].replace(/\{(\w+)\}/g, (_, x) => v[x] ?? "");
document.documentElement.lang = LANG;
for (const [id, k] of [["title", "title"], ["status", "open"], ["maps", "maps"], ["privacy", "privacy"]]) $(id).textContent = t(k);
const setCall = (use) => { const n = callFor(here(), use); $("call").textContent = t("call", { x: n }); $("call").href = `tel:${n}`; }; // the emergency number where the helper is
setCall();
const ago = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return s < 90 ? `${s} ${w.s}` : `${Math.round(s / 60)} ${w.m}`; };
const apple = /iPhone|iPad|Macintosh/.test(navigator.userAgent) && "ontouchend" in document;
const mapsLink = (p) => apple ? `https://maps.apple.com/?ll=${p.lat.toFixed(5)},${p.lon.toFixed(5)}&q=${encodeURIComponent(w.title)}` : `https://maps.google.com/?q=${p.lat.toFixed(5)},${p.lon.toFixed(5)}`;

let map, pin, ring, path, tiles, noTiles = false, follow = true;
// How far the helper is from the person, and which way. Worked out on this phone only: the helper's place is never sent.
let me = null, them = null;
function far() {
  if (!me || !them) return;
  const R = 6371000, rad = Math.PI / 180, dLat = (them.lat - me.lat) * rad, dLon = (them.lon - me.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(me.lat * rad) * Math.cos(them.lat * rad) * Math.sin(dLon / 2) ** 2, d = 2 * R * Math.asin(Math.sqrt(h));
  const bearing = (Math.atan2(Math.sin(dLon) * Math.cos(them.lat * rad), Math.cos(me.lat * rad) * Math.sin(them.lat * rad) - Math.sin(me.lat * rad) * Math.cos(them.lat * rad) * Math.cos(dLon)) / rad + 360) % 360;
  const mins = (ms) => Math.max(1, Math.round((d * 1.3) / ms / 60)); // roads are about 1.3 times the straight line
  $("farline").textContent = d < 50 ? t("near") : t("far", { d: d < 1000 ? `${Math.round(d / 10) * 10} m` : `${(d / 1000).toFixed(1)} km`, dir: w.dirs[Math.round(bearing / 45) % 8], drive: mins(25 / 3.6), walk: mins(5 / 3.6) });
}
$("far").textContent = t("farbtn");
$("far").onclick = () => navigator.geolocation.watchPosition((p) => { me = { lat: p.coords.latitude, lon: p.coords.longitude }; far(); }, () => { $("farline").textContent = t("farno"); }, { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 });
function draw(pts) {
  const p = pts[pts.length - 1], ll = [p.lat, p.lon];
  if (!map) {
    $("map").hidden = false;
    map = L.map("map", { zoomControl: true, attributionControl: true }).setView(ll, 18);
    tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, crossOrigin: "anonymous", referrerPolicy: "strict-origin-when-cross-origin", attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>' }).addTo(map);
    tiles.on("tileerror", () => { noTiles = true; }).on("tileload", () => { noTiles = false; }); // if the map pictures are blocked, say so and keep the place in words
    map.attributionControl.setPrefix(false); // keep only the credit OpenStreetMap asks for
    path = L.polyline([], { color: "#e3165b", weight: 4, opacity: .7 }).addTo(map);
    ring = L.circle(ll, { radius: 1, color: "#e3165b", weight: 1, fillColor: "#e3165b", fillOpacity: .12 }).addTo(map);
    pin = L.circleMarker(ll, { radius: 9, color: "#fff", weight: 3, fillColor: "#e3165b", fillOpacity: 1 }).addTo(map);
    map.on("dragstart zoomstart", (e) => { if (e.originalEvent || e.type === "dragstart") follow = false; }); // the reader looks around: stop re-centring
  }
  path.setLatLngs(pts.map((q) => [q.lat, q.lon]));
  ring.setLatLng(ll).setRadius(Math.max(5, p.acc || 5));
  pin.setLatLng(ll);
  if (follow) map.setView(ll, map.getZoom(), { animate: false });
}

const link = await readLink(location.hash).catch(() => null);
if (!link) $("status").textContent = t("bad");
else {
  const tick = async () => {
    let r;
    try { r = await (await fetch(`/live/api/${link.id}`, { cache: "no-store" })).json(); } catch { return; } // no signal: try again
    const pts = [];
    for (const b of r.pts || []) { try { pts.push({ ...(await open(link.key, b)), at: b.t }); } catch { /* not ours: skip */ } }
    if (!pts.length) { $("status").textContent = t(r.ended ? "ended" : r.exp ? "wait" : "gone"); return r.ended || !r.exp ? "stop" : null; }
    const p = pts[pts.length - 1], age = r.now - p.at;
    draw(pts);
    $("now").hidden = false;
    $("age").textContent = t(age > 120e3 ? "old" : "ago", { t: ago(age) }); $("age").classList.toggle("old", age > 120e3);
    $("maps").href = mapsLink(p); them = p; far();
    $("place").textContent = noTiles ? t("nomap", { x: `${p.lat.toFixed(5)}, ${p.lon.toFixed(5)}` }) : t("their", { x: `${p.lat.toFixed(5)}, ${p.lon.toFixed(5)}` });
    setCall(p.use);
    $("facts").textContent = [w["s_" + p.state], p.use && t("tapped", { x: w[p.use] || p.use }), p.guess && t("guess", { x: w[p.guess] || p.guess }), p.people > 0 && t("people", { x: p.people }), p.battery != null && t("bat", { x: p.battery })].filter(Boolean).join(" · ");
    $("facts").hidden = !$("facts").textContent;
    $("status").textContent = t(r.ended ? "ended" : "live");
    return r.ended ? "stop" : null;
  };
  const loop = async () => { if ((await tick()) !== "stop") setTimeout(loop, 5000); };
  loop();
}
