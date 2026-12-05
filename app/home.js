// Home: the opening (welcome or logo) and the "Did you know?" card.
import { loadPack } from "./common.js";
import { currentLang } from "./i18n.js";

const store = {
  get(k) { try { return localStorage.getItem(`haq.${k}`); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(`haq.${k}`, v); } catch { /* private mode */ } },
};

// ----- Opening -----
// theme.js has already picked the mode before the page drew:
//   welcome-full   the first time: logo, "Haq", the tagline, then the welcome and Get started
//   welcome-splash every later opening: logo, "Haq", the tagline, then the app opens by itself
// The app stays hidden underneath until the opening ends, then the welcome turns away like a
// book cover. "Opened" is kept only for this visit (sessionStorage), so changing tabs doesn't replay it.
const welcome = document.getElementById("welcome");
const root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const session = { set() { try { sessionStorage.setItem("haq.opened", "1"); } catch { /* private mode */ } } };
if (welcome && root.classList.contains("welcoming")) {
  root.setAttribute("data-welcome-ready", "");
  const full = root.classList.contains("welcome-full");
  welcome.hidden = false;
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    if (full) store.set("welcome", "seen");
    session.set();
    welcome.classList.add("leaving");
    root.classList.remove("welcoming", "welcome-full", "welcome-splash");
    root.classList.add("app-opening");
    const done = () => { welcome.hidden = true; root.classList.remove("app-opening"); };
    if (calm) done();
    else setTimeout(done, 780);
  };
  welcome.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  if (full) {
    document.getElementById("welcome-go").addEventListener("click", close);
    setTimeout(() => document.getElementById("welcome-go").focus({ preventScroll: true }), calm ? 60 : 1900);
  } else {
    welcome.addEventListener("click", close);
    setTimeout(close, 2300);
  }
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
  loadPack("packs/awareness/india.json")
    .then((p) => { all = p.facts; facts = current(all); draw(); })
    .catch(() => { card.hidden = true; });
  document.getElementById("fact-next").addEventListener("click", () => {
    offset += 1;
    card.classList.remove("swap"); void card.offsetWidth; card.classList.add("swap");
    draw();
  });
  document.addEventListener("haq:lang", draw);
}
