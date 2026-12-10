// Home: the opening (welcome or logo) and the "Did you know?" card.
import { loadPack } from "./common.js";
import { currentLang } from "./i18n.js";

const store = {
  get(k) { try { return localStorage.getItem(`haq.${k}`); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(`haq.${k}`, v); } catch { /* private mode */ } },
};

// ----- Opening -----
// theme.js has already decided, before the page drew, whether to show the welcome:
// once per visit (sessionStorage), so changing tabs doesn't replay it. The welcome shows
// the logo, "Haq", the tagline and Get started. Tapping Get started opens the app; if
// nobody taps, the app opens by itself after 15 seconds, on phones and computers alike.
// The countdown pauses while the page is in the background. The app stays hidden
// underneath until then, and the welcome turns away like a book cover.
const welcome = document.getElementById("welcome");
const root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const WAIT = 15000;
const session = { set() { try { sessionStorage.setItem("haq.opened", "1"); } catch { /* private mode */ } } };
if (welcome && root.classList.contains("welcoming")) {
  root.setAttribute("data-welcome-ready", "");
  welcome.hidden = false;
  let closed = false, timer = 0, left = WAIT, started = 0;
  const bar = welcome.querySelector(".welcome-timer span");
  const close = () => {
    if (closed) return;
    closed = true;
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", onVisible);
    store.set("welcome", "seen");
    session.set();
    welcome.classList.add("leaving");
    root.classList.remove("welcoming", "welcome-full", "welcome-splash");
    root.classList.add("app-opening");
    const done = () => { welcome.hidden = true; root.classList.remove("app-opening"); };
    if (calm) done();
    else setTimeout(done, 780);
  };
  const run = () => {
    started = Date.now();
    timer = setTimeout(close, left);
    if (bar) { bar.style.transitionDuration = `${left}ms`; bar.style.transform = "scaleX(1)"; }
  };
  const pause = () => {
    clearTimeout(timer);
    left = Math.max(0, left - (Date.now() - started));
    if (bar) { const now = getComputedStyle(bar).transform; bar.style.transitionDuration = "0ms"; bar.style.transform = now; }
  };
  function onVisible() { if (document.hidden) pause(); else run(); }
  document.addEventListener("visibilitychange", onVisible);
  welcome.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  document.getElementById("welcome-go").addEventListener("click", close);
  setTimeout(() => document.getElementById("welcome-go").focus({ preventScroll: true }), calm ? 60 : 1900);
  requestAnimationFrame(() => requestAnimationFrame(() => { if (!document.hidden) run(); else pause(); }));
} else {
  session.set();
}

// ----- Did you know? -----
// One fact at a time. It changes twice a day by the device's clock (midnight and noon),
// so it works offline and nothing is fetched or sent. "Show another" moves to the next.
const card = document.getElementById("fact");
let facts = [];
let all = [];
// A fact can carry "from" / "until" dates (both included) for when a law changes.
// The phone's own date picks the facts that are true today, so it switches by itself.
const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const current = (list) => { const day = today(); return list.filter((f) => (f.from || "0000-00-00") <= day && day <= (f.until || "9999-12-31")); };
let offset = 0;
const slot = (d = new Date()) => Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 864e5) * 2 + (d.getHours() >= 12 ? 1 : 0);
function draw() {
  if (all.length) facts = current(all); // stays right if Haq is left open past midnight
  if (!facts.length) return;
  const f = facts[(slot() + offset) % facts.length];
  const lang = currentLang();
  const tx = f[lang] || f.en;
  card.querySelector(".fact-title").textContent = tx.title;
  card.querySelector(".fact-text").textContent = tx.text;
  card.querySelector(".fact-example span").textContent = tx.example;
  card.querySelector(".fact-law").textContent = f.law;
  card.querySelector(".fact-src").href = f.source;
  card.lang = lang;
  card.hidden = false;
}
if (card) {
  // India facts and, mixed in, facts on laws that reach businesses across borders
  // (EU, UK, US). If one pack can't load, the other still shows.
  // After the page has loaded, so the first screen isn't waiting on these packs.
  new Promise((ok) => (document.readyState === "complete" ? ok() : addEventListener("load", ok, { once: true })))
    .then(() => Promise.allSettled([loadPack("packs/awareness/india.json"), loadPack("packs/awareness/global.json")]))
    .then((rs) => {
      const [india, world] = rs.map((r) => (r.status === "fulfilled" ? r.value.facts : []));
      if (!india.length && !world.length) throw new Error("no facts");
      // Interleave: two India facts, then one global fact, so both kinds come up through the week.
      all = [];
      for (let i = 0, j = 0; i < india.length || j < world.length;) {
        if (i < india.length) all.push(india[i++]);
        if (i < india.length) all.push(india[i++]);
        if (j < world.length) all.push(world[j++]);
      }
      facts = current(all); draw();
    })
    .catch(() => { card.hidden = true; });
  document.getElementById("fact-next").addEventListener("click", () => {
    offset += 1;
    card.classList.remove("swap"); void card.offsetWidth; card.classList.add("swap");
    draw();
  });
  document.addEventListener("haq:lang", draw);
}
