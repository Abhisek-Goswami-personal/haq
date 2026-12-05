// Home: the one-time welcome screen and the "Did you know?" card.
import { loadPack } from "./common.js";
import { currentLang } from "./i18n.js";

const store = {
  get(k) { try { return localStorage.getItem(`haq.${k}`); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(`haq.${k}`, v); } catch { /* private mode */ } },
};

// ----- Welcome, shown once -----
const welcome = document.getElementById("welcome");
if (welcome && store.get("welcome") !== "seen") {
  welcome.hidden = false;
  document.documentElement.classList.add("welcoming");
  const close = () => {
    store.set("welcome", "seen");
    const root = document.documentElement;
    welcome.classList.add("leaving");
    root.classList.remove("welcoming");
    root.classList.add("app-opening");
    const done = () => { welcome.hidden = true; root.classList.remove("app-opening"); };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) done();
    else setTimeout(done, 780);
  };
  document.getElementById("welcome-go").addEventListener("click", close);
  welcome.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  setTimeout(() => document.getElementById("welcome-go").focus({ preventScroll: true }), matchMedia("(prefers-reduced-motion: reduce)").matches ? 60 : 1900);
}

// ----- Did you know? -----
// One fact at a time. It changes twice a day by the device's clock (midnight and noon),
// so it works offline and nothing is fetched or sent. "Show another" moves to the next.
const card = document.getElementById("fact");
let facts = [];
let offset = 0;
const slot = (d = new Date()) => Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 864e5) * 2 + (d.getHours() >= 12 ? 1 : 0);
function draw() {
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
    .then((p) => { facts = p.facts; draw(); })
    .catch(() => { card.hidden = true; });
  document.getElementById("fact-next").addEventListener("click", () => {
    offset += 1;
    card.classList.remove("swap"); void card.offsetWidth; card.classList.add("swap");
    draw();
  });
  document.addEventListener("haq:lang", draw);
}
