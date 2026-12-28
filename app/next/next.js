// Haq home. One page, many views (#/ home, #/f/<feature>, #/sos, #/breach, #/faq, #/how).
// It reuses Haq's own language bar, dark mode and translation (../i18n.js). It sends nothing anywhere,
// except the optional translation server the person chooses. The real features are still the real pages.
import { icon, hydrateIcons } from "../icons.js";
import { t, currentLang, refreshPage, canMachine, mt, SERVER_OK } from "../i18n.js";
import "../tips.js";
import { FAQ } from "./faq-data.js";
import { here, callFor } from "../sos/lib/help.js";
// Cyber fraud on the emergency bar: in India it dials the national cyber fraud line 1930 at once; elsewhere it opens Scam,
// which shows the official place to report in that country (Haq is used worldwide, so the button itself shows no number).
for (const a of document.querySelectorAll(".em-fraud")) if (here() === "IN") { a.href = "tel:1930"; a.setAttribute("aria-label", "Cyber fraud: call the cyber crime helpline"); a.title = "Cyber fraud: call the cyber crime helpline"; }

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// Every feature in the menu comes from this list. Add a line here and it appears in the menu, the home page and the FAQ.
const FEATURES = [
  { id: "report", nav: "nav.report", label: "Report", title: "Report abuse or harassment", icon: "shield", href: "report.html", anim: "a-report",
    tile: "Harassed, threatened or hurt? Find the laws and where to go.",
    blurb: "Someone harassed, threatened or hurt you? See the laws that may apply, where to go first, and complaints ready to send.",
    tours: [["report", "Report abuse"]], faq: "report" },
  { id: "scam", nav: "nav.scam", label: "Scam", title: "Report a scam", icon: "alert", href: "scam.html", anim: "a-scam",
    tile: "Tricked, or nearly? What to do first and where to report.",
    blurb: "Tricked, or nearly? What to do first, the official place to report in your country, and a report ready to copy.",
    tours: [["scam", "Report a scam"]], faq: "scam" },
  { id: "schemes", nav: "nav.schemes", label: "Schemes", title: "Find government schemes", icon: "landmark", href: "benefits.html", anim: "a-schemes",
    tile: "Pensions, insurance, scholarships and more.",
    blurb: "Pensions, insurance, scholarships and more. Tell Haq about yourself and see the central government schemes you may get.",
    tours: [["schemes", "Find schemes"]], faq: "schemes" },
  { id: "compliance", nav: "nav.check", label: "Compliance", title: "Compliance for your business", icon: "doc", href: "compliance.html", anim: "a-doc",
    tile: "For businesses: privacy notice check, laws that apply, reporting clock.",
    blurb: "Check a privacy notice, see which laws apply to your business, and start the reporting clock.",
    tours: [["laws", "Privacy notice check"], ["clock", "Reporting clock"]], faq: "compliance" },
  { id: "community", nav: "nav.forum", label: "Community", icon: "chat", href: "community.html", anim: "a-chat",
    tile: "Ask and share. Posts are public.",
    blurb: "Ask, share and learn from other people using Haq. Posts are public on GitHub, so keep private details out.",
    tours: [["community", "Join in"]], faq: "community" },
  { id: "phone", label: "Know your data", icon: "lock", href: "phone/phone.html", anim: "a-doc",
    tile: "See what your phone shares, which law protects you, and how to ask.",
    blurb: "See what your device shares, which law protects you, and how to ask. It runs on your own device.",
    tours: [["data", "Know your data"]], faq: "phone" },
];
const EMERGENCY = [
  { id: "sos", label: "Intelligent SOS", icon: "siren", href: "sos/sos.html", anim: "a-sos", open: "Open SOS",
    blurb: "In danger right now? Hold SOS. Haq gets a help message ready from your phone: where you are, what is happening and a live location link. It dials the emergency number for the country you are in. You press every button yourself.",
    tours: [["sos", "Intelligent SOS"]], faq: "sos", call: true, noEmbed: true },
  { id: "breach", label: "Data breach", title: "Data breach: reporting clock", icon: "clock", href: "compliance.html#clock", anim: "a-clock", open: "Open the reporting clock",
    blurb: "Lost or leaked other people's data? Shows who you may need to tell, and by when, soonest first, with the official source. Legal information, not legal advice.",
    tours: [["clock", "Reporting clock"]], faq: "breach" },
];
const ALL = [...FEATURES, ...EMERGENCY];
const MORE_FAQ = {
  phone: [["Is my data uploaded?", "No. The checks run on your own device. The page counts requests that leave this site, so you can see for yourself."],
    ["Why does Haq ask for my country?", "Your country decides which privacy law applies, who to write to and where to complain. It stays on this device."],
    ["Is this legal advice?", "No. Haq gives legal information. For advice about your own case, speak to a lawyer."]],
  schemes: [["Is what I type about myself sent anywhere?", "No. It is worked out on your device."],
    ["Does Haq show state schemes?", "Haq checks central government schemes. For state schemes, it points you to myScheme, the national search for every central and state scheme."]],
  community: [["Who runs the community?", "It is a public discussion board on GitHub, run by the Haq project. Anything you post there is public, so keep private details out."]],
};
const STEP_NAMES = {
  report: ["Where it happened", "Pick the app", "What happened", "Who", "Shortcut", "Laws that may apply", "Your route"],
  laws: ["Choose laws", "All laws", "Sources"],
  clock: ["When you found out", "Where you are", "Who to tell", "Tick them off"],
  scam: ["Country", "What happened", "Make my report", "Your steps"],
  schemes: ["Describe you", "Check answers", "Use answers", "See schemes", "Your schemes"],
  community: ["Discuss", "Join in"],
  sos: ["Hold SOS", "What is happening", "Live location", "Send", "Call", "Helper sees you"],
  data: ["Country", "Questions", "Your score", "Write the letter", "Keep a copy", "Full check"],
};
const STEP_ICON = {
  report: ["pin", "phone", "alert", "person", "bolt", "scale", "file"],
  laws: ["check", "scale", "external"], clock: ["clock", "globe", "users", "check"],
  scam: ["globe", "alert", "file", "shieldcheck"], schemes: ["person", "check", "doc", "landmark", "badge"],
  community: ["chat", "users"], sos: ["siren", "alert", "pin", "chat", "call", "users"], data: ["globe", "check", "shieldcheck", "doc", "file", "lock"],
};
// Short names for the bottom bar on phones, so a feature's steps fit side by side. The full name stays as the button's label for screen readers and on wide screens.
const STEP_SHORT = {
  report: ["Where", "App", "What", "Who", "Shortcut", "Laws", "Route"], clock: ["When", "Where", "Who", "Checklist"],
  scam: ["Country", "What", "Report", "Steps"], schemes: ["About you", "Check", "Answers", "Schemes", "Results"],
  sos: ["SOS", "What", "Location", "Send", "Call", "Helper"], data: ["Country", "Questions", "Score", "Letter", "Copy", "Full check"],
};
const stepIcon = (s, i) => (STEP_ICON[s.shot] || [])[i] || "dots";
const stepName = (s, i) => (STEP_NAMES[s.shot] || [])[i] || `Step ${i + 1}`;
const LANDING = "#/";
const compact = () => matchMedia("(max-width: 899px)").matches;
const kind = () => (matchMedia("(max-width: 699px)").matches ? "phone" : "web");
const faqFor = (id) => [...(FAQ[id] || []), ...(MORE_FAQ[id] || [])].slice(0, 8);

// ----- Menu drawer -----
const drawer = $("#drawer"), scrim = $("#scrim"), menuBtn = $("#menu-btn");
function drawerHtml(active) {
  const item = (f, href) => `<a href="${href}"${f.id === active ? ' aria-current="page"' : ""}>${icon(f.icon)}<span${f.nav ? ` data-i18n="${f.nav}"` : ""}>${esc(f.label)}</span></a>`;
  return `<a href="#/"${active === "home" ? ' aria-current="page"' : ""}>${icon("home")}<span data-i18n="nav.home">Home</span></a>
    <p class="dr-h">Features</p>${FEATURES.filter((f) => f.id !== "community").map((f) => item(f, `#/f/${f.id}`)).join("")}
    <p class="dr-h">Emergency</p>${EMERGENCY.map((f) => item(f, `#/${f.id}`)).join("")}
    <p class="dr-h">Help</p>
    <a href="#/faq"${active === "faq" ? ' aria-current="page"' : ""}>${icon("help")}<span>FAQ</span></a>
    <a href="#/how"${active === "how" ? ' aria-current="page"' : ""}>${icon("book")}<span>How Haq works</span></a>
    ${FEATURES.filter((f) => f.id === "community").map((f) => item(f, `#/f/${f.id}`)).join("")}
    <button type="button" class="dr-act" data-act="settings">${icon("gear")}<span>Settings</span></button>
    <button type="button" class="dr-act" data-act="clear">${icon("refresh")}<span>Clear data</span></button>`;
}
function setDrawer(open) {
  drawer.hidden = scrim.hidden = !open;
  requestAnimationFrame(() => { drawer.classList.toggle("open", open); scrim.classList.toggle("open", open); });
  menuBtn.setAttribute("aria-expanded", String(open));
  document.body.classList.toggle("nx-lock", open);
  if (open) $("a", drawer)?.focus();
}
menuBtn.addEventListener("click", () => setDrawer(drawer.hidden));
$("#drawer-x").addEventListener("click", () => setDrawer(false));
scrim.addEventListener("click", () => setDrawer(false));
addEventListener("keydown", (e) => { if (e.key === "Escape" && !drawer.hidden) { setDrawer(false); menuBtn.focus(); } });
drawer.addEventListener("click", (e) => { const a = e.target.closest("[data-act]"); if (a) { setDrawer(false); sheet[a.dataset.act](); return; } if (e.target.closest("a")) setDrawer(false); });

// ----- Bottom bar: Home, Settings and About Haq. Inside a feature: Home, then that feature's steps -----
const dock = $(".nx-dock"), dkSteps = $("#dk-steps");
let tourState = null, dockTap = null, wantStep = -1;
function markStep(cur, off = false) {
  dkSteps.querySelectorAll("button").forEach((b, i) => { b.toggleAttribute("aria-current", i === cur); b.disabled = off; });
  const b = dkSteps.querySelector("[aria-current]");
  if (b) { const r = b.getBoundingClientRect(), c = dkSteps.getBoundingClientRect(); dkSteps.scrollBy({ left: r.left + r.width / 2 - c.left - c.width / 2 }); }
  dockFade();
}
// When the steps do not fit and more lie beyond the far edge, that edge fades.
const dockFade = () => dkSteps.classList.toggle("more", Math.abs(dkSteps.scrollLeft) + dkSteps.clientWidth < dkSteps.scrollWidth - 2);
dkSteps.addEventListener("scroll", dockFade, { passive: true }); addEventListener("resize", dockFade);
function setSteps(steps = [], cur = -1, tap = null) {
  const on = steps.length > 0;
  dock.classList.toggle("has-steps", on); dkSteps.hidden = !on; dockTap = tap;
  dock.querySelectorAll('[data-dk="settings"],[data-dk="about"]').forEach((e) => { e.hidden = on; });
  dkSteps.innerHTML = steps.map(([name, ic, short], i) => `<button type="button" data-step="${i}"${short ? ` aria-label="${esc(name)}"` : ""}>${icon(ic)}${short ? `<span class="dk-short">${esc(short)}</span>` : ""}<span>${esc(name)}</span></button>`).join("");
  markStep(cur);
}
dkSteps.addEventListener("click", (e) => { const b = e.target.closest("[data-step]"); if (b) dockTap?.(+b.dataset.step); });
// Report and Compliance have their own steps: the bar shows those and presses the tool's own buttons, so the tool's own checks still apply.
const OWN = {
  report: { items: "#step-nav [data-go]", steps: [["Where", "pin"], ["What", "alert"], ["Who", "person"], ["Details", "doc"], ["Proof", "file"], ["Review", "check"]] },
  compliance: { items: "#views [data-view]", steps: [["Cyber breach", "siren"], ["Privacy notice", "doc"], ["Compliance map", "globe"]] },
  phone: { items: "#tabs [data-tab]", steps: [["Quick check", "clock", "Quick"], ["Full check", "doc", "Full"], ["Loan app", "shieldcheck", "Loan"], ["Did you know", "chat", "Facts"], ["Help", "help"]] },
  // Pages that are one long form: a step scrolls to its part, and the part on screen is marked.
  scam: { scroll: true, items: "#s1, #s2, #s3, #s4, #r-title", steps: [["What happened", "alert", "What"], ["Money and details", "file", "Money"], ["About the scammer", "person", "Scammer"], ["Your proof", "doc", "Proof"], ["Your next steps", "shieldcheck", "Steps"]] },
  schemes: { scroll: true, items: "#b1, #r-title", steps: [["About you", "person"], ["Schemes for you", "landmark", "Schemes"]] },
  community: { scroll: true, items: "h2.c-head", steps: [["How you can take part", "chat", "Take part"], ["How a suggestion becomes part of Haq", "check", "Ideas"], ["What we stand for", "users", "Values"]] },
};
// Back and Next for features that are a process. Next shows only when this step is done and another step follows;
// on the last step only Back remains (the feature's own final button, such as "Make my report", does the rest).
// at: where the step is on the page; done: may you go on; go: what opens that step.
const vis = (e) => !!e && e.getClientRects().length > 0 && !e.closest("[hidden]");
const FLOW = {
  phone: [
    { at: "#gate", done: (d) => !!d.getElementById("country")?.value },
    { at: "#v-quick", go: (d) => d.getElementById("t-quick")?.click(), done: (d) => vis(d.querySelector("#v-quick .scoreline")) },
    { at: "#v-quick .scoreline", done: () => true },
    { at: (d) => [...d.querySelectorAll("textarea")].find(vis), go: (d) => d.getElementById("quickletter")?.click() },
  ],
  // Privacy notice and the map ask for the country first; the breach clock asks inside its own card, so it has no steps here.
  compliance: (d) => (vis(d.getElementById("reg")) || !d.getElementById("reg-bar")?.hidden && d.querySelector("main")?.dataset.view !== "breach" ? [
    { at: "#reg", done: (d) => !d.getElementById("reg-bar")?.hidden },
    { at: (d) => [...d.querySelectorAll(`main [data-panel="${d.querySelector("main")?.dataset.view}"]`)].find(vis) },
  ] : []),
  scam: [
    { at: "#s1", done: (d) => !!d.getElementById("type")?.value },
    { at: "#s2", done: () => true },
    { at: "#s3", done: () => true },
    { at: "#s4" },
  ],
};
let flowStep = 0, flowKey = "";
const sbar = document.createElement("div"); sbar.className = "nx-stepbar"; sbar.hidden = true;
sbar.innerHTML = `<button type="button" class="btn ghost" data-sb="back">Back</button><button type="button" class="btn primary" data-sb="next">Next</button>`;
const flowEl = (d, st) => (typeof st.at === "function" ? st.at(d) : d.querySelector(st.at));
function flowNow() {
  const d = realDoc(), fl = typeof FLOW[boxFor] === "function" && d ? FLOW[boxFor](d) : FLOW[boxFor];
  const key = boxFor + (d?.querySelector("main")?.dataset.view || ""); if (key !== flowKey) { flowKey = key; flowStep = 0; } // another job: start at its first step
  if (!fl || !fl.length || !d || !document.body.classList.contains("tool-mode") || vis(d.getElementById("result"))) return (sbar.hidden = true), null;
  const cur = Math.min(flowStep, fl.length - 1), st = fl[cur], last = cur === fl.length - 1; // the step you moved to with Back and Next
  sbar.querySelector('[data-sb="back"]').hidden = cur === 0;
  sbar.querySelector('[data-sb="next"]').hidden = last || !(st.done ? st.done(d) : true);
  sbar.hidden = [...sbar.children].every((b) => b.hidden);
  return { fl, d, cur };
}
sbar.addEventListener("click", (e) => {
  const b = e.target.closest("[data-sb]"), n = flowNow(); if (!b || !n) return;
  const to = n.fl[n.cur + (b.dataset.sb === "next" ? 1 : -1)]; if (!to) return;
  flowStep = n.cur + (b.dataset.sb === "next" ? 1 : -1); to.go?.(n.d); setTimeout(() => { flowEl(n.d, to)?.scrollIntoView({ behavior: "smooth", block: "start" }); setTimeout(flowNow, 500); }, 60);
});
const ownItems = (o) => [...(realDoc()?.querySelectorAll(o.items) || [])];
const shown = (e) => e.getClientRects().length > 0;
const ownMark = (o) => {
  const it = ownItems(o);
  if (!o.scroll) return markStep(it.findIndex((e) => e.hasAttribute("aria-current")), !it[0] || !!it[0].closest("[hidden]")); // usable once the page shows them (its own bar may be hidden under Haq's)
  let k = shown(it[0] || document.body) ? 0 : -1; it.forEach((e, i) => { if (shown(e) && e.getBoundingClientRect().top < 160) k = i; });
  markStep(k); dkSteps.querySelectorAll("button").forEach((b, i) => { b.disabled = !it[i] || !shown(it[i]); }); // a part not on the page yet (the result) cannot be tapped
};
const ownGo = (o, i) => { const e = ownItems(o)[i]; if (!e) return; if (o.scroll) e.scrollIntoView({ behavior: "smooth", block: "start" }); else e.click(); };

// ----- Hotspot tour in a phone or laptop frame -----
let timer = null;
const stopAuto = () => { clearInterval(timer); timer = null; const b = $("#tour-play"); if (b) { b.setAttribute("aria-pressed", "false"); b.innerHTML = icon("play"); } };
function startAuto() {
  stopAuto();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const b = $("#tour-play"); if (b) { b.setAttribute("aria-pressed", "true"); b.innerHTML = icon("pause"); }
  timer = setInterval(() => go((tourState.i + 1) % tourState.steps.length), 4200);
}
function go(i) {
  const s = tourState; if (!s) return;
  s.i = i; const st = s.steps[i];
  const img = $("#tour-img"), hs = $("#tour-hs"), tip = $("#tour-tip");
  if (!img) return;
  img.src = `next/tours/${st.img}`;
  hs.style.setProperty("--x", st.x + "%"); hs.style.setProperty("--y", st.y + "%"); hs.style.setProperty("--w", st.w + "%"); hs.style.setProperty("--h", st.h + "%");
  hs.classList.remove("on"); void hs.offsetWidth; hs.classList.add("on");
  tip.textContent = st.tip; $("#step-name").textContent = stepName(s, i); tip.classList.remove("swap"); void tip.offsetWidth; tip.classList.add("swap");
  document.querySelectorAll(".tour-dots i").forEach((d, k) => d.classList.toggle("on", k === i));
  markStep(i);
}
async function loadTour(f, ti) {
  const host = $("#tour-host"), bar = $("#tour-bar");
  if (!f.tours.length) { host.remove(); bar.innerHTML = ""; tourState = null; return; }
  const shot = f.tours[ti][0];
  try {
    const r = await fetch(`next/tours/${shot}-${kind()}.json`);
    if (!r.ok) throw new Error("no tour");
    const j = await r.json();
    tourState = { f, shot, steps: j.steps, i: 0, w: j.w, h: j.h };
    const laptop = kind() === "web";
    host.innerHTML = `<div class="dev ${laptop ? "dev-laptop" : "dev-phone"}"><div class="dev-screen"><img id="tour-img" alt="Screenshot of the ${esc(f.label)} step" width="${j.w}" height="${j.h}"><span class="hs" id="tour-hs" aria-hidden="true"></span><img class="dev-mark" src="logo.svg" alt="" width="22" height="22"></div>${laptop ? '<div class="dev-base"></div>' : ""}</div>`;
    bar.innerHTML = `<div class="step-card"><b id="step-name"></b><p class="tour-tip" id="tour-tip" aria-live="polite"></p></div>
      <div class="tour-bar"><button type="button" class="ic" id="tour-prev" aria-label="Previous step">${icon("back")}</button><div class="tour-dots">${j.steps.map(() => "<i></i>").join("")}</div><button type="button" class="ic" id="tour-play" aria-label="Play or pause" aria-pressed="false">${icon("play")}</button><button type="button" class="ic" id="tour-next" aria-label="Next step">${icon("next")}</button></div>`;
    hydrateIcons(bar);
    $("#tour-prev").onclick = () => { stopAuto(); go((tourState.i + tourState.steps.length - 1) % tourState.steps.length); };
    $("#tour-next").onclick = () => { stopAuto(); go((tourState.i + 1) % tourState.steps.length); };
    $("#tour-play").onclick = () => (timer ? stopAuto() : startAuto());
    if (wantStep >= 0) go(Math.min(wantStep, j.steps.length - 1)); else { go(0); startAuto(); }
  } catch { host.innerHTML = '<p class="muted">The step-by-step preview could not load. The feature itself still works.</p>'; bar.innerHTML = ""; tourState = null; }
  wantStep = -1;
}

// ----- Views -----
const faqHtml = (list) => list.length ? `<div class="faq-list">${list.map(([q, a]) => `<details><summary>${esc(q)}</summary><div>${a.split("\n").map((p) => `<p>${esc(p)}</p>`).join("")}</div></details>`).join("")}</div>` : "";
const view = $("#view");
const finish = (active, title) => {
  document.body.classList.toggle("at-home", active === "home"); // Home keeps the taller search bar
  document.title = `${title} · Haq`;
  $("#drawer-nav").innerHTML = drawerHtml(active);
  hydrateIcons(document); refreshPage();
  document.querySelectorAll(".nx-dock [data-dk]").forEach((e) => e.toggleAttribute("aria-current", e.dataset.dk === (location.hash === "#/about" ? "about" : active)));
  scrollTo(0, 0);
};

function home() {
  stopAuto(); tourState = null; setSteps();
  view.innerHTML = `<section class="nx-hero">
      <img class="hero-logo" src="logo.svg" alt="Haq logo" width="104" height="104">
      <h1><span data-i18n="hero.title1">Know your rights.</span> <em data-i18n="hero.title2">Keep your data.</em></h1>
      <p class="lede" data-i18n="hero.sub">A free helper. Tell Haq what happened, and see the laws that may apply and where to go. Legal information, not legal advice.</p>
      <p class="hero-chips"><span>Free</span><span>No sign-up</span><span>12 languages</span><span>Works offline</span></p>
      <p class="hero-hook">Someone harassed you online? Cheated by a scam? Start with what happened.</p>
    </section>
    <h2 class="sec-h" data-i18n="paths.title">What do you need?</h2>
    <div class="tiles">${FEATURES.map((f) => `<a class="tile" href="#/f/${f.id}">${icon(f.icon)}<b${f.nav ? ` data-i18n="${f.nav}"` : ""}>${esc(f.label)}</b><span>${esc(f.tile)}</span></a>`).join("")}</div>
    <section class="fact" id="fact" hidden aria-live="polite"><p class="fact-kicker">${icon("sparkle")} <span data-i18n="fact.kicker">Did you know?</span></p><h2 class="fact-title"></h2><p class="fact-text"></p><p class="fact-example"><b data-i18n="fact.example">For example</b> <span></span></p>
      <div class="fact-foot"><span class="fact-law"></span><a class="fact-src" target="_blank" rel="noopener noreferrer" data-i18n="fact.source">Read the law</a><a class="fact-src notranslate" id="fact-own" target="_blank" rel="noopener noreferrer" hidden></a><button type="button" class="btn small" id="fact-next" data-i18n="fact.next">Show another</button></div>
      <p class="muted small" data-i18n="fact.note">A new fact twice a day. Legal information, not legal advice.</p></section>
    <section class="about"><h2 class="sec-h">About Haq</h2>
      <p>Haq is a free helper. Tell it what happened or what you need, and it shows what the law says and where to go: harassment, scams, government schemes, and privacy rules for your business. Nothing you type is sent to Haq. Every rule links to an official source.</p>
      <p>Intelligent SOS, Intelligent Search, Know your data and Community work in any country. Report a scam covers 28 countries. The compliance map and the data breach clock cover India, the EU, the UK and the US. The privacy notice check covers the GDPR and India's DPDP Act. Report abuse or harassment and government schemes are for India.</p>
      <p>Haq gives legal information, not legal advice. Made by Abhisek Goswami.</p>
      <div class="about-act"><a class="btn" href="#/how">How Haq works</a><a class="btn ghost" href="#/faq">FAQ</a></div></section>`;
  finish("home", "Home");
  const about = () => { if (location.hash === "#/about") $(".about")?.scrollIntoView(); }; // "About Haq" in the bar is the About section of Home
  about(); facts().then(about);
}

const realDoc = () => { try { return $("#real")?.contentDocument || null; } catch { return null; } };
const box = $("#toolbox"); let boxFor = "", pendingHash = "", retried = false;
let pendingStep = null; // a bar step tapped outside Use it: done once the feature has opened
const closeTool = () => { box.innerHTML = ""; box.hidden = true; boxFor = ""; };
let watchers = [];
function wireReal() {
  const fr = $("#real"); if (!fr) return;
  const show = () => fr.classList.remove("wait"); // the page stays hidden until Haq's look is on it, so its own header never flashes
  let ran = false;
  const onLoad = () => {
    ran = true; const d = realDoc();
    if (!d?.querySelector("main")) { // the browser refused the saved page: drop that tool's saved copy and open it fresh, once
      if (retried || !navigator.onLine) return show(); retried = true;
      navigator.serviceWorker?.getRegistration(fr.src).then((r) => r && r.scope !== new URL("./", location.href).href && r.unregister()).catch(() => {}).then(() => { fr.src = fr.src; }); return;
    }
    setTimeout(show, 1500); // never stays hidden
    try { d.defaultView.addEventListener("pagehide", () => fr.classList.add("wait")); } catch { /* ignore */ }
    watchers.forEach((w) => { try { w.disconnect(); } catch { /* ignore */ } }); watchers = [];
    const l = d.createElement("link"); l.rel = "stylesheet"; l.href = new URL("next/embed.css", location.href).href; l.onload = () => { try { d.location.hash.length > 1 && d.querySelector(d.location.hash)?.scrollIntoView(); } catch { /* not a valid anchor */ } show(); }; l.onerror = show; d.head.append(l);
    const sync = () => { d.documentElement.dataset.theme = document.documentElement.dataset.theme || ""; d.documentElement.dir = document.documentElement.dir; };
    const mo = new MutationObserver(sync); sync(); mo.observe(document.documentElement, { attributes: true }); watchers.push(mo);
    if (FLOW[boxFor]) { let raf = 0; const upd = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(flowNow); }; const win = d.defaultView;
      for (const ev of ["scroll", "input", "change", "click"]) win.addEventListener(ev, upd, { passive: true, capture: true });
      const fo = new MutationObserver(upd); fo.observe(d.body, { subtree: true, attributes: true, attributeFilter: ["hidden", "aria-current"] }); watchers.push(fo);
      watchers.push({ disconnect: () => { for (const ev of ["scroll", "input", "change", "click"]) try { win.removeEventListener(ev, upd, { capture: true }); } catch { /* page already gone */ } } }); flowStep = 0; setTimeout(flowNow, 300); }
    const own = OWN[boxFor]; if (!own) return;
    if (pendingStep != null) { const k = pendingStep; pendingStep = null; setTimeout(() => ownGo(own, k), 400); }
    const follow = () => { if (document.body.classList.contains("tool-mode")) ownMark(own); };
    const so = new MutationObserver(follow); follow(); [300, 1000, 2500].forEach((ms) => setTimeout(follow, ms)); // the page may still be setting itself up
    so.observe(d.body, { subtree: true, attributes: true, attributeFilter: ["aria-current", "hidden"] }); watchers.push(so);
    if (own.scroll) { let raf = 0; const onScroll = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(follow); }; const win = d.defaultView; win.addEventListener("scroll", onScroll, { passive: true }); watchers.push({ disconnect: () => { try { win.removeEventListener("scroll", onScroll); } catch { /* page already gone */ } } }); }
  };
  fr.addEventListener("load", onLoad);
  // Safari can miss the frame's load event (a page from its cache): show the tool and wire it up anyway (#259).
  setTimeout(() => { if (!ran && realDoc()?.readyState === "complete") onLoad(); show(); }, 2500);
}

function feature(id, mode = "use", ti = 0) {
  const f = ALL.find((x) => x.id === id) || FEATURES[0];
  const n = f.tours.length, base = EMERGENCY.includes(f) ? `#/${f.id}` : `#/f/${f.id}`;
  ti = Math.max(0, Math.min(Number.isFinite(ti) ? ti : 0, n - 1));
  const qs = faqHtml(faqFor(f.faq));
  if (f.noEmbed && mode === "use") mode = "about";
  if ((mode === "how" && !n) || (mode === "faq" && !qs)) mode = f.noEmbed ? "about" : "use";
  const tabs = [!f.noEmbed && ["use", "Use it", base], f.noEmbed && ["about", f.label, base], n && ["how", "How it works", base + "/how"], qs && ["faq", "Questions", base + "/faq"]].filter(Boolean);
  const head = `<div class="tool-head"><a class="th-back" href="#/" aria-label="Back to Home">${icon("back")}</a><h1>${esc(f.title || f.label)}</h1></div>
    <div class="seg tool-seg" role="tablist" aria-label="${esc(f.label)}">${tabs.map(([m, t, h]) => `<a role="tab" href="${h}" aria-selected="${m === mode}">${esc(t)}</a>`).join("")}</div>`;
  tourState = null;
  const own = mode === "use" && OWN[f.id];
  // The bar holds the feature's own steps and always takes you to that step of the feature. "How it works" is only the animation.
  const ownAll = OWN[f.id];
  if (own) { setSteps(own.steps, -1, (i) => ownGo(own, i)); ownMark(own); }
  else if (ownAll && mode !== "how") setSteps(ownAll.steps, -1, (i) => { pendingStep = i; location.hash = base; });
  else setSteps([]);
  document.body.classList.toggle("tool-mode", mode === "use");
  if (mode === "use") document.documentElement.style.setProperty("--dock-h", (matchMedia("(min-width: 900px)").matches ? 0 : dock.offsetHeight) + "px");
  if (boxFor !== f.id || pendingHash) {
    box.innerHTML = f.noEmbed ? "" : `<iframe id="real" class="real wait" title="${esc(f.label)}" src="${esc(f.href.split("#")[0] + (pendingHash || (f.href.includes("#") ? "#" + f.href.split("#")[1] : "")))}"></iframe>`; box.append(sbar); sbar.hidden = true;
    // Know your data keeps its own offline copy, saved on its first visit with internet. Before that, offline, say so instead of a broken page (#238).
    if (f.id === "phone" && !navigator.onLine && "caches" in window) caches.keys().then((ks) => { if (boxFor === "phone" && !ks.some((k) => k.startsWith("haq-phone-"))) { box.innerHTML = `<p class="lede">Know your data needs one visit with internet first. Open it once online, and after that it works without internet.</p>`; } }).catch(() => { /* no cache access: the page tries as usual */ });
    boxFor = f.id; pendingHash = ""; wireReal();
  }
  box.hidden = mode !== "use";
  if (mode === "use") view.innerHTML = head;
  else if (mode === "how") view.innerHTML = `${head}${n > 1 ? `<div class="seg" role="tablist" aria-label="Parts">${f.tours.map((t, k) => `<a role="tab" href="${base}/how/${k}" aria-selected="${k === ti}">${esc(t[1])}</a>`).join("")}</div>` : ""}
    <div id="tour-bar" class="tour-wrap"></div><section class="f-hero ${f.anim}"><div id="tour-host" class="tour-host"><p class="muted">Loading…</p></div></section>${f.noEmbed ? "" : `<p class="open-row"><a class="btn" href="${base}">Use it now</a></p>`}`;
  else if (mode === "faq") view.innerHTML = `${head}${qs}`;
  else view.innerHTML = `${head}<section class="f-info"><span class="f-ico" aria-hidden="true">${icon(f.icon)}</span><p class="lede">${esc(f.blurb)}</p></section>
    ${f.call ? `<p class="call-row"><a class="btn danger" href="tel:${callFor(here())}">Call ${callFor(here())} now</a></p>` : ""}<p class="open-row"><a class="btn" href="${esc(f.href)}">${esc(f.open)}</a></p>`;
  finish(f.id, f.label);
  if (mode === "how") loadTour(f, ti);
}

function faqPage() {
  stopAuto(); tourState = null; setSteps();
  const groups = [...FEATURES, ...EMERGENCY, { id: "general", label: "Using Haq", faq: "general" }];
  view.innerHTML = `<h1 class="page-h">FAQ</h1><p class="lede">Questions about each part of Haq.</p>
    <div class="seg scroll" role="navigation" aria-label="Jump to">${groups.filter((g) => faqFor(g.faq).length).map((g) => `<a href="#/faq/${g.id}">${esc(g.label)}</a>`).join("")}</div>
    ${groups.filter((g) => faqFor(g.faq).length).map((g) => `<section id="faq-${g.id}" class="faq-sec"><h2 class="sec-h">${esc(g.label)}</h2>${faqHtml(faqFor(g.faq))}</section>`).join("")}`;
  finish("faq", "FAQ");
}

function how() {
  stopAuto(); tourState = null; setSteps();
  const steps = [["Tell Haq what happened or what you need", "Pick a feature, or search in your own words. Haq works in twelve languages."],
    ["Haq works it out on your phone", "The rules are built into the app. Your answers stay on your phone. Haq has no account and keeps no copy of what you type."],
    ["You get laws, places and next steps", "Which laws may apply, where to go first and next, and a report or checklist you can copy or save."],
    ["You decide what to do", "Haq never files anything for you. You copy the report, make the call or send the form yourself."]];
  view.innerHTML = `<h1 class="page-h">How Haq works</h1><p class="lede">In plain words.</p>
    <ol class="how-steps">${steps.map(([h, p], i) => `<li><i>${i + 1}</i><div><b>${esc(h)}</b><p>${esc(p)}</p></div></li>`).join("")}</ol>
    <h2 class="sec-h">Common questions</h2>${faqHtml([
      ["Is Haq free?", "Yes. It is free, with no sign-up and no adverts."],
      ["Does Haq see what I type?", "No. Everything is worked out in your browser. Haq has no account and keeps no copy of your report. If you translate the page, only the page's text is sent, never what you typed."],
      ["Where do the laws come from?", "Every rule links to the official source, and Haq checks those pages every week for changes."],
      ["Is this legal advice?", "No. Haq gives legal information. For advice about your own case, speak to a lawyer or a legal aid centre."],
      ["Does it work without internet?", "Most of Haq works offline after your first visit. Page translation, official links and live location sharing need a connection."],
      ["How do I remove what Haq keeps?", "Open the menu and tap Clear data. It removes your language and dark-mode choice, the translation settings, what you saved in SOS and Know your data, and Haq's saved copies."]])}`;
  finish("how", "How Haq works");
}

// ----- Did you know? (same packs and rule as the current home page) -----
const sha = async (buf) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", buf))].map((b) => b.toString(16).padStart(2, "0")).join("");
async function pack(path) {
  const r = await fetch(path); if (!r.ok) throw new Error(path);
  const buf = await r.arrayBuffer();
  const m = await fetch("manifest.json", { cache: "no-cache" }).then((x) => (x.ok ? x.json() : null)).catch(() => null);
  if (m) { const e = m.packs.find((p) => p.path === path); if (!e || (await sha(buf)) !== e.sha256) throw new Error("integrity"); }
  return JSON.parse(new TextDecoder().decode(buf));
}
let allFacts = [], off = 0;
const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const slot = (d = new Date()) => Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 864e5) * 2 + (d.getHours() >= 12 ? 1 : 0);
// Official law names stay exactly as published; only the words that explain them are in the reader's language.
const LAW_WORDS = /as amended in 2026|commercial banks, from 1 January 2027|commercial banks|coming into force in stages|National Cyber Crime Reporting Portal|Emergency Response Support System and helplines|SEC cybersecurity disclosure rules \(US\)/g;
const lawText = (s) => s.replace(LAW_WORDS, (w) => t(w));
function drawFact() {
  const card = $("#fact"); if (!card || !allFacts.length) return;
  const d = day(), list = allFacts.filter((f) => (f.from || "0000-00-00") <= d && d <= (f.until || "9999-12-31"));
  if (!list.length) return;
  // Something people can still act on in time (lead) is the first card in India until noon. Then the others have their turn.
  const lead = !off && here() === "IN" && new Date().getHours() < 12 && list.find((x) => x.lead);
  const f = lead || list[(slot() + off) % list.length], tx = f[currentLang()] || f.en;
  $(".fact-title", card).textContent = tx.title; $(".fact-text", card).textContent = tx.text; $(".fact-example span", card).textContent = tx.example;
  $(".fact-law", card).textContent = lawText(f.law); $(".fact-src", card).href = f.source; $(".fact-src", card).hidden = !!tx.link;
  const own = $("#fact-own"); own.hidden = !tx.link; own.href = f.source; own.textContent = tx.link || ""; card.lang = currentLang(); card.hidden = false;
}
async function facts() {
  if (!allFacts.length) {
    const rs = await Promise.allSettled([pack("packs/awareness/india.json"), pack("packs/awareness/global.json")]);
    const [a, b] = rs.map((r) => (r.status === "fulfilled" ? r.value.facts : []));
    for (let i = 0, j = 0; i < a.length || j < b.length;) { if (i < a.length) allFacts.push(a[i++]); if (i < a.length) allFacts.push(a[i++]); if (j < b.length) allFacts.push(b[j++]); }
  }
  drawFact();
  $("#fact-next")?.addEventListener("click", () => { off += 1; const c = $("#fact"); c.classList.remove("swap"); void c.offsetWidth; c.classList.add("swap"); drawFact(); });
}
document.addEventListener("haq:lang", () => { drawFact(); $("#drawer-nav").innerHTML = drawerHtml(location.hash.split("/")[1] || "home"); hydrateIcons(document); refreshPage(); });

// ----- Settings and Clear data sheets (opened from the bottom bar and the menu) -----
const store = { get: (k, d) => { try { return localStorage.getItem(`haq.${k}`) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(`haq.${k}`, v); } catch { /* ignore */ } } };
const sheet = {
  settings() { $("#s-server").value = store.get("lt.server", ""); $("#s-server").placeholder = "https://libretranslate.com"; $("#s-key").value = store.get("lt.key", ""); $("#s-go").hidden = !canMachine(currentLang()); $("#s-msg").textContent = ""; $("#sheet-settings").showModal(); },
  clear() { $("#sc-msg").textContent = ""; $("#sheet-clear").showModal(); },
};
$("#dk-settings").addEventListener("click", sheet.settings);
$("#s-save").addEventListener("click", () => {
  const v = $("#s-server").value.trim();
  if (!v) { try { localStorage.removeItem("haq.lt.server"); localStorage.removeItem("haq.lt.key"); } catch { /* ignore */ } $("#s-key").value = ""; $("#s-msg").textContent = mt("Removed from this device."); $("#s-go").hidden = true; return; }
  if (!SERVER_OK.test(v)) { $("#s-msg").textContent = mt("Enter a server address starting with https://"); return; }
  store.set("lt.server", v); store.set("lt.key", $("#s-key").value.trim()); $("#s-msg").textContent = mt("Saved on this device."); $("#s-go").hidden = !canMachine(currentLang());
});
$("#s-go").addEventListener("click", () => { $("#sheet-settings").close(); document.getElementById("mt-go")?.click(); });
$("#sc-go").addEventListener("click", async () => {
  const mine = (k) => /^haq[.-]/.test(k), done = mt("Cleared. Reloading…"); // before the language choice is cleared
  try { Object.keys(localStorage).filter(mine).forEach((k) => localStorage.removeItem(k)); } catch { /* ignore */ }
  try { Object.keys(sessionStorage).filter(mine).forEach((k) => sessionStorage.removeItem(k)); } catch { /* ignore */ }
  try { for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); } catch { /* ignore */ }
  try { document.cookie.split(";").forEach((c) => { const n = c.split("=")[0].trim(); if (n) document.cookie = `${n}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`; }); } catch { /* ignore */ }
  try { for (const k of await caches.keys()) if (/^haq/.test(k)) await caches.delete(k); } catch { /* ignore */ }
  $("#sc-msg").textContent = done; setTimeout(() => location.assign(location.pathname), 600);
});
// The tips switch comes from Haq's own tips.js; it is drawn into the language bar's hidden settings, so it is moved here.
const tipsSet = document.getElementById("tips-set"); if (tipsSet) $("#tips-slot").append(tipsSet);
document.querySelectorAll(".nx-sheet").forEach((d) => d.addEventListener("click", (e) => { if (e.target === d) d.close(); }));

// The Haq logo refreshes the whole app and picks up a new version. Forms keep their answers for the visit, so nothing typed is lost.
$(".nx-brand a").addEventListener("click", async (e) => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault(); const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), sw = navigator.serviceWorker;
  const fresh = async () => { const r = await sw?.getRegistration(); if (!r || !navigator.onLine) return; const swap = new Promise((ok) => sw.addEventListener("controllerchange", ok, { once: true })); await r.update(); if (r.installing || r.waiting) await swap; };
  await Promise.race([fresh().catch(() => {}), wait(3000)]);
  history.replaceState(null, "", "#/"); scrollTo(0, 0); location.reload();
});

// ----- Router and opening animation -----
function route() {
  const [, a, b, c] = location.hash.split("/");
  stopAuto();
  document.body.classList.remove("tool-mode");
  if (a !== "f" && a !== "sos" && a !== "breach") closeTool();
  if (a === "f" && !ALL.some((x) => x.id === b)) { location.replace("#/"); return; }
  if (!a || a === "about") return home();
  const [, , , , d] = location.hash.split("/");
  const open = (id, m, k) => (/^\d+$/.test(m || "") ? feature(id, "how", +m) : feature(id, ["how", "faq"].includes(m) ? m : "use", +k || 0));
  if (a === "f") return open(b, c, d);
  // SOS and Data breach are emergencies: they open the tool itself, not an intro page (#235).
  if (a === "sos") { location.replace("sos/sos.html"); return; }
  if (a === "breach") return open(a, b, c);
  if (a === "faq") { faqPage(); if (b) setTimeout(() => document.getElementById("faq-" + b)?.scrollIntoView({ behavior: "smooth" }), 50); return; }
  if (a === "how") return how();
  home();
}
addEventListener("hashchange", route);
matchMedia("(max-width: 699px)").addEventListener("change", () => { if (/\/how/.test(location.hash)) route(); });
route();
if (document.documentElement.classList.contains("nx-splash")) { // 8 s, or until the first tap or key
  const root = document.documentElement, t = setTimeout(end, 8000);
  function end() { clearTimeout(t); removeEventListener("pointerdown", end, true); removeEventListener("keydown", end, true); root.classList.add("splash-end"); setTimeout(() => root.classList.remove("nx-splash", "splash-end"), 260); }
  addEventListener("pointerdown", end, true); addEventListener("keydown", end, true);
}

// ----- Search on every page: Haq's own search (../search.js), opened from the bar, "/" or Ctrl/Cmd+K -----
const openSearch = (q = "") => import("../search.js").then((m) => m.openSearch(q));
document.addEventListener("click", (e) => { const b = e.target.closest("[data-search]"); if (b) { e.preventDefault(); openSearch(b.dataset.search || ""); } });
addEventListener("keydown", (e) => {
  const el = document.activeElement, typing = /^(input|textarea|select)$/i.test(el?.tagName || "") || el?.isContentEditable;
  if (document.querySelector("dialog.srch[open]")) return;
  const key = (e.key || "").toLowerCase();
  if ((key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey)) { e.preventDefault(); openSearch(""); }
});
// Search results name pages of the current app ("report.html"); from here they sit one folder up.
document.addEventListener("click", (e) => {
  const a = e.target.closest("dialog.srch a[href]"); if (!a) return;
  const h = a.getAttribute("href");
  if (/^(https?:|tel:|mailto:|#|\.\.\/|\/)/.test(h)) return;
  e.preventDefault();
  const [file, frag] = h.split("#"), f = ALL.find((x) => !x.noEmbed && x.href.split("#")[0] === file);
  if (!f) { location.assign(file === "index.html" ? "#/" : h); document.querySelector("dialog.srch[open]")?.close(); return; }
  document.querySelector("dialog.srch[open]")?.close();
  pendingHash = frag ? "#" + frag : ""; if (frag) boxFor = "";
  const to = `#/f/${FEATURES.includes(f) ? f.id : "compliance"}`;
  if (location.hash === to) route(); else location.hash = to;
}, true);

// The language picked in the top bar is passed to the tool, which redraws in place and keeps what was typed.
document.addEventListener("haq:lang", (e) => { const sel = realDoc()?.getElementById("lang-select"); if (sel && sel.value !== e.detail) { sel.value = e.detail; sel.dispatchEvent(new Event("change", { bubbles: true })); } });

// The home page keeps itself current like every tool page: the shared script saves the offline copy and watches for a newer build.
// In other languages the page has often finished loading before this runs (it waits for the words), so "load" never comes.
const keep = () => setTimeout(() => import("../common.js"), 4000); document.readyState === "complete" ? keep() : addEventListener("load", keep, { once: true });
