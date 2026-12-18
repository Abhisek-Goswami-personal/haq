// Know your data (lab prototype). Everything runs on this device. No analytics, no network calls.
// The only things that leave are what the person chooses to send (mail, share, print, download).
import { parseText, CAT_LABEL, appName } from "./lib/report.js";
import { checksFor, questionFor, fixFor, score, rangeText } from "./lib/risk.js";
import { hourly, coAccess, frequencyCards, nightCards, trackerCards, timeline, connections, summaryOf, changed } from "./lib/findings.js";
import { evaluate, URGENT } from "./lib/rules.js";
import { COMPANIES, LAWS, buildLetter, observedLines, mailtoUrl, makePdf } from "./lib/proof.js";
import { requestCounter, inventory, wipe, pageRequests } from "./lib/selfaudit.js";
import { makeIcs } from "./lib/ics.js";
import { icon } from "../icons.js";
import { between, sentence } from "./lib/between.js";
import { TERMS, decode } from "./lib/glossary.js";
import { LAW_NAMES, LAW_IDS, lawFor, baseCites, citesFor } from "./lib/lawmap.js";
import { trackingLevel } from "./lib/tracking.js";
import { patterns } from "./lib/patterns.js";
import { packFor, PACKS } from "./lib/packmap.js";
import { CATEGORIES, typicalFor, improveFor, sectorFor, categoryOf, USAGE_NOTE, whyFor, appPath, SHOT_HOW } from "./lib/usage.js";
import { runSensors, tryLocation, tryCameraMic, matchRules, summary, reportText } from "./lib/onetap.js";
import { parseAgent, snapshot, uniqueness, checklist, levelName, motionTracker, trackerProfile } from "./lib/live.js";
import { rowsFromReport, ledgerText, GOES_NOTE, NO_GOES } from "./lib/ledger.js";
import { PORT_IDEA, portInfo, levelWord, programInfo } from "./lib/ports.js";
import { DEVICES } from "./lib/flow.js";
import { COUNTRIES, appsFor, typedApp, LAW_FOR_COUNTRY } from "./lib/apps.js";
import { validateLists, LISTS_FILE } from "./lib/lists.js";
import { snapshot as saveShot, parseSnapshot, compare } from "./lib/compare.js";
import { pageFor, authorityFor, FIND_CONTACT, safeLink } from "./lib/contacts.js";
import { readReply, followUp } from "./lib/reply.js";
import { tipsFor as regionTips, kindLabel, TIPS_VERSION } from "./lib/tips.js";
import { WATCH, analyse, finalScore, tips as tipsFor, SENSORS as TEXT_SENSORS, TRACKERS } from "./lib/textscan.js";
import { pdfText } from "./lib/pdftext.js";
import { ocrImage, ocrClose, OCR_NOTE } from "./lib/ocr.js";
import { startLanguage } from "./lib/tr.js";
startLanguage(); // English loads nothing; other languages swap the text as the page draws it
import { AS_REPORTED } from "./lib/match.js";
import { FREQS, EVENTS, HABITS_NOTE, OTHER_SITES, matchApp, habitsReport, habitsText, levelOf, appSets } from "./lib/habits.js";
import { SAFETY, COMMANDS, diagnose, parseAny, fmtBytes } from "./lib/terminal.js";

const counter = requestCounter(window);
const $ = (id) => document.getElementById(id);
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} }, del: (k) => { try { localStorage.removeItem(k); } catch {} } };
// Reading the words in pictures: on this device only, and it can be switched off (the switch is remembered here).
const ocrOn = () => store.get("haq-phone-ocr") !== "0";
const ocrSay = (t) => document.querySelectorAll(".ocrstatus").forEach((e) => { e.textContent = t; });
async function readPicture(f, { keep = false } = {}) {
  if (!ocrOn()) return { text: "", note: "Picture added. Reading pictures is switched off, so type or paste what you see." };
  ocrSay("Reading the picture on this device…");
  try {
    let r; try { r = await ocrImage(f, { onFiles: (u) => u.forEach((x) => counter.note("own-file", x)) }); } catch (e) { if (!keep || e.code === "big") throw e; await ocrClose(); r = await ocrImage(f, { onFiles: (u) => u.forEach((x) => counter.note("own-file", x)) }); } // one more try with a fresh reader
    const ic = r.icons && r.icons.length ? ` Also read ${r.icons.reduce((n, x) => n + x.kinds.length, 0)} permission icons on ${r.icons.length} apps by their shape.` : "";
    return { text: r.text, ocr: true, apps: (r.icons || []).map((x) => x.app), note: r.text.trim() ? `Read from the picture (${r.confidence}% sure). ${OCR_NOTE}${ic}` : "No words could be read in this picture. Try a sharper one, or paste the text." };
  } catch (e) { return { text: "", note: e.plain || "Could not read this picture." }; } finally { ocrSay(""); if (!keep) await ocrClose(); }
}
function ocrSwitch() {
  return h("div", {}, h("label", { class: "sw" }, h("input", { type: "checkbox", ...(document.getElementById("ocrswitch") ? {} : { id: "ocrswitch" }), checked: ocrOn(), on: { change: (e) => { store.set("haq-phone-ocr", e.target.checked ? "1" : "0"); if (!e.target.checked) ocrClose(); toast(e.target.checked ? "Reading pictures is on." : "Reading pictures is off."); } } }), "Read the words in pictures on this device"),
    h("p", { class: "small" }, "It loads about 7 MB from Haq's own site the first time you use it, then reads on this device. No picture is uploaded and nothing is kept. English text only for now."), h("p", { class: "small ocrstatus", role: "status" }));
}
const NS = "http://www.w3.org/2000/svg";
const h = (tag, props = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") el.className = v; else if (k === "on") for (const [e, f] of Object.entries(v)) el.addEventListener(e, f);
    else if (k.startsWith("aria-") && typeof v === "boolean") el.setAttribute(k, String(v));
    else if (v === true) el.setAttribute(k, ""); else if (v !== false && v != null) el.setAttribute(k, v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  return el;
};
// Redraw an element's content. null and false are skipped: the browser's own replaceChildren would write them as the words "null" and "false".
const put = (el, ...k) => el.append(...k.flat().filter((x) => x != null && x !== false));
const fill = (el, ...k) => el.replaceChildren(...k.flat().filter((x) => x != null && x !== false));
const svg = (tag, attrs = {}, ...kids) => { const el = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v); for (const k of kids.flat()) if (k != null) el.append(k.nodeType ? k : document.createTextNode(String(k))); return el; };
const meterBar = (p) => { const e = document.createElement("span"); e.style.width = p + "%"; return e; };
const bw = (p) => { const i = document.createElement("i"); i.style.setProperty("--w", p + "%"); return i; };
const toast = (m) => { const t = $("toast"); t.textContent = m; t.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("on"), 3500); };

const OS = [["ios", "iPhone"], ["android", "Android"], ["mac", "Mac"], ["win", "Windows"]];
const CAN_SEE = {
  ios: "Haq can read the App Privacy Report your iPhone keeps (the last 7 days, and only if you turned it on). It cannot see your apps, their permissions, or what they send. The checks come from you looking at your own Settings.",
  android: "Android has no report Haq can read. Haq walks you through your device's own Privacy dashboard and Permission manager, and you tell it what you see. It cannot see your apps or what they send.",
  mac: "A web page cannot read your Mac's privacy lists. Haq walks you through System Settings and you tell it what you see. It cannot see your apps or what they send.",
  win: "A web page cannot read your Windows privacy lists. Haq walks you through Settings and you tell it what you see. It cannot see your apps or what they send.",
};
const state = { law: store.get("haq-phone-law") || "dpdp", tab: "quick", sub: "report", country: "", os: store.get("haq-phone-os") || "", mode: "quick", answers: {}, report: null, step: 0,
  deep: null, loan: { asked: {}, confirmedList: false }, proof: { company: "zomato", contact: "", name: "", account: "", law: "dpdp", withPhone: false, withApps: false, appId: "" }, prev: null, lists: null, listsAsk: false, listsMsg: "", log: [], rep: null, busy: false, tryLoc: false, tryCam: false, flow: { step: 1, device: "", ver: "", suggested: false }, data: { country: store.get("haq-phone-country") || "", apps: [], files: [], pasted: "", result: null }, fromTerm: new Set(), habits: { apps: [], events: [], answers: { off: {}, adId: "unsure" } } };
try { state.prev = JSON.parse(store.get("haq-phone-last") || "null"); } catch {}

const bootAt = Date.now();
let liveTimer = null, liveStop = [], motionOff = null;
let termOff = null;

// Pick which law Haq reads the findings under. The choice is kept on this device only.
function setLaw(id) { state.law = id; state.proof.law = id; store.set("haq-phone-law", id); setTab(state.tab); }
// One law card: the question to ask, the provisions, and the steps. Shown under every finding.
function lawBlock(kind, what, ask) {
  const law = state.law || "dpdp", c = lawFor(kind, what, law);
  return h("details", { class: "law" }, h("summary", {}, "Which law covers this, and what can I do?"),
    h("p", {}, h("strong", {}, "Ask them: "), c.question),
    h("ul", {}, c.provisions.map((p) => h("li", {}, h("strong", {}, p.ref + ": "), p.says))),
    c.links.length ? h("p", { class: "small" }, "Read the law itself: ", ...c.links.map((l) => h("a", { href: l.url, target: "_blank", rel: "noopener noreferrer" }, l.label)), ". It opens only if you tap it.") : h("p", { class: "small" }, "Haq has no verified link to this law's text yet. Search for it on your regulator's own website."),
    h("ol", { class: "steps" }, c.route.map((t) => h("li", {}, t))),
    c.deadline ? h("p", { class: "small" }, h("strong", {}, "Time to answer: "), c.deadline) : null,
    h("p", { class: "small" }, c.note),
    h("div", { class: "row" },
      ask ? h("button", { class: "btn", type: "button", on: { click: () => { state.proof.appId = ask.id || ""; state.proof.withApps = true; state.proof.withPhone = true; state.proof.law = law; setTab("proof"); } } }, "Write the letter") : null,
      null));
}
// Give every "label next to a field" a real link, so screen readers and taps on the label work.
let labelN = 0;
function linkLabels(root) {
  for (const f of root.querySelectorAll(".field")) { const l = f.querySelector("label"), c = f.querySelector("input,select,textarea"); if (l && c && !l.htmlFor && !c.id) { c.id = "f" + (++labelN); l.htmlFor = c.id; } }
}
// ---------- country, then two tabs ----------
// Icons are fixed drawings from Haq's own set (no person's text goes in), turned into elements without writing HTML.
const iconNode = (name) => document.importNode(new DOMParser().parseFromString(icon(name).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" '), "image/svg+xml").documentElement, true);
// A plain chevron (no long arrows anywhere in the page), the way iOS draws one.
const chev = (d) => document.importNode(new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" class="chev" aria-hidden="true"><path d="${d === "l" ? "M15 6l-6 6 6 6" : "M9 6l6 6-6 6"}"/></svg>`, "image/svg+xml").documentElement, true);
const ico = (name) => h("span", { class: "ico" }, iconNode(name));
for (const e of document.querySelectorAll("[data-i]")) e.append(iconNode(e.dataset.i));
const SUBS = ["report", "term", "ledger", "scan", "live", "habits", "proof", "clean"];
const logIt = (what) => { state.log.push({ t: new Date().toLocaleTimeString("en-GB"), what }); };
function setCountry(c) {
  state.country = c; state.data.country = c;
  if (LAW_FOR_COUNTRY[c]) { state.law = LAW_FOR_COUNTRY[c]; state.proof.law = state.law; store.set("haq-phone-law", state.law); }
  $("lawfield").hidden = c !== "GLOBAL"; $("lawpick").value = state.law || "dpdp";
  $("tabs").hidden = !c; $("gate").classList.toggle("set", !!c); $("t-lend").hidden = c !== "IN"; if (c !== "IN" && state.tab === "loan") state.tab = "quick"; gateSections(); renderTips(); setTab(c ? state.tab : "quick");
}
// Nothing shows without data: until a country is chosen only the choice itself is on the page.
function gateSections() { if (!state.country) for (const id of ["v-quick", "v-build", "v-lend", "v-know", "v-help", "tipsdash"]) $(id).hidden = true; }
// Dark mode, the same switch as Haq's: light unless the person picks dark; remembered on this device only.
{ const tt = $("theme-toggle"), mark = () => tt && tt.setAttribute("aria-pressed", String(document.documentElement.getAttribute("data-theme") === "dark"));
  if (tt) { tt.addEventListener("click", () => { const dark = document.documentElement.getAttribute("data-theme") !== "dark"; if (dark) document.documentElement.setAttribute("data-theme", "dark"); else document.documentElement.removeAttribute("data-theme"); store.set("haq.theme", dark ? "dark" : "light"); mark(); }); mark(); } }
// The end of the page: start again. Refresh keeps your choices; Clear all data forgets everything this page held, then reloads.
function renderReset() {
  const sec = $("resetsec"); if (!sec) return;
  fill(sec, h("div", { class: "card", id: "resetcard" }, h("h2", { id: "reset-h" }, ico("refresh"), "Start again"),
    h("p", { class: "small" }, "Refresh reloads the page. Clear all data removes the report, your files and your saved choices from this device, then starts fresh. Haq keeps nothing on a server, so there is nothing to delete elsewhere."),
    h("div", { class: "row" },
      h("button", { class: "btn alt", type: "button", id: "refreshpage", on: { click: () => location.reload() } }, "Refresh"),
      h("button", { class: "btn", type: "button", id: "cleardata", on: { click: async () => {
        if (!confirm("Clear everything this page holds on this device (report, files, choices, offline copy) and start again?")) return;
        try { clearCheck(); await wipe(window); } catch { /* reload anyway */ }
        location.reload();
      } } }, "Clear all data"))));
}
// The tab bar is Haq's own bottom bar: the open tab is marked for screen readers and for the style.
function markTab(b, on) { b.setAttribute("aria-selected", on); if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); }
function setTab(t) {
  if (t === "tips") { setTab("know"); $("tipsdash").scrollIntoView({ behavior: calm() ? "auto" : "smooth" }); return; }
  if (t === "words") { setTab("help"); const d = $("wordsbox"); if (d) { d.open = true; d.scrollIntoView(); } return; }
  clearInterval(state.knowT);
  // Facts and tips live under Did you know; questions, plain words, feedback and reset live under Help. Neither sits under the checks any more.
  const side = t === "know" || t === "help" ? t : null;
  $("v-know").hidden = $("tipsdash").hidden = side !== "know" || !state.country; $("v-help").hidden = side !== "help" || !state.country;
  if (side) { for (const b of document.querySelectorAll("[data-tab]")) markTab(b, b.dataset.tab === side); $("v-quick").hidden = true; $("v-build").hidden = true; $("v-lend").hidden = true; if (state.country) { stopLive(); if (side === "know") renderKnow(); try { window.scrollTo({ top: $("tabs").offsetTop - 8 }); } catch {} } return; }
  const lend = t === "lend" || t === "loan";
  const sub = lend ? null : SUBS.includes(t) ? t : t === "build" ? state.sub : null, main = lend ? "lend" : sub ? "build" : "quick";
  state.tab = lend ? "loan" : sub || "quick"; if (sub) state.sub = sub;
  for (const b of document.querySelectorAll("[data-tab]")) markTab(b, b.dataset.tab === main);
  $("v-quick").hidden = main !== "quick" || !state.country; $("v-build").hidden = main !== "build" || !state.country; $("v-lend").hidden = main !== "lend" || !state.country;
  if (lend) { if (!state.country) return; stopLive(); renderLoan(); try { window.scrollTo({ top: $("tabs").offsetTop - 8 }); } catch {} return; }
  for (const x of SUBS) $("v-" + x).hidden = x !== (sub || state.sub);
  if (!state.country) return;
  if (main === "quick") { renderQuick(); stopLive(); return; }
  fill($("buildhead"), sub !== "report" ? h("div", { class: "row" }, h("button", { class: "btn alt", type: "button", id: "backsteps", on: { click: () => setTab("report") } }, "Back to the full check")) : null);
  if (sub !== "live") stopLive();
  if (sub === "report") renderReport(); if (sub === "ledger") renderLedger(); if (sub === "habits") renderHabits(); if (sub === "proof") { renderProof(); linkLabels($("v-proof")); } if (sub === "clean") renderClean(); if (sub === "term") { state.term2 = null; renderTerm(); } if (sub === "live") renderLive();
  try { window.scrollTo({ top: $("tabs").offsetTop - 8 }); } catch {}
}
// The Full check tab always opens its main screen, never whichever inner screen (habits, letter, deeper check) was open last.
for (const b of document.querySelectorAll("[data-tab]")) b.addEventListener("click", (e) => { e.preventDefault(); setTab(b.dataset.tab === "build" ? "report" : b.dataset.tab); });
$("seelog").addEventListener("click", () => setTab("clean"));
setInterval(() => { $("reqs").textContent = counter.outside(); }, 1000);
$("country").append(h("option", { value: "" }, "Choose your country…"), ...Object.entries(COUNTRIES).map(([k, v]) => h("option", { value: k, selected: state.country === k }, v)));
$("lawpick").append(...LAW_IDS.map((k) => h("option", { value: k }, LAW_NAMES[k])));
$("country").addEventListener("change", (e) => { setCountry(e.target.value); if (e.target.value) $("gate").scrollIntoView({ block: "start" }); }); // the first question lands on screen, no scrolling
$("lawpick").addEventListener("change", (e) => setLaw(e.target.value));


// ---------- the way forward: every step ends with a clear next button ----------
const nextRow = (label, tab, id) => h("div", { class: "navrow" }, h("button", { class: "btn alt", type: "button", on: { click: () => setTab("report") } }, "Back to the full check"), h("button", { class: "btn", type: "button", id, on: { click: () => setTab(tab) } }, label));
// A calendar that works in every browser. It starts empty, and a day is only chosen when you tap it.
function datePick(id, label, onChange) {
  let val = "", view = new Date(); view.setDate(1);
  const now = new Date(), iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, today = iso(now);
  const btn = h("button", { class: "btn alt", type: "button", id, "aria-haspopup": "dialog", "aria-expanded": false }), pop = h("div", { class: "card cal", role: "dialog", "aria-label": label, hidden: true });
  const set = (v) => { val = v; pop.hidden = true; btn.setAttribute("aria-expanded", "false"); draw(); onChange(); };
  const draw = () => {
    fill(btn, ico("clock"), val ? new Date(val + "T00:00").toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" }) : "Pick a date");
    const first = new Date(view.getFullYear(), view.getMonth(), 1), pad = (first.getDay() + 6) % 7, days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate(), cells = [];
    for (let i = 0; i < pad; i++) cells.push(h("span", {}));
    for (let d = 1; d <= days; d++) { const k = iso(new Date(view.getFullYear(), view.getMonth(), d)); cells.push(h("button", { type: "button", class: "day", "aria-pressed": val === k, disabled: k > today, on: { click: () => set(k) } }, String(d))); }
    const wk = [...Array(7)].map((_, i) => h("b", {}, new Date(2024, 0, 1 + i).toLocaleDateString(undefined, { weekday: "narrow" })));
    fill(pop, h("div", { class: "calhead" }, h("button", { type: "button", class: "btn alt", "aria-label": "Earlier month", on: { click: () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); draw(); } } }, chev("l")), h("strong", {}, view.toLocaleDateString(undefined, { month: "long", year: "numeric" })), h("button", { type: "button", class: "btn alt", "aria-label": "Later month", on: { click: () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); draw(); } } }, chev("r"))),
      h("div", { class: "calgrid" }, wk, cells), h("div", { class: "row" }, h("button", { type: "button", class: "btn alt", on: { click: () => set(today) } }, "Today"), h("button", { type: "button", class: "btn alt", on: { click: () => set("") } }, "Clear")));
  };
  btn.addEventListener("click", () => { pop.hidden = !pop.hidden; btn.setAttribute("aria-expanded", String(!pop.hidden)); });
  draw();
  return { el: h("div", { class: "datepick" }, btn, pop), get value() { return val; } };
}
// The texts behind the report, the match and the proof bundle (kept on this device; the person copies or downloads them).
function deviceReportText() {
  const R = state.rep, law = state.law || "dpdp";
  return reportText({ items: R.items, sensors: R.sensors, rules: R.rules, log: state.log, when: R.when, lawName: lawFor("exposure", "", law).law, lawLinks: lawFor("access", "data", law).links, questionFor: (r) => lawFor(r.kind, r.what, law).question });
}
function matchText() {
  const R = state.data.result, law = state.law || "dpdp", L = lawFor("access", "data", law);
  return ["Know your data: match report", `Made on this device at ${R.when.toLocaleString("en-GB")}. Nothing was sent anywhere.`, AS_REPORTED, ((sc) => `Score about ${span(sc)} out of 100 (${sc.band}).` + (sc.quick ? " It counts your quick check answers." : ""))(currentScore()), "", "FOUND", ...R.rows.map((r) => `- ${r.title}${r.times ? ` (${r.times} times)` : ""}: ${r.found}. Line: ${r.evidence}`), "", `LAW (${LAW_NAMES[law]})`, ...L.links.map((l) => `- ${l.label}: ${l.url}`), ...L.route.map((t) => `- ${t}`), "", "WHAT TO DO", ...R.tips.map((t) => `- ${t.tip}`)].join("\n");
}
// Haq's existing rule packs for the apps you picked or that matched: the rules, the grievance contact, and where each rule comes from.
function packsCard() {
  const D = state.data, names = [...new Set([...D.apps, ...(D.result ? D.result.rows.map((r) => r.app).filter(Boolean) : [])])], found = names.map((n) => packFor(n)).filter(Boolean);
  const seen = new Set(), list = found.filter((x) => !seen.has(x.id) && seen.add(x.id));
  if (!list.length) return null;
  return h("div", { class: "card", id: "packscard" }, h("h3", {}, "Haq's rule packs for your apps"), h("p", { class: "small" }, "These packs are community drafts written from each company's own terms and the rules named. A rule is shown with where it comes from; a draft can be wrong, so read the source."),
    ...list.map((x) => h("details", {}, h("summary", {}, `${x.name} (${x.category}, version ${x.version}, ${x.status.replace("-", " ")})`),
      h("ul", {}, x.rules.map((r) => h("li", {}, h("strong", {}, r.title + ". "), r.text, " ", h("a", { href: r.source, target: "_blank", rel: "noopener noreferrer" }, "Source")))),
      x.grievance && x.grievance.email ? h("div", {}, h("p", {}, h("strong", {}, "Grievance contact: "), x.grievance.email), h("p", { class: "small" }, x.grievance.note), h("button", { class: "btn alt", type: "button", on: { click: async () => { try { await navigator.clipboard.writeText(x.grievance.email); toast("Copied."); } catch { toast("Could not copy."); } } } }, "Copy the contact")) : null)),
    h("p", { class: "small" }, "If something already happened to you, use Haq's ", h("a", { href: "../report.html" }, "report page"), " or ", h("a", { href: "../scam.html" }, "scam page"), "."));
}
function currentTracking() { const rep = state.rep, rows = state.data.result ? state.data.result.rows : []; return trackingLevel({ items: rep ? rep.items : [], sensors: rep ? rep.sensors : [], rows, uniq: rep ? uniqueness(rep.items) : { bits: 0, seen: 0 }, silent: rep ? summary(rep.items, rep.sensors).silent.length : 0 }); }
function trackingText() { const k = currentTracking(); return [`How much you are tracked: about ${k.score} out of 100 (${k.level}). Haq's own scale, ${AS_REPORTED}`, ...k.parts.map((x) => `- ${x.label}: ${x.value} of ${x.max} (${x.detail})`)].join("\n"); }
const LEND_NONE = "Not done. Open the Lending app check tab to add it.";
function lendText() {
  const L = state.loan, r = loanEval(); if (!r || !(L.app || ["source", "lender", "directory", "kfs", "grievance"].some((k) => L[k]))) return LEND_NONE;
  return [`App: ${L.app || "not named"}`, r.verdict, ...r.flags.map((f) => `- ${f}`), "Rules and laws that apply:", ...r.cards.filter((c) => c.status !== "cannot").map((c) => `- ${c.rule} (${c.status === "differs" ? "differs from this published rule" : "matches"}). Source: ${c.source}`), ...loanLaws().map((t) => `- ${t}`), AS_REPORTED].join("\n");
}
// The quick check's answers. "Not sure" is listed but never counted, and it is not proof of anything.
const quickList = () => checksFor(guessOs(), "quick"), quickDone = () => quickList().filter((c) => state.answers[c.id] && state.answers[c.id] !== "unsure");
function quickText() {
  const os = guessOs(), said = { none: "None", one: "One", many: "Two or more", unsure: "Not sure (not counted)" }, sc = score({ os, mode: "quick", answers: state.answers, report: state.report });
  return [`Privacy score about ${rangeText(sc)} out of 100, from ${quickDone().length} of ${quickList().length} questions. An estimate from your own answers.`, ...quickList().filter((c) => state.answers[c.id]).map((c) => `- ${questionFor(c, os)} ${said[state.answers[c.id]] || state.answers[c.id]}`), ...sc.fixes.slice(0, 4).map((f) => `- To fix: ${f.text}`)].join("\n");
}
// A proof bundle needs something real in it. With nothing answered, or only "Not sure", there is no bundle.
const hasProof = () => !!(quickDone().length || state.rep || state.data.result || lendText() !== LEND_NONE || state.habits.apps.length || state.deep);
const deepText = () => { const d = state.deep; return [`Checked at ${d.when.toLocaleString("en-GB")}: ${d.n} program${d.n === 1 ? "" : "s"} talking to the internet, ${d.total} connections.`, d.check.length ? `Worth a look: ${d.check.join(", ")}.` : "Nothing marked worth a look.", ...(d.unknown.length ? [`Not in Haq's list: ${d.unknown.join(", ")}.`] : []), ...d.rows.map((x) => "- " + x), "This shows which programs were connected at that moment, not what they sent. It is not a virus scan."].join("\n"); };
function proofBundleText() {
  const p = state.proof, law = p.law || state.law || "dpdp", au = authorityFor(law), { contact, text } = currentLetter(), L = lawFor("access", "data", law);
  const parts = [["PART 0: YOUR ANSWERS (QUICK CHECK)", quickDone().length ? quickText() : null], ["PART 1: WHAT THIS BROWSER SHOWED", state.rep ? deviceReportText() : null], ["PART 2: MATCH AND SCORE", state.data.result ? matchText() : null], ["PART 2B: HOW MUCH YOU ARE TRACKED", state.rep ? trackingText() : null],
    ["PART 2C: LENDING APP CHECK", lendText() === LEND_NONE ? null : lendText()], ["PART 2D: APPS AND HABITS (ESTIMATE)", state.habits.apps.length ? habitsText(habitsReport(state.habits)) : null], ["PART 2E: PROGRAMS TALKING TO THE INTERNET (THIS COMPUTER)", state.deep ? deepText() : null]];
  const out = ["Know your data: proof bundle", `Made on this device at ${new Date().toLocaleString("en-GB")}. Nothing was sent anywhere.`, AS_REPORTED, ""];
  for (const [title, body] of parts) if (body) out.push(title, body, "");
  out.push("PART 3: YOUR LETTER", text, "");
  out.push(`PART 4: THE LAW, AND WHERE TO COMPLAIN (${LAW_NAMES[law] || law})`, `- Send the letter to: ${contact || "the company's privacy contact"}`, ...L.links.map((l) => `- Read the law: ${l.label}: ${l.url}`), ...L.route.map((t) => `- ${t}`), `- If the company does not help: ${au.name}: ${au.url}`);
  const left = parts.filter(([, body]) => !body).map(([title]) => title.replace(/^PART \w+: /, "").toLowerCase());
  if (left.length) out.push("", "NOT IN THIS BUNDLE (not done): " + left.join("; ") + ".");
  return out.join("\n");
}

// ---------- scan ----------
function buildScan() {
  const v = $("v-scan"); v.replaceChildren();
  if (!state.os) put(v, h("div", { class: "card" }, h("h2", {}, "1. What are you checking?"),
    h("div", { class: "grid" }, OS.map(([id, name]) => h("button", { class: "devtile", type: "button", "aria-pressed": state.os === id, on: { click: () => { state.os = id; state.answers = {}; state.step = 0; store.set("haq-phone-os", id); if (id !== "ios") { state.report = null; } buildScan(); } } }, name)))));
  if (!state.os) return;
  put(v, h("div", { class: "card" }, h("h2", {}, "What Haq can and cannot see"), h("p", {}, CAN_SEE[state.os]), h("p", { class: "small" }, "Haq will never ask you to run a command or paste anything.")));
  put(v, h("div", { class: "card" }, h("h2", {}, "How much time do you have?"), h("div", { class: "opts" },
    [["quick", "Two minutes (the biggest risks)"], ["deep", "Full check"]].map(([m, t]) => h("label", {}, h("input", { type: "radio", name: "mode", value: m, checked: state.mode === m, on: { change: () => { state.mode = m; state.step = 0; buildScan(); } } }), t)))));
  if (state.os === "ios") put(v, reportCard());
  put(v, settingsEvidenceCard());
  put(v, h("div", { class: "livebar", id: "scanbar", "aria-live": "polite" }), h("div", { class: "card", id: "checks" }));
  put(v, h("div", { id: "results" }));
  put(v, handoffs());
  buildChecks(); renderResults();
}

// A place to add a PDF or screenshots of the device's own Settings right here, for every device. They are read on this device and matched later.
function settingsEvidenceCard(sfx = "") {
  const D = state.data, list = h("div", { id: "setlist" + sfx }), out = h("div", { id: "setout" + sfx, "aria-live": "polite" });
  const how = { ios: "Settings > Privacy & Security, then the screen for Camera, Location and so on.", android: "Settings > Security and privacy > Privacy > Permission manager (the names differ by phone).", mac: "System Settings > Privacy & Security.", windows: "Settings > Privacy & security." }[state.os] || "your device's Privacy settings.";
  const draw = () => fill(list, ...D.files.map((f) => h("div", { class: "row" }, f.img ? h("img", { src: f.img, alt: "", width: 56, height: 56, class: "thumb" }) : null, h("span", {}, h("strong", {}, f.name), h("br", {}), h("span", { class: "small" }, f.note)))));
  const input = h("input", { type: "file", id: "setfiles" + sfx, multiple: true, class: "visually", on: { change: async (e) => { const picked = [...e.target.files]; e.target.value = ""; await readFiles(picked, draw); draw(); } } });
  const card = h("div", { class: "card", id: "setevidence" + sfx }, h("h2", {}, "Add a PDF or screenshots of your Settings"),
    h("p", {}, "Take screenshots of " + how + " Add them here, or a PDF. Haq reads the words on this device and matches them in the next steps. Nothing is uploaded."),
    h("div", { class: "row" }, h("label", { class: "btn", for: "setfiles" + sfx }, "Add a PDF or screenshots"), input,
      h("button", { class: "btn alt", type: "button", id: "setmatch" + sfx, on: { click: () => { runMatch(); const R = D.result; fill(out, h("p", { class: "big", id: "setscore" + sfx }, `Privacy score about ${R.sc.low}–${R.sc.high} out of 100 (${R.sc.band})`), h("p", { class: "small" }, AS_REPORTED + ` Read ${R.lines} lines.`), ...R.rows.slice(0, 8).map((r) => h("p", {}, h("strong", {}, r.title), " ", h("span", { class: "small" }, "Line: " + r.evidence))), R.rows.length ? null : h("p", { class: "note" }, "Nothing matched yet. Add more, or open the full path for the whole report.")); } } }, "Match what I added")), ocrSwitch(), list, out);
  draw(); return card;
}
function reportCard() {
  const st = h("p", { id: "rstatus", class: "small", role: "status" }, state.report ? ("Report loaded. It stays in this page's memory and is dropped when you close it.") : "No report added yet.");
  const input = h("input", { type: "file", id: "rfile", class: "visually" });
  input.addEventListener("change", () => input.files[0] && loadFile(input.files[0]));
  return h("div", { class: "card" }, h("h2", {}, "2. Your iPhone's App Privacy Report (optional, the most detailed part)"),
    h("ol", {}, h("li", {}, "On your iPhone open Settings > Privacy & Security > App Privacy Report and tap Turn On. Nothing is recorded before this."),
      h("li", {}, "Wait about a week. The report keeps the last 7 days."), h("li", {}, "On the same screen choose the save or share option (the name varies) and save it to Files."), h("li", {}, "Add that file here.")),
    h("div", { class: "row" }, h("button", { class: "btn alt", type: "button", id: "copypath", on: { click: async () => { try { await navigator.clipboard.writeText("Settings > Privacy & Security > App Privacy Report"); toast("Path copied."); } catch { toast("Could not copy. Select the path in step 1 and copy it."); } } } }, "Copy the path"), h("label", { class: "btn", for: "rfile" }, "Add my report"), input,
      h("button", { class: "btn alt", type: "button", on: { click: remind } }, "Remind me in 7 days")), st,
    h("p", { class: "small" }, "The file is read on this device only. Do not upload it to any other site."));
}
function remind() {
  download("haq-privacy-report-reminder.ics", makeIcs({ title: "Export my App Privacy Report to Haq", description: "Settings > Privacy & Security > App Privacy Report, save it, add it to Haq. Nothing is uploaded.", startInDays: 7, repeat: "MONTHLY" }), "text/calendar");
  toast("Reminder file saved. Open it to add it to your calendar.");
}
async function loadFile(file) {
  if (file.size > 80 * 1024 * 1024) { toast("That file is too large to be a report (over 80 MB)."); return; }
  const set = (m) => { const s = $("rstatus"); if (s) s.textContent = m; };
  set("Reading… 0%");
  let done = false;
  try {
    const w = new Worker("worker.js", { type: "module" });
    w.onmessage = (e) => { if (e.data.progress != null) set(`Reading… ${Math.round(e.data.progress * 100)}%`); else if (e.data.result) { done = true; w.terminate(); gotReport(e.data.result); } else if (e.data.error) { done = true; w.terminate(); set(e.data.error); } };
    w.onerror = async () => { if (!done) { done = true; w.terminate(); try { gotReport(parseText(await file.text())); } catch { set("Could not read that file."); } } };
    w.postMessage({ file, tz: new Date().getTimezoneOffset() });
  } catch { try { gotReport(parseText(await file.text())); } catch { set("Could not read that file."); } }
}
function loadReportText(text) { gotReport(parseText(text)); }
function gotReport(r) {
  if (!r.lines || (!r.totals.apps && !r.totals.domains)) { const s = $("rstatus"); if (s) s.textContent = "Haq could not find app activity in that file. Is it the App Privacy Report?"; return; }
  state.report = r; buildScan(); toast("Report read on this device.");
}

// "Not sure": show how to find the number. The first fix step is always the Settings path to the list.
const unsureTip = (c, os, on) => h("p", { class: "note unsuretip", role: "status", hidden: !on }, "How to find out: " + (fixFor(c, os)[0] || "Open your device's Settings, then Privacy.") + (c.kind === "count" ? " Count the apps that are switched on, then tap the number." : " Then tap Yes or No."));
function buildChecks() {
  const box = $("checks"); if (!box) return; box.replaceChildren();
  const list = checksFor(state.os, state.mode);
  const shown = list;
  put(box, h("h2", {}, state.os === "ios" ? "3. A few things to look at in Settings" : "2. A few things to look at in Settings"), h("p", { class: "small" }, "Menu names vary by device and system version. Use the Settings search if you can't find one."));
  for (const c of shown) {
    const opts = c.kind === "count" ? [["none", "None"], ["one", "One"], ["many", "Two or more"], ["unsure", "Not sure"]] : [["yes", "Yes"], ["no", "No"], ["unsure", "Not sure"]];
    const tip = unsureTip(c, state.os, state.answers[c.id] === "unsure");
    put(box, h("fieldset", {}, h("legend", {}, questionFor(c, state.os)), state.fromTerm.has(c.id) ? h("p", { class: "small" }, "Filled in from your terminal output. Change it if it is wrong.") : null, h("details", {}, h("summary", {}, "What could go wrong"), h("p", {}, c.why)),
      h("div", { class: "opts", role: "radiogroup" }, opts.map(([val, lab]) => h("label", {}, h("input", { type: "radio", name: c.id, value: val, checked: state.answers[c.id] === val, on: { change: () => { state.answers[c.id] = val; tip.hidden = val !== "unsure"; renderResults(); } } }), lab))), tip));
  }
}

function ring(s) {
  const C = 2 * Math.PI * 52, C2 = 2 * Math.PI * 62;
  return svg("svg", { class: "ring", viewBox: "0 0 150 150", role: "img", "aria-label": `Score ${rangeText(s)} out of 100, based on ${Math.round(s.coverage * 100)} percent of the checks` },
    svg("circle", { class: "bg", cx: 75, cy: 75, r: 52 }),
    svg("circle", { class: "arc", cx: 75, cy: 75, r: 52, "stroke-dasharray": `${(C * s.mid) / 100} ${C}`, transform: "rotate(-90 75 75)" }),
    svg("circle", { class: "cov", cx: 75, cy: 75, r: 62, "stroke-dasharray": `${C2 * s.coverage} ${C2}`, transform: "rotate(-90 75 75)" }),
    svg("text", { x: 75, y: 82, "font-size": s.full ? 34 : 26 }, rangeText(s)));
}

function renderResults() {
  const box = $("results"); if (!box) return; box.replaceChildren();
  const s = score({ os: state.os, mode: state.mode, answers: state.answers, report: state.report });
  const sb = $("scanbar"), nTot = checksFor(state.os, state.mode).length, nDone = Object.keys(state.answers).filter((k) => state.answers[k] && state.answers[k] !== "unsure").length;
  if (sb) { sb.className = "livebar pop " + (!s.done ? "" : s.mid >= 70 ? "ok" : s.mid >= 45 ? "warn" : "bad"); fill(sb, h("span", { class: "dot" }), h("div", { class: "grow" }, h("b", {}, s.done ? `Your range: ${rangeText(s)} out of 100` : "Answer a question. Your range appears here."), h("div", { class: "progress" }, bw(Math.round((nDone / Math.max(1, nTot)) * 100)))), h("span", { class: "small" }, `${nDone} of ${nTot} answered`)); }
  if (!s.done) { put(box, h("div", { class: "card" }, h("h2", {}, "Your range"), h("p", {}, "Answer a few of the questions above (or add your report) and your range appears here."))); return; }
  const pct = Math.round(s.coverage * 100);
  const meter = h("div", { class: "meter", role: "img", "aria-label": `Coverage ${pct} percent` }, h("span")); meter.firstChild.style.width = pct + "%";
  put(box, h("div", { class: "card" }, h("h2", {}, "Your range"), h("div", { class: "scorebox" }, ring(s),
    h("div", {}, h("p", {}, h("strong", {}, rangeText(s)), " out of 100"), h("p", { class: "small" }, `Haq checked ${s.done} of ${s.total} things (${pct}%). ${s.full ? "That is everything in this check." : "It is a range because it could not see the rest."}`), meter,
      h("p", { class: "small" }, "An estimate from what you gave Haq. Not a security scan, not a certificate. It cannot tell you your device is free of malware."))),
    h("details", {}, h("summary", {}, "How this is worked out"), h("ul", {}, s.parts.length ? s.parts.map((p) => h("li", {}, `${p.label}: −${p.points}`)) : h("li", {}, "Nothing found in what you checked."), s.bonus ? h("li", {}, `Good habits: +${s.bonus}`) : null),
      h("p", { class: "small" }, "Weights are starting guesses. The range's lower end assumes the unchecked things could be worse."))));
  if (s.combos.length) put(box, h("div", { class: "card" }, h("h2", {}, "Worth a closer look"), s.combos.map((c) => h("p", { class: "note" }, c.text))));
  if (s.fixes.length) put(box, h("div", { class: "card" }, h("h2", {}, "Easiest wins first"), s.fixes.slice(0, 5).map((f) => h("details", {}, h("summary", {}, `${f.text} (about +${f.gain} points back)`), h("p", {}, f.why), h("ol", {}, f.steps.map((t) => h("li", {}, t)))))));
  if (state.report) put(box, reportView(state.report));
  put(box, saveBox(s));
}

function saveBox() {
  const has = !!state.prev, id = "savechk";
  const cur = state.report ? summaryOf(state.report) : null;
  const ch = cur && state.prev ? changed(state.prev, cur) : null;
  const els = [h("h2", {}, "What changed")];
  if (!cur) els.push(h("p", { class: "small" }, "Add a report to compare it with the last one."));
  else {
    if (ch) els.push(h("p", {}, `Since ${new Date(state.prev.when).toLocaleDateString()}: ${ch.newApps.length} new app${ch.newApps.length === 1 ? "" : "s"} using sensitive access, ${ch.more.length} with noticeably more use, tracker domains ${ch.trackerDelta >= 0 ? "+" : ""}${ch.trackerDelta}.`), ch.newApps.map((a) => h("p", { class: "small" }, `New: ${a.id} (${a.cats.map((c) => CAT_LABEL[c] || c).join(", ")})`)), ch.more.map((m) => h("p", { class: "small" }, `More: ${m.id} ${CAT_LABEL[m.cat] || m.cat} ${m.was} to ${m.now}`)));
    else els.push(h("p", { class: "small" }, "No earlier summary on this device."));
    els.push(h("label", { class: "sw" }, h("input", { type: "checkbox", id, checked: has, on: { change: (e) => { if (e.target.checked) { store.set("haq-phone-last", JSON.stringify(cur)); toast("A small summary is kept on this device."); } else if (!e.target.checked) { store.del("haq-phone-last"); toast("Summary removed."); } } } }), "Keep a small summary on this device so next time I can see what changed"));
    if (has) els.push(h("button", { class: "link", type: "button", on: { click: () => { store.del("haq-phone-last"); state.prev = null; renderResults(); } } }, "Delete the saved summary"));
  }
  return h("div", { class: "card" }, els);
}


// When the day it happens, and which apps wake together. Counts from the saved report, never a verdict.
function patternCard(r) {
  const H = hourly(r), co = coAccess(r), box = h("div", { class: "card", id: "patterns" });
  if (!H.total) return null;
  const max = Math.max(...H.bins), hr = (n) => `${String(n).padStart(2, "0")}:00`;
  put(box, h("h2", {}, "Time of day"),
    h("p", {}, `Most use is around ${hr(H.peak)}. ${H.nightShare}% of the ${H.total} uses fell between midnight and 5am.` + (H.nightShare >= 20 ? " That is a lot for a time you are usually asleep, so it is worth asking why." : "")),
    h("div", { class: "hours", role: "img", "aria-label": "Uses per hour of the day, midnight to 11pm" }, H.bins.map((n, i) => { const b = document.createElement("i"); b.style.setProperty("--h", Math.round((n / (max || 1)) * 100) + "%"); if (i < 5) b.className = "night"; b.title = `${hr(i)}: ${n}`; return b; })),
    h("div", { class: "hourlabels small" }, h("span", {}, "12am"), h("span", {}, "6am"), h("span", {}, "12pm"), h("span", {}, "6pm"), h("span", {}, "11pm")));
  if (co.length) put(box, h("h3", {}, "Apps that woke together"), h("ul", {}, co.slice(0, 6).map((c) => h("li", {}, `${c.apps.join(" and ")} used your ${(CAT_LABEL[c.cat] || c.cat).toLowerCase()} within a minute of each other, ${c.times} times.`))),
    h("p", { class: "small" }, "Apps often wake for the same reason, such as a notification. Together with shared tracker companies it can also mean shared code. Ask, do not assume."));
  return box;
}
function reportView(r) {
  const out = h("div", {});
  const when = r.window ? `${new Date(r.window.from).toLocaleDateString()} to ${new Date(r.window.to).toLocaleDateString()}` : "";
  put(out, h("div", { class: "card" }, h("h2", {}, "From your report"),
    h("p", {}, `${r.totals.apps} apps, ${r.totals.accessEvents} uses of camera, microphone, location, photos or contacts, ${r.totals.domains} domains contacted${when ? ", " + when : ""}.`),
    r.warnings.map((w) => h("p", { class: "note" }, w)), h("p", { class: "small" }, "The report lists domains, not the data sent. A domain flagged as tracking is an indicator, not proof of harm.")));
  const f = frequencyCards(r);
  if (f.length) put(out, h("div", { class: "card" }, h("h2", {}, "How often"), f.map((c) => h("div", {}, h("h3", {}, c.title), h("ul", {}, c.lines.map((l) => h("li", {}, l)), c.more ? h("li", {}, `and ${c.more} more`) : null), lawBlock("access", (CAT_LABEL[c.cat] || c.cat).toLowerCase(), { id: c.apps?.[0]?.id })))));
  const n = nightCards(r), t = trackerCards(r);
  if (n.length || t.length) put(out, h("div", { class: "card" }, h("h2", {}, "Worth a look"), n.map((c) => h("div", {}, h("p", { class: "note" }, c.text), lawBlock("night", (CAT_LABEL[c.cat] || c.cat).toLowerCase(), { id: c.id }))), t.map((c) => h("div", {}, h("p", { class: "note" }, c.text), lawBlock("tracker", "", { id: c.id })))));
  const tl = timeline(r); if (tl.rows.length) put(out, h("div", { class: "card" }, h("h2", {}, "When it happened"), h("div", { class: "svgwrap" }, drawTimeline(tl)), h("p", { class: "small" }, "Each dot is one use. Dots between the first and last lines are inside the 7 days.")));
  const pc = patternCard(r); if (pc) put(out, pc);
  const cn = connections(r); if (cn.edges.length) put(out, h("div", { class: "card" }, h("h2", {}, "Who your apps talked to"), h("div", { class: "svgwrap" }, drawConnections(cn)), h("p", { class: "small" }, "Red lines are domains your device flags as tracking. Company names are a best guess from a small list; \"unknown\" means Haq does not know.")));
  put(out, betweenCard(r));
  put(out, h("div", { class: "card" }, h("h2", {}, "Domains contacted"), h("div", { class: "svgwrap" }, h("table", {}, h("thead", {}, h("tr", {}, ["Domain", "Likely company", "What for", "Tracking?", "Apps"].map((x) => h("th", {}, x)))),
    h("tbody", {}, r.domains.slice(0, 25).map((d) => h("tr", {}, h("td", {}, d.domain), h("td", {}, d.company.name), h("td", {}, d.company.role), h("td", {}, d.tracker ? "flagged" : "no"), h("td", {}, d.apps.length))))))));
  return out;
}
function betweenCard(r) {
  const b = between(r); const shared = b.rows.filter((x) => x.shared);
  const card = h("div", { class: "card", id: "between" }, h("h2", {}, "Between your apps"),
    h("p", {}, shared.length ? (b.sharedProfiling === 1 ? "1 company that works in ads, analytics or ad measurement was" : `${b.sharedProfiling} companies that work in ads, analytics or ad measurement were`) + " reached by two or more of your apps." : "No company on Haq's short list was reached by more than one of your apps."),
    h("p", { class: "small" }, "This is who was contacted, not what was sent, and it cannot show whether you agreed. Ask the apps (the letter in the full check helps) which companies they share with and on what basis."));
  for (const x of shared.slice(0, 12)) put(card, h("details", {}, h("summary", {}, `${x.company}: ${x.apps.length} apps`), h("p", {}, sentence(x)), x.cats.length ? h("p", { class: "small" }, `These apps also used: ${x.cats.map((c) => (CAT_LABEL[c] || c).toLowerCase()).join(", ")}.`) : null));
  if (b.linked.length) put(card, h("h3", {}, "Apps linked through the same company"), h("ul", {}, b.linked.slice(0, 8).map((p) => h("li", {}, `${p.a} and ${p.b}: via ${p.via.join(", ")}`))));
  return card;
}
function drawTimeline(tl) {
  const W = 640, L = 210, R = 10, rowH = 26, top = 24, H = top + tl.rows.length * rowH + 8, span = Math.max(1, tl.to - tl.from), days = Math.max(1, Math.round(span / 864e5));
  const s = svg("svg", { viewBox: `0 0 ${W} ${H}`, width: "100%", role: "img", "aria-label": "When apps used your camera, microphone, location, photos or contacts" });
  for (let d = 0; d <= days; d++) { const x = L + ((W - L - R) * d) / days; put(s, svg("line", { x1: x, x2: x, y1: top - 8, y2: H - 4, class: "tl-grid" })); }
  put(s, svg("text", { x: L, y: 12 }, new Date(tl.from).toLocaleDateString()), svg("text", { x: W - R, y: 12, "text-anchor": "end" }, new Date(tl.to).toLocaleDateString()));
  tl.rows.forEach((r, i) => { const y = top + i * rowH + 13; put(s, svg("text", { x: 4, y: y + 4 }, r.label.slice(0, 34))); for (const t of r.events) put(s, svg("circle", { cx: (L + ((W - L - R) * (t - tl.from)) / span).toFixed(1), cy: y, r: 3, class: "tl-dot" })); });
  return s;
}
function drawConnections(c) {
  const W = 640, rows = Math.max(c.apps.length, c.companies.length), H = 20 + rows * 24, s = svg("svg", { viewBox: `0 0 ${W} ${H}`, width: "100%", role: "img", "aria-label": "Lines from your apps to the companies they contacted" });
  const ay = (i) => 16 + i * 24 + 4, cy = (i) => 16 + i * 24 + 4;
  for (const e of c.edges) put(s, svg("line", { x1: 165, y1: ay(c.apps.indexOf(e.app)) - 4, x2: 470, y2: cy(c.companies.indexOf(e.company)) - 4, class: e.tracker ? "edge trk" : "edge" }));
  c.apps.forEach((a, i) => put(s, svg("text", { x: 160, y: ay(i), "text-anchor": "end" }, a.slice(0, 26))));
  c.companies.forEach((n, i) => put(s, svg("text", { x: 476, y: cy(i) }, n.slice(0, 30))));
  return s;
}

function handoffs() {
  const items = [["Someone else controls your device or follows you?", "Apple's Safety Check (iPhone, iOS 16 or later) can stop sharing with people and apps. For stalkerware, look for signs (battery drain, strange apps, someone knowing things they shouldn't) and ask a trusted expert; Haq cannot detect it."],
    ["Phone lost, or SIMs in your name? (India)", "The Sanchar Saathi portal from the Department of Telecommunications can block a lost phone and show connections in your name. Haq does not do this."],
    ["Think a device is infected?", "Haq cannot find malware. India's Cyber Swachhta Kendra lists free bot-removal tools. Elsewhere, use your device maker's built-in scanner or a well-known security app from the official store."]];
  return h("div", { class: "card" }, h("h2", {}, "What Haq does not do (and who does)"), items.map(([t, p]) => h("details", {}, h("summary", {}, t), h("p", {}, p))));
}

// ---------- loan app ----------
// ---------- the lending app check: RBI list, the same sensor data, the rules, then the laws that apply ----------
const LOAN_PERMS = [["contacts", "My contacts", "contacts"], ["media", "My photos, files or media", "photos"], ["call_log", "My call logs", "calls"], ["location_always", "My location all the time", "location"]];
// What the person already gave (matched rows for this app) becomes the answers to "what did it ask for".
function loanAuto(app) {
  const rows = (state.data.result ? state.data.result.rows : []).filter((r) => r.sensor && (!app || (r.app && r.app.toLowerCase().includes(app.toLowerCase()))));
  const auto = {}, from = [];
  for (const r of rows) {
    const k = r.sensor === "contacts" ? "contacts" : r.sensor === "photos" ? "media" : r.sensor === "calls" ? "call_log" : r.sensor === "location" && /background|all the time|always/i.test(r.evidence || "") ? "location_always" : null;
    if (k) { auto[k] = true; from.push({ row: r, key: k }); }
  }
  return { auto, from };
}
function loanEval() {
  const L = state.loan, { auto } = loanAuto(L.app), asked = {};
  for (const [k] of LOAN_PERMS) { const on = L.asked[k] !== undefined ? L.asked[k] : !!auto[k]; asked[k] = on ? true : L.confirmedList ? false : undefined; }
  return evaluate({ ...L, asked });
}
// The data-protection law sections that go with each thing the app was found to read.
function loanLaws() {
  const law = state.law || "dpdp", out = [], { auto } = loanAuto(state.loan.app);
  const on = (k) => state.loan.asked[k] !== undefined ? state.loan.asked[k] : !!auto[k];
  for (const [k, lab] of LOAN_PERMS) if (on(k)) for (const p of lawFor("access", lab.replace(/^My /, "your "), law).provisions.slice(0, 3)) out.push(`${LAW_NAMES[law] || law}, ${p.ref}: ${p.says} (for: ${lab.replace(/^My /, "your ")})`);
  return [...new Set(out)];
}
function renderLoan() {
  const v = $("v-loan"); v.replaceChildren();
  const L = state.loan, { from } = loanAuto(L.app), D = state.data;
  if (!L.asked) L.asked = {};
  put(v, h("div", { class: "livebar", id: "loanbar", "aria-live": "polite" }));
  const radio = (name, opts, key = name) => h("div", { class: "opts", role: "radiogroup" }, opts.map(([val, lab]) => h("label", {}, h("input", { type: "radio", name: "loan-" + name, value: val, checked: L[key] === val, on: { change: () => { L[key] = val; renderLoanResults(); } } }), lab)));
  const { auto } = loanAuto(L.app), eff = (k) => (L.asked[k] !== undefined ? L.asked[k] : !!auto[k]);
  const known = [...new Set([...D.apps.filter((a) => categoryOf(a) && categoryOf(a).id === "lending"), ...D.apps.filter((a) => LOANISH.test(a))])];
  const appIn = h("input", { type: "text", id: "loanapp", value: L.app || "", placeholder: "App name, for example KreditBee", "aria-label": "Lending app name", on: { change: (e) => { L.app = e.target.value.trim(); renderLoan(); } } });
  put(v, h("div", { class: "card" }, h("h2", {}, "Check an instant-loan app (India)"), h("p", {}, "Which app? Haq checks the RBI list (you confirm it), maps what the app read from the same data you gave in the full check, compares it with the published rules, then lists the laws that apply. It cannot tell you an app is safe."),
    h("div", { class: "field" }, h("label", { for: "loanapp" }, "App name"), appIn, known.length ? h("div", { class: "chips" }, known.map((a) => h("button", { type: "button", on: { click: () => { L.app = a; renderLoan(); } } }, a))) : null),
    from.length ? h("div", { class: "note", id: "loanfrom" }, h("strong", {}, "From the data you gave: "), h("ul", {}, from.map((f) => h("li", {}, `${f.row.app} and ${f.row.what}: ${f.row.evidence}`))), h("p", { class: "small" }, "Ticked for you below. Change them if Haq got it wrong.")) : h("p", { class: "small", id: "loanfrom" }, "Add the app and what your device shows in the full check, and the matching sensors are ticked here for you."),
    h("fieldset", {}, h("legend", {}, "Where did you get the app?"), radio("source", [["store", "A store (Play or App Store)"], ["link", "A link, message, ad or website"], ["unsure", "Not sure"]])),
    h("fieldset", {}, h("legend", {}, "Does it name a lender (a bank or NBFC)?"), radio("lender", [["yes", "Yes"], ["no", "No"], ["unsure", "Not sure"]])),
    h("fieldset", {}, h("legend", {}, "Is the exact app name in RBI's list of digital lending apps?"), h("p", { class: "small" }, "Haq never opens other sites for you. Open the RBI website (Citizen's Corner > digital lending apps), search the lender, and look for the exact app name. RBI says it does not verify the list."),
      h("a", { href: "https://www.rbi.org.in/", target: "_blank", rel: "noopener noreferrer" }, "Open the RBI website"), radio("directory", [["listed", "Listed under the lender"], ["notfound", "Not found"], ["notchecked", "I haven't checked"]])),
    h("fieldset", {}, h("legend", {}, "What did the app read or ask for?"), LOAN_PERMS.map(([k, lab]) => h("label", { class: "sw" }, h("input", { type: "checkbox", checked: eff(k), on: { change: (e) => { L.asked[k] = e.target.checked; renderLoanResults(); } } }), lab, auto[k] ? h("span", { class: "pill" }, "from your data") : null)),
      h("label", { class: "sw" }, h("input", { type: "checkbox", checked: !!L.confirmedList, on: { change: (e) => { L.confirmedList = e.target.checked; renderLoanResults(); } } }), "I looked at the full list, so anything unticked was not asked for")),
    h("fieldset", {}, h("legend", {}, "Were you shown a Key Fact Statement (the full cost) before accepting?"), radio("kfs", [["yes", "Yes"], ["no", "No"], ["unsure", "Not sure"]])),
    h("fieldset", {}, h("legend", {}, "Can you find the grievance officer's details in the app or on the lender's website?"), radio("grievance", [["yes", "Yes"], ["no", "No"], ["unsure", "Not sure"]])),
    h("label", { class: "sw" }, h("input", { type: "checkbox", checked: !!L.pressure, on: { change: (e) => { L.pressure = e.target.checked; renderLoanResults(); } } }), "Someone is pressuring or threatening me about this loan")),
    h("div", { id: "loanres" }), h("div", { class: "card", id: "loanbundle" }, h("h2", {}, ico("file"), "Proof bundle"), h("p", {}, "The same bundle as on the full check, with this lending check inside it."), h("div", { id: "loanhold" }, bundleButtons("l"))));
  renderLoanResults();
}
function renderLoanResults() {
  const box = $("loanres"); if (!box) return; box.replaceChildren(); fill($("loanhold"), bundleButtons("l"));
  const L = state.loan, r = loanEval();
  const nAns = ["source", "lender", "directory", "kfs", "grievance"].filter((k) => L[k]).length, nRed = r.cards.filter((c) => c.status === "differs").length;
  const bar = $("loanbar");
  if (bar) { bar.className = "livebar pop " + (!nAns ? "" : r.urgent || nRed ? "bad" : r.flags.length ? "warn" : nAns >= 4 ? "ok" : "");
    fill(bar, h("span", { class: "dot" }), h("div", { class: "grow" }, h("b", {}, nAns ? `${nRed} red flag${nRed === 1 ? "" : "s"} so far` : "Tap an answer. The result updates as you go."), nAns ? h("div", { class: "small" }, r.verdict) : null, h("div", { class: "progress" }, bw(nAns * 20))),
      h("span", { class: "small" }, `${nAns} of 5 answered`), nAns ? h("button", { class: "btn alt", type: "button", on: { click: () => box.scrollIntoView({ behavior: "smooth", block: "start" }) } }, "Details") : null); }
  if (r.urgent) put(box, h("div", { class: "card note urgent" }, h("h2", {}, "If this is happening now"), h("ul", {}, URGENT.map((t) => h("li", {}, t)))));
  put(box, h("div", { class: "card" }, h("h2", {}, r.verdict), r.flags.length ? h("ul", {}, r.flags.map((f) => h("li", {}, f))) : null,
    r.cards.map((c) => h("details", {}, h("summary", {}, h("span", { class: "chip " + (c.status === "matches" ? "matches" : c.status === "differs" ? "differs" : "cannot") }, c.status === "differs" ? "differs from this published rule" : c.status === "matches" ? "matches" : "cannot tell"), " ", c.rule),
      h("p", {}, c.observed), h("p", { class: "small" }, "You may: " + c.you_may), h("p", { class: "small" }, `Rule as of ${c.asOf}. `, h("a", { href: c.source, target: "_blank", rel: "noopener noreferrer" }, "Source")))),
    h("div", { class: "card", id: "loanlaws" }, h("h3", {}, "Laws and rules that apply"), r.cards.filter((c) => c.status !== "cannot").length || loanLaws().length ? h("ul", {}, ...r.cards.filter((c) => c.status !== "cannot").map((c) => h("li", {}, h("strong", {}, c.rule), ` (${c.status === "differs" ? "differs from this published rule" : "matches"}) `, h("a", { href: c.source, target: "_blank", rel: "noopener noreferrer" }, "Source"))), ...loanLaws().map((t) => h("li", {}, t))) : h("p", {}, "Answer the questions above and the laws that apply are listed here.")),
    h("h3", {}, "Where to take it"), h("ul", {}, r.routes.map((x) => h("li", {}, h("strong", {}, x.name), ": ", x.note))),
    h("button", { class: "btn alt", type: "button", on: { click: () => { state.proof.company = "other"; state.proof.touched = true; setTab("proof"); } } }, "Write to the lender or app maker"),
    h("p", { class: "small" }, "Automated observation from what you told Haq, not a legal opinion. Legal questions are for a court or regulator.")));
}

// ---------- proof pack ----------
function currentLetter() {
  const p = state.proof; const co = COMPANIES.find((c) => c.id === p.company);
  const contact = co ? co.contact : p.contact;
  const obs = p.withPhone && state.report ? [...observedLines(state.report, { includeApps: p.withApps }), ...(p.appId ? observedLines(state.report, { appId: p.appId }) : [])] : null;
  // The law is cited for what matched about this company's app, and for the basic request. Findings about other apps are not put in this letter.
  const nm = (co ? co.name : p.companyName || "").toLowerCase(), mine = (state.data.result ? state.data.result.rows : []).filter((r) => r.app && nm && (nm.includes(r.app.toLowerCase()) || (co && co.id === r.app.toLowerCase())));
  return { co, contact, text: buildLetter({ company: co ? co.name : (p.companyName || "the company"), contact, lawId: p.law, name: p.name, account: p.account, observed: obs, base: baseCites(p.law || "dpdp"), cites: citesFor(mine.map((r) => ({ kind: r.kind, what: r.what })), p.law || "dpdp") }) };
}
function renderProof() {
  const v = $("v-proof"); v.replaceChildren(); const p = state.proof; const redo = () => renderProofOut();
  const field = (label, key, ph = "") => h("div", { class: "field" }, h("label", {}, label), h("input", { type: "text", value: p[key] || "", placeholder: ph, autocomplete: "off", on: { input: (e) => { p[key] = e.target.value; redo(); } } }));
  // Only what applies where you live: that country's law, and the companies Haq has a checked contact for there.
  const lawIds = LAW_FOR_COUNTRY[state.country] ? [LAW_FOR_COUNTRY[state.country]] : Object.keys(LAWS); if (!lawIds.includes(p.law)) p.law = lawIds[0];
  // Companies for this country, with the apps the person picked first.
  const mine = [...state.data.apps, ...state.habits.apps.map((a) => a.name)].map((n) => n.toLowerCase()), uses = (c) => mine.some((n) => n.replace(/\s+/g, "") === c.id || c.name.toLowerCase().includes(n));
  const cos = COMPANIES.filter((c) => !c.country || !LAW_FOR_COUNTRY[state.country] || c.country === state.country).sort((a, b) => uses(b) - uses(a));
  const picked = [...new Set([...state.data.apps, ...state.habits.apps.map((a) => a.name)])], known = (n) => cos.find((c) => n.toLowerCase().replace(/\s+/g, "") === c.id || c.name.toLowerCase().includes(n.toLowerCase()));
  const writeTo = (n) => { const c = known(n); p.touched = true; p.company = c ? c.id : "other"; if (!c) { p.companyName = n; p.contact = ""; } renderProof(); };
  if (!p.touched) { const c = cos.find(uses); p.company = c ? c.id : picked.length ? "other" : (cos[0] || { id: "other" }).id; if (!c && picked.length) p.companyName = picked[0]; }
  if (p.company !== "other" && !cos.some((c) => c.id === p.company)) p.company = "other";
  const co = COMPANIES.find((c) => c.id === p.company);
  put(v, h("div", { class: "card" }, h("h2", {}, ico("mail"), "A polite request to a company"), h("p", {}, "The letter asks what data a company holds and why. It does not accuse anyone. Check every line before you send it."),
    picked.length ? h("div", { class: "field" }, h("label", {}, "Which of your apps is this letter for?"), h("div", { class: "chips", id: "writeto", role: "group", "aria-label": "Your apps" }, picked.map((n) => { const c = known(n), on = c ? p.company === c.id : p.company === "other" && p.companyName === n; return h("button", { type: "button", "aria-pressed": on, on: { click: () => writeTo(n) } }, n); }))) : null,
    h("div", { class: "field" }, h("label", {}, "Company"), h("select", { id: "companysel", on: { change: (e) => { p.company = e.target.value; p.touched = true; renderProof(); } } }, [...cos.map((c) => h("option", { value: c.id, selected: p.company === c.id }, c.name)), h("option", { value: "other", selected: p.company === "other" }, "Another company")])),
    co ? h("p", { class: "small" }, co.contact ? `Contact from its own page: ${co.role}, ${co.contact}. Last checked ${co.checked}. ${co.note} ` : `${co.role}: no e-mail address on its own page. Last checked ${co.checked}. ${co.note} `, h("a", { href: co.source, target: "_blank", rel: "noopener noreferrer" }, "Open the page")) : [field("Company name", "companyName"), field("Its privacy or data protection contact (from its own website)", "contact", "privacy@…"), h("p", { class: "note", id: "nocontact" }, `Haq has no checked contact for ${p.companyName || "this company"} yet, and it will not guess one. Look in the app under Settings, then Privacy policy or Help, for a "privacy", "grievance officer" or "data protection" address, and type it above.`)],
    h("div", { class: "field" }, h("label", {}, "Which law?"), lawIds.length === 1 ? h("p", {}, h("strong", {}, LAWS[lawIds[0]].label), h("br", {}), h("span", { class: "small" }, "This is the law for " + (COUNTRIES[state.country] || "your country") + ". Haq adds another law only after reading its official text.")) : h("select", { on: { change: (e) => { p.law = e.target.value; renderProof(); } } }, lawIds.map((id) => h("option", { value: id, selected: p.law === id }, LAWS[id].label)))),
    field("Your name", "name"), field("Your account email or phone (as the company knows it)", "account"),
    state.report ? h("div", {}, h("label", { class: "sw" }, h("input", { type: "checkbox", checked: p.withPhone, on: { change: (e) => { p.withPhone = e.target.checked; renderProof(); } } }), "Include what my device showed (counts only)"),
      p.withPhone ? h("div", { class: "field" }, h("label", {}, "Is the letter about one app? Add what the report showed for it"), h("select", { on: { change: (e) => { p.appId = e.target.value; renderProofOut(); } } }, [h("option", { value: "" }, "No, general only"), ...state.report.apps.map((a) => h("option", { value: a.id, selected: p.appId === a.id }, a.name))])) : null,
      p.withPhone ? h("label", { class: "sw" }, h("input", { type: "checkbox", checked: p.withApps, on: { change: (e) => { p.withApps = e.target.checked; renderProofOut(); } } }), "Also name my apps (off by default)") : null) : h("p", { class: "small" }, "Add an iPhone report in the evidence step if you want to include what your device showed."),
    h("p", { class: "small" }, "Not included, ever: passwords, one-time codes, ID numbers, your full app list or your location.")), h("div", { id: "proofout" }));
  renderProofOut();
  put(v, whereCard(), replyCard(), h("div", { class: "navrow" }, h("button", { class: "btn alt", type: "button", on: { click: () => setTab("report") } }, "Back to the match and score"), h("button", { class: "btn", type: "button", id: "toclear", on: { click: () => setTab("clean") } }, "Next: all clear")));
}
// The proof bundle: what this browser showed, the match and score, the letter, and the law with where to complain, in one file.
// Where to send the letter and where to complain. Links open only if tapped; nothing is fetched.
function whereCard() {
  const p = state.proof, co = COMPANIES.find((c) => c.id === p.company), name = co ? co.name : (state.data.apps[0] || ""), pg = pageFor(name) || (co ? pageFor(co.id) : null), au = authorityFor(p.law || "dpdp");
  const link = (t, u) => u ? h("a", { href: u, target: "_blank", rel: "noopener noreferrer" }, t) : null;
  return h("div", { class: "card", id: "wherecard" }, h("h2", {}, "Where to send it, and where to complain"),
    pg ? h("p", {}, "The company's own page: ", link(pg.label, pg.url), ". The contact is inside its policy text; Haq does not guess an address.") : h("div", {}, h("p", {}, "Haq has no verified page for this app. To find its contact:"), h("ol", { class: "steps" }, FIND_CONTACT.map((t) => h("li", {}, t)))),
    h("p", {}, h("strong", {}, "If the company does not help: "), au.name, ". ", au.note, " ", link("Open its page", au.url)),
    h("div", { class: "field" }, h("label", { for: "checkedurl" }, "A page you checked yourself (optional)"), h("input", { type: "url", id: "checkedurl", inputmode: "url", autocomplete: "off", placeholder: "https://…", on: { input: (e) => { const u = safeLink(e.target.value), box = $("checkedout"); box.replaceChildren(); if (u) put(box, link("Open the page you entered", u), h("p", { class: "small" }, "Haq does not open it. To read it with Haq, paste its text into Plain words near the bottom of the page.")); else if (e.target.value.trim()) put(box, h("p", { class: "small" }, "Only a plain https address works here.")); } } }), h("div", { id: "checkedout" })),
    h("p", { class: "small" }, "Links open only if you tap them. Haq does not open any website for you."));
}
// Read a company's reply: which of your questions it mentions, and what to ask next.
function replyCard() {
  const p = state.proof, out = h("div", { id: "replyout" });
  const ta = h("textarea", { id: "replybox", "aria-label": "The company's reply", spellcheck: "false", placeholder: "Paste the company's reply here, or add its file…" });
  const sent = datePick("senton", "Date you sent the letter", () => run());
  const file = h("input", { type: "file", id: "replyfile", class: "visually", on: { change: async (e) => { const f = e.target.files[0]; if (!f) return; try { if (/^image\//.test(f.type)) { const r = await readPicture(f); ta.value = r.text; toast(r.note); } else ta.value = /\.pdf$/i.test(f.name) ? await pdfText(await f.arrayBuffer()) : await f.text(); } catch { toast("Could not read that file."); } e.target.value = ""; run(); } } });
  const run = () => {
    const r = readReply(ta.value, { sentOn: sent.value, lawId: p.law || "dpdp" }); out.replaceChildren(); if (r.empty) return;
    const co = (COMPANIES.find((c) => c.id === p.company) || {}).name || "";
    put(out, h("p", {}, h("strong", {}, `${r.mentioned} of ${r.items.length} questions are mentioned.`)),
      h("ul", {}, r.items.map((i) => h("li", {}, h("strong", {}, i.label + ": "), i.found ? `mentioned ("${i.term}", ${i.method})` : "not mentioned"))),
      r.flags.length ? h("div", { class: "note" }, h("p", {}, h("strong", {}, "Worth a second look:")), h("ul", {}, r.flags.map((f) => h("li", {}, f.plain)))) : null,
      r.timing ? h("p", {}, r.timing.plain) : null, h("p", { class: "small" }, r.note),
      h("div", { class: "row" }, h("button", { class: "btn", type: "button", id: "followbtn", on: { click: () => { const t = followUp({ company: co, missing: r.missing, flags: r.flags, lawLabel: LAWS[p.law || "dpdp"].label, name: p.name }); $("followout").value = t; $("followout").hidden = false; } } }, "Write a follow-up letter")),
      h("textarea", { id: "followout", hidden: true, "aria-label": "Follow-up letter", spellcheck: "false" }));
  };
  ta.addEventListener("input", run);
  return h("div", { class: "card", id: "replycard" }, h("h2", {}, "Read their reply"), h("p", {}, "Paste the reply (or add a .txt or PDF). Haq checks which of your questions it mentions and what to ask next. It reads on this device only."),
    ta, h("div", { class: "row" }, h("label", { class: "btn alt", for: "replyfile" }, "Add a file or a picture"), file), ocrSwitch(), h("div", { class: "field" }, h("label", { for: "senton" }, "Date you sent the letter (optional)"), sent.el), out);
}
function download(name, data, type) { const b = new Blob([data], { type }); const u = URL.createObjectURL(b); const a = h("a", { href: u, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); }
function renderProofOut() {
  const box = $("proofout"); if (!box) return; box.replaceChildren(); const { contact, text } = currentLetter();
  const ta = h("textarea", { "aria-label": "Letter text", spellcheck: "false" }); ta.value = text; ta.addEventListener("input", () => { $("printable").textContent = ta.value; });
  const cur = () => ta.value;
  const pdfFile = () => { const s = makePdf(cur(), { title: "Request for information" }); return new File([Uint8Array.from(s, (c) => c.charCodeAt(0))], "request-letter.pdf", { type: "application/pdf" }); };
  const mail = mailtoUrl(contact, "Request for information about my personal data", cur());
  put(box, h("div", { class: "card" }, h("h2", {}, "Your letter (you can edit it)"), ta,
    h("div", { class: "row" },
      h("button", { class: "btn", type: "button", on: { click: async () => { try { await navigator.clipboard.writeText(cur()); toast("Copied."); } catch { ta.select(); document.execCommand?.("copy"); toast("Copied (or select and copy it yourself)."); } } } }, "Copy text"),
      h("button", { class: "btn alt", type: "button", on: { click: () => { $("printable").textContent = cur(); document.body.classList.add("print-letter"); window.print(); } } }, "Print or save as PDF"),
      h("button", { class: "btn alt", type: "button", on: { click: () => { const f = pdfFile(); download(f.name, f, f.type); } } }, "Download simple PDF"),
      navigator.canShare ? h("button", { class: "btn alt", type: "button", on: { click: async () => { const f = pdfFile(); if (navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: "Request letter" }); } catch {} } else toast("Sharing a file is not supported here. Use Download."); } } }, "Share the PDF") : null,
      h("a", { class: "btn alt", href: mail.url }, "Open in my email app")),
    mail.truncated ? h("p", { class: "note" }, "The letter is long for an email link, so it will be cut short. Use Copy text and paste it instead.") : null,
    h("p", { class: "small" }, "The simple PDF handles Latin letters only; other letters show as ?. For other languages use Print or save as PDF."),
    h("p", { class: "small" }, "Sending leaves your device through your own email or share app. Haq does not send anything. Haq is not a law firm and this is not legal advice; check the company's current contact page.")));
  $("printable").textContent = text;
}
addEventListener("afterprint", () => document.body.classList.remove("print-letter"));

// ---------- one tap: check everything, then the report ----------
const clearCheck = () => {
  ocrClose();
  state.habits = { apps: [], events: [], answers: { off: {}, adId: "unsure" } }; state.log = []; state.lists = null; state.listsAsk = false; state.listsMsg = ""; state.rep = null; state.report = null; state.answers = {}; state.q3 = ""; state.trackerOpen = false; state.prev = null; state.fromTerm = new Set(); state.flow = { step: 1, device: "", ver: "", suggested: false }; state.data = { country: "", apps: [], files: [], pasted: "", result: null };
  for (const k of ["haq-phone-last", "haq-phone-law", "haq-phone-os", "haq-phone-country"]) store.del(k);
  try { sessionStorage.clear(); } catch {}
  toast("Cleared: the report, the log and your answers. Nothing was kept.");
};
const WHAT = { loc_always: "location", accessibility: "screen control", overlay: "drawing over other apps", device_admin: "device admin rights", all_files: "all your files", notif_access: "your notifications", install_unknown: "installing apps", screen_rec: "your screen", contacts: "contacts", photos_full: "photos", sms: "text messages" };
// The quick check asks one question at a time, then shows one result screen. at = the question on screen; past the last one is the result.
function appsCard(onResult = () => {}) {
  const os = guessOs(), list = quickList(), box = h("div", { class: "card quick", id: "appscheck" }), res = h("div", { id: "quickres" }), prog = h("div", { class: "progress" }, bw(0)), cnt = h("p", { class: "small", id: "quickcount" });
  const past = os === "ios" ? ["Settings, Privacy & Security, App Privacy Report: switch it on, wait a few days, then add it in the full check. It lists every app that used camera, microphone, location, photos or contacts, and when."]
    : os === "android" ? ["Settings, Privacy, Privacy dashboard: shows which app used camera, microphone and location in the last 24 hours or 7 days. Tap a sensor, then an app, to see each time.", "Settings, Apps, pick an app, Permissions: shows what that one app may use. On Samsung, look under Settings, Security and privacy."]
    : os === "mac" ? ["System Settings, Privacy & Security: open Location Services, Camera, Microphone, Photos and Contacts. Each list shows which apps may use it now.", "For what an app did in the past, use the deeper check in the full check, or ask the company for your data with the letter."]
    : ["Settings, Privacy & security: open each permission page (Location, Camera, Microphone). Each lists the apps that may use it, and some pages show when an app last used it.", "For what an app did in the past, use the deeper check in the full check, or ask the company for your data with the letter."];
  let at = list.findIndex((c) => !state.answers[c.id]); if (at < 0) at = list.length;
  const go = (n) => { at = Math.max(0, Math.min(list.length, n)); draw(); };
  const sets = list.map((c, i) => { const tip = unsureTip(c, os, state.answers[c.id] === "unsure"), next = h("button", { class: "btn", type: "button", hidden: !state.answers[c.id], on: { click: () => go(i + 1) } }, i + 1 < list.length ? "Next question" : "See my result");
    return h("fieldset", {}, h("legend", {}, questionFor(c, os)), h("p", { class: "small" }, c.why), h("div", { class: "opts", role: "radiogroup" }, [["none", "None"], ["one", "One"], ["many", "Two or more"], ["unsure", "Not sure"]].map(([val, lab]) => h("label", {}, h("input", { type: "radio", name: "ap-" + c.id, value: val, checked: state.answers[c.id] === val, on: { click: () => { if (state.answers[c.id] === val && val !== "unsure") go(i + 1); }, change: () => { state.answers[c.id] = val; tip.hidden = val !== "unsure"; next.hidden = false; logIt(`Answer: ${WHAT[c.id] || c.id} = ${lab}`); if (val === "unsure") draw(); else go(i + 1); } } }), lab))), tip,
      h("div", { class: "navrow" }, i ? h("button", { class: "btn alt", type: "button", on: { click: () => go(i - 1) } }, "Back") : h("span", {}), next)); });
  const draw = () => {
    const s = score({ os, mode: "quick", answers: state.answers, report: state.report }), done = quickDone().length, unsure = list.filter((c) => state.answers[c.id] === "unsure").length, end = at >= list.length, hits = s.fixes.slice(0, 4);
    sets.forEach((f, i) => { f.hidden = i !== at; });
    prog.firstChild.style.setProperty("--w", Math.round((Math.min(at, list.length) / list.length) * 100) + "%"); cnt.textContent = end ? `${done} of ${list.length} answered` + (unsure ? `, ${unsure} not sure` : "") : `Question ${at + 1} of ${list.length}`;
    fill(res, !end ? null : h("div", { class: "pop" }, ...(done ? [
      h("p", { class: "eyebrow" }, "Your result"), h("p", { class: "scoreline" }, h("b", {}, rangeText(s)), " out of 100"), h("p", { class: "small" }, "A privacy score from your own answers. Higher is better. It is an estimate, not a security scan." + (unsure ? ` The ${unsure} you were not sure about ${unsure === 1 ? "is" : "are"} left out, so the true number could be lower.` : "")),
      s.combos.length ? h("div", { class: "card rule l2" }, h("p", {}, h("strong", {}, "Risky combination")), ...s.combos.map((c) => h("p", {}, c.text))) : null,
      hits.length ? h("h3", {}, "Fix these first") : h("p", { class: "note" }, "Nothing risky in what you answered. Well done."),
      ...hits.map((f) => h("div", { class: "card rule l2" }, h("p", {}, h("strong", {}, `Take ${WHAT[f.id] || "this"} away from the apps that do not need it`)), h("p", { class: "small" }, f.why), h("ol", { class: "steps" }, f.steps.map((t) => h("li", {}, t))), lawBlock(f.id === "loc_always" ? "background" : "access", WHAT[f.id] || "data", null))),
    ] : [h("p", { class: "eyebrow" }, "No result yet"), h("p", { class: "big" }, "You were not sure about all of them, and that is fine."), h("p", {}, "Haq cannot score a guess, so there is no score and no proof bundle. Here is where to look. It takes a minute each, then answer again."),
      h("ol", { class: "steps" }, list.map((c) => h("li", {}, h("strong", {}, questionFor(c, os) + " "), fixFor(c, os)[0] || "Open your device's Settings, then Privacy.")))]),
      h("div", { class: "row" }, h("button", { class: "btn alt", type: "button", id: "quickagain", on: { click: () => go(0) } }, done ? "Change my answers" : "Answer again"))));
    onResult(s, done, end);
  };
  put(box, h("p", { class: "eyebrow" }, "Quick check"), h("h2", {}, "How private is your device? Find out in 2 minutes"), h("p", {}, `${list.length} question${list.length === 1 ? "" : "s"} about your device's own Settings. No files, nothing to install. You get a score, what to fix first and the law that backs you.`),
    h("p", { class: "facts" }, h("span", {}, "2 minutes"), h("span", {}, `${list.length} question${list.length === 1 ? "" : "s"}`), h("span", {}, "Nothing leaves this page")), prog, cnt, ...sets, res);
  draw();
  return { box, past };
}

// ---------- the guided flow: device, version, one-tap checks, then the reports ----------



// ---------- steps 4 to 6: add what you have, match it, see the result ----------
const TEXTY = /\.(txt|json|ndjson|csv|log|tsv|md)$/i;
async function readFiles(fileList, onChange = () => {}) {
  const D = state.data;
  for (const f of fileList) {
    // The file shows in the list at once, so a slow read never looks like nothing happened.
    const row = { name: f.name, kind: "wait", text: "", note: "Reading on this device…" }; D.files.push(row); onChange();
    const set = (o) => { Object.assign(row, o); onChange(); };
    try {
      if (/\.pdf$/i.test(f.name) || f.type === "application/pdf") { const t = await pdfText(await f.arrayBuffer()); set({ kind: "pdf", text: t, done: true, note: t ? `${t.split("\n").length} lines read` : "Haq could not read the text in this PDF. Many PDFs keep their words in a form Haq cannot open yet. Add a screenshot of it, or paste the text." }); }
      else if (/^image\//.test(f.type)) { set({ kind: "image", note: "Reading the picture on this device. The first time loads about 7 MB and can take up to a minute and a half." }); const url = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); }); set({ img: url }); const r = await readPicture(f, { keep: true }); set({ text: r.text, ocr: !!r.ocr, apps: r.apps || [], note: r.note, done: true }); }
      else if (TEXTY.test(f.name) || /^text\//.test(f.type) || f.type === "application/json") { const t = await f.text(); set({ kind: "text", text: t, note: `${t.split("\n").length} lines read` }); }
      else set({ kind: "skip", note: "Not a type Haq reads. Use .txt, .json, .ndjson, .csv, a PDF or a screenshot." });
    } catch (e) { set({ kind: "skip", note: "Could not read this file." }); }
  }
  await ocrClose(); // the picture reader stays loaded for the whole batch, so the second picture reads as fast as the first
}
function runMatch(opts = {}) {
  const D = state.data, apps = [...new Set([...D.apps, ...D.files.flatMap((f) => f.apps || [])])];
  const extra = state.lists ? state.lists.trackers : [], joined = (list) => list.map((f) => f.text).filter(Boolean).join("\n");
  const knownApps = D.country ? appsFor(D.country) : [];
  const a = analyse(joined(D.files.filter((f) => !f.ocr)), { apps, knownApps, fuzzy: false, extraTrackers: extra }), b = analyse(D.pasted, { apps, knownApps, fuzzy: true, extraTrackers: extra }), c = analyse(joined(D.files.filter((f) => f.ocr)), { apps, knownApps, fuzzy: true, ocr: true, extraTrackers: extra });
  const by = new Map(); for (const r of [...a.rows, ...b.rows, ...c.rows]) { const o = by.get(r.id); if (o) { o.count += r.count; o.times = (o.times || 0) + (r.times || 0); o.level = Math.max(o.level, r.level); } else by.set(r.id, { ...r }); }
  // How usual is each finding for that kind of app? Haq's own guess. Something unusual raises the finding's level.
  for (const r of by.values()) { const t = r.app && r.sensor ? typicalFor(r.app, r.sensor, { background: /background|all the time|always/i.test(r.evidence || "") }) : null; if (t) { r.typical = t; if (t.verdict === "unusual" || t.verdict === "background") r.level = Math.max(r.level, 2); } }
  const rows = [...by.values()].sort((x, y) => y.level - x.level || (y.times || 0) - (x.times || 0)), rules = state.rep ? state.rep.rules : [];
  state.stages = { exact: a.rows.length, fuzzy: b.rows.length + c.rows.length, final: rows.length };
  D.result = { rows, lines: a.lines + b.lines + c.lines, sc: finalScore(rows, rules), tips: tipsFor(rows), apps: [...new Set([...a.apps, ...b.apps, ...c.apps])], when: new Date() };
  if (!opts.quiet) logIt(`Matched ${D.result.lines} lines (${rows.length} guesses)`);
  if (opts.quiet) refreshShield(); else renderReport();
}
// Matching runs again by itself a moment after anything changes, so the score and tips follow what the person adds.
let matchT = null;
const liveMatch = () => { clearTimeout(matchT); matchT = setTimeout(() => { try { runMatch({ quiet: true }); } catch {} }, 250); };
// How to take screenshots of the device's own privacy screens. The person takes them, adds them, and Haq shows the words it read in a box to fix.
function shotHow() {
  const H = SHOT_HOW[state.os] || SHOT_HOW.android;
  return h("details", { class: "note", id: "shothow" }, h("summary", {}, "How to take the screenshots, and which screens"),
    h("p", {}, h("strong", {}, "In general, for any app: ")), h("ol", { class: "small" }, h("li", {}, "Open the screen that lists what the app can use (the path is below once you pick the app)."), h("li", {}, "Make sure the app's name and each item (Location, Camera, Contacts) with its state are visible. Scroll and take another one if the list is long."), h("li", {}, "Take the screenshot. " + H.take), h("li", {}, "Add it below. Haq reads it on this device, nothing is sent.")),
    h("div", { id: "shotapps" }),
    h("p", {}, h("strong", {}, "Or the whole device at once: "), H.look),
    h("p", { class: "small" }, "Haq puts the words it read in a box under each screenshot. Fix any word it got wrong; matching follows what is in the box."));
}
function dataCard() {
  const D = state.data, box = h("div", { class: "card", id: "datacard" });
  const chosen = h("div", { class: "chips" }), pool = h("div", { class: "chips pool", id: "apppool" }), fl = h("div", {});
  const allApps = h("button", { class: "link", type: "button", id: "allapps", "aria-expanded": "false", on: { click: () => { const on = pool.classList.toggle("all"); allApps.setAttribute("aria-expanded", String(on)); allApps.textContent = on ? "Show fewer apps" : "Show all apps"; } } }, "Show all apps");
  const paths = h("div", { id: "apppaths" });
  const drawPaths = () => {
    const one = (a) => `${a}: ${appPath(state.os, a)}`, all = () => D.apps.map(one).join("\n");
    fill(paths, ...(D.apps.length ? [h("h3", {}, `Where to see each app's settings (${D.apps.length})`), h("p", { class: "small" }, "You do not need Copy for one app: just open the path shown. Copy only if you are exploring several apps: paste the paths in a note so you do not forget where to look. Menu names can differ a little by phone maker and version."),
      h("div", { class: "row" }, h("button", { class: "btn alt", type: "button", id: "copyallpaths", on: { click: async () => { try { await navigator.clipboard.writeText(all()); toast("All paths copied."); } catch { toast("Could not copy."); } } } }, "Copy all"))] : []),
      ...D.apps.map((a) => { const c = categoryOf(a); return h("div", { class: "apppath" }, h("p", {}, h("strong", {}, a), c ? h("span", { class: "pill" }, c.label) : null), h("p", { class: "small" }, appPath(state.os, a)),
        h("button", { class: "btn alt", type: "button", on: { click: async () => { try { await navigator.clipboard.writeText(one(a)); toast("Copied."); } catch { toast("Could not copy."); } } } }, "Copy")); }));
  };
  const drawShotApps = () => { const el = box.querySelector("#shotapps"); if (!el) return; fill(el, ...(D.apps.length ? [h("p", {}, h("strong", {}, "Screens to screenshot for your apps:"))] : [h("p", { class: "small" }, "Pick your apps below and the exact screen to screenshot for each one shows here.")]), ...D.apps.map((a) => h("p", { class: "small" }, h("strong", {}, a + ": "), appPath(state.os, a), " ", h("em", {}, "(screenshot this screen)")))); };
  const drawChosen = () => { fill(chosen, ...D.apps.map((a) => h("button", { type: "button", "aria-pressed": true, on: { click: () => { D.apps = D.apps.filter((x) => x !== a); drawChosen(); drawPool(); } } }, a + "  ×"))); drawPaths(); drawShotApps(); liveMatch(); };
  const drawPool = () => fill(pool, ...(D.country ? [...new Set([...appsFor(D.country), ...((state.lists && state.lists.apps[D.country]) || [])])].sort((a, b) => a.localeCompare(b)) : []).filter((a) => !D.apps.includes(a)).map((a) => h("button", { type: "button", on: { click: () => { D.apps.push(a); drawChosen(); drawPool(); } } }, a)));
  const needProper = (f) => { if ((f.kind !== "image" && f.kind !== "pdf") || !f.done) return null; if (!(f.text || "").trim()) return "Haq could not read any words in this one."; const r = analyse(f.text, { apps: D.apps, knownApps: D.country ? appsFor(D.country) : [], fuzzy: !!f.ocr, ocr: !!f.ocr }); return r.rows.length || r.sensors.length || (r.normal && r.normal.length) ? null : (r.notDevice ? "This looks like an ordinary document, not a device report, so Haq flagged nothing from it. A report shows an app name next to a permission such as camera, location or contacts." : "This one does not show which app can use what (an app name next to a permission such as camera, location or contacts)."); };
  const drawFiles = () => { liveMatch(); fill(fl, ...D.files.map((f, n) => h("div", { class: "filebox" }, h("div", { class: "row" }, f.img ? h("img", { src: f.img, alt: "", width: 56, height: 56, class: "thumb" }) : null, h("span", {}, h("strong", {}, f.name), h("br", {}), h("span", { class: "small" }, f.note))),
    needProper(f) ? h("div", { class: "note needproper" }, h("p", {}, h("strong", {}, "Please add a proper screenshot. "), needProper(f)), h("p", { class: "small" }, "Open " + (SHOT_HOW[state.os] || SHOT_HOW.android).look), h("p", { class: "small" }, (SHOT_HOW[state.os] || SHOT_HOW.android).take)) : null,
    f.kind !== "wait" && f.kind !== "skip" ? h("div", { class: "field" }, h("label", { for: "filetext" + n }, `What Haq read from ${f.name}. Fix anything it got wrong; matching follows what is here.`), h("textarea", { id: "filetext" + n, class: "readtext", rows: 5, on: { input: (e) => { f.text = e.target.value; liveMatch(); } } }, f.text || "")) : null))); };
  const HEAD = "Sample, made-up data, not from your device\n";
  const CASES = [
    ["food", "Food and grocery delivery", ["Blinkit", "Zomato", "Swiggy"], "Blinkit location 34 times\nBlinkit contacts 6 times\nBlinkit photos 3 times\nZomato location 12 times\nZomato microphone 2 times\nSwiggy location 20 times\nSwiggy contacts 4 times"],
    ["loan", "Instant-loan app", ["KreditBee", "MoneyView"], "KreditBee contacts 12 times\nKreditBee sms 9 times\nKreditBee photos 4 times\nKreditBee location 8 times\nMoneyView contacts 5 times\nMoneyView sms 7 times"],
    ["social", "Social media and chat", ["Facebook", "Instagram", "WhatsApp", "Snapchat"], "Facebook contacts 20 times\nFacebook microphone 6 times\nInstagram camera 40 times\nInstagram location 15 times\nInstagram contacts 3 times\nWhatsApp contacts 30 times\nWhatsApp microphone 12 times\nSnapchat camera 60 times\nSnapchat location 90 times"],
    ["pay", "Shopping and payments", ["Amazon", "Flipkart", "Paytm", "PhonePe"], "Amazon location 5 times\nAmazon camera 2 times\nFlipkart location 7 times\nPaytm contacts 14 times\nPaytm sms 25 times\nPaytm location 18 times\nPhonePe contacts 10 times\nPhonePe sms 20 times"],
    ["cab", "Cab, maps and travel", ["Uber", "Ola", "Google Maps"], "Uber location 120 times\nUber contacts 4 times\nOla location 140 times\nOla microphone 9 times\nGoogle Maps location 300 times"],
  ];
  const caseSel = h("select", { id: "samplecase", "aria-label": "Sample case" }, CASES.map(([id, label]) => h("option", { value: id }, label)));
  const runSample = () => { const c = CASES.find((x) => x[0] === caseSel.value) || CASES[0]; D.apps = [...c[2]]; D.pasted = HEAD + c[3]; paste.value = D.pasted; drawChosen(); drawPool(); toast("Sample loaded. Clear it any time: remove the apps and the text."); };
  const typed = h("input", { type: "text", id: "typedapp", placeholder: "App name or its website", "aria-label": "App not listed" });
  const addTyped = () => { const t = typedApp(typed.value); if (t && !D.apps.includes(t)) { D.apps.push(t); drawChosen(); drawPool(); } typed.value = ""; };
  const file = h("input", { type: "file", id: "files", multiple: true, class: "visually", on: { change: async (e) => { const picked = [...e.target.files]; e.target.value = ""; await readFiles(picked, drawFiles); drawFiles(); liveMatch(); } } });
  const paste = h("textarea", { id: "pastebox", placeholder: "Paste text here, or type what you see in a screenshot, one line each, for example: Blinkit location 34 times", on: { input: (e) => { D.pasted = e.target.value; liveMatch(); } } }); paste.value = D.pasted;
  put(box, h("h2", {}, "1. Your apps and what they can use"),
    h("p", {}, "Tap the apps you use, then add what your device shows: saved files, PDFs, screenshots or pasted text. Haq matches the words on this device. Nothing is uploaded."),
    h("fieldset", {}, h("legend", {}, "Your apps"), chosen, pool, allApps, h("div", { class: "row" }, typed, h("button", { class: "btn alt", type: "button", on: { click: addTyped } }, "Add")), h("p", { class: "small" }, "Not listed? Type its name or website. Haq never opens the website.")), paths,
    shotHow(), h("div", { class: "row" }, h("label", { class: "btn", for: "files" }, "Add files, PDFs or screenshots"), file), ocrSwitch(), fl, h("div", { class: "field" }, h("label", { for: "samplecase" }, "Try a sample run with made-up data. Pick a case:"), h("div", { class: "row" }, caseSel, h("button", { class: "btn alt", type: "button", id: "samplerun", on: { click: runSample } }, "Run the sample"))), h("p", { class: "small" }, "Next box: or type or paste the words you see."), paste, h("div", { class: "row" }),
    h("p", { class: "small" }, "Matching runs by itself each time you add or change something. The result is below."));
  drawChosen(); drawPool(); drawFiles(); return box;
}
// ---------- the one page: check my safety, live ----------
// Everything here updates by itself: the browser check, the apps you pick, the files you add, and the score, tips and law notes that follow.
const STATE_WORD = { read: ["Read only", "Any page can see this without asking."], asks: ["Asks you first", "The page must show a permission prompt. Nothing is used until you tap Allow."], blocked: ["Blocked", "This browser or device says no."], missing: ["Not here", "This browser does not have it."], silent: ["No reading", "It exists but gave no reading."] };
const guessOs = () => ({ Android: "android", iOS: "ios", macOS: "mac", Windows: "win" }[parseAgent(navigator.userAgent, navigator.platform).os] || "android");
let shown = 0, checkedAt = 0;
function animateTo(el, to) {
  const from = shown; shown = to; if (calm() || from === to) { el.textContent = to; return; }
  const t0 = performance.now(), dur = 600, step = (t) => { const k = Math.min(1, (t - t0) / dur); el.textContent = Math.round(from + (to - from) * k); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
}
async function quietCheck() {
  if (state.busy) return; state.busy = true;
  try {
    logIt("Read browser and device details"); const items = await snapshot(window);
    logIt("Tried every sensor the browser offers"); const sensors = await runSensors(window);
    const extra = [];
    if (state.tryLoc) { const r = await tryLocation(window); if (r.ok) extra.push({ id: "tryloc", title: "A site could learn where you are", found: r.plain, kind: "access", what: "location", level: 2 }); }
    if (state.tryCam) { const r = await tryCameraMic(window); if (r.ok) extra.push({ id: "trycam", title: "A site could use your camera and microphone", found: r.plain, kind: "access", what: "camera and microphone", level: 2 }); }
    const prev = state.rep ? new Map(state.rep.sensors.map((x) => [x.id, x.state])) : null;
    state.changed = prev ? sensors.filter((x) => prev.has(x.id) && prev.get(x.id) !== x.state).map((x) => `${x.label}: ${(STATE_WORD[prev.get(x.id)] || [prev.get(x.id)])[0]} to ${(STATE_WORD[x.state] || [x.state])[0]}`) : [];
    state.rep = { items, sensors, rules: matchRules(items, sensors, extra), when: new Date() }; checkedAt = Date.now();
    if (state.changed.length) toast("Changed: " + state.changed[0]);
  } catch (e) { toast("The check hit a problem: " + ((e && e.message) || "unknown")); }
  state.busy = false; refreshShield();
}
let wired = false;
function wireLive() { if (wired) return; wired = true;
  // every second the "checked N s ago" line moves; every 15 seconds the browser check runs again by itself while this page is open
  setInterval(() => { const e = $("updago"); if (e && checkedAt) e.textContent = `Checked ${Math.max(0, Math.round((Date.now() - checkedAt) / 1000))} seconds ago.`; if (state.tab === "report" && !document.hidden && !state.busy && checkedAt && Date.now() - checkedAt > 15000) quietCheck(); }, 1000); document.addEventListener("visibilitychange", () => { if (!document.hidden && state.tab === "report" && Date.now() - checkedAt > 5000) quietCheck(); }); }

function sensorsCard() {
  const box = h("details", { class: "card acc big-acc", id: "browserbox" }); // closed until asked for: the headline number is on its tab
  box.append(h("summary", {}, h("span", {}, ico("shieldcheck"), "More detail: what this browser shows to any page"), h("span", { class: "pill", id: "sensorpill" }, "checking")), h("p", { class: "small" }, "Haq tries every sensor a web page can reach. A page sees a sensor only while it is open, and has no record of earlier use."), h("div", { id: "livevals", class: "vals", "aria-live": "polite" }), h("div", { id: "sensorlist", "aria-live": "polite" }, h("p", {}, "Checking this browser…")),
    h("div", { class: "toggles" },
      h("label", {}, h("input", { type: "checkbox", id: "tl", checked: state.tryLoc, on: { change: (e) => { state.tryLoc = e.target.checked; quietCheck(); } } }), "Also test location (your browser will ask you)"),
      // Inside the new look this page sits in a frame of a page that blocks the camera for every tool, so the test would
      // wrongly say "blocked". There the person opens Know your data on its own page, which may ask for the camera.
      window.top === window.self || document.featurePolicy?.allowsFeature?.("camera")
        ? h("label", {}, h("input", { type: "checkbox", id: "tc", checked: state.tryCam, on: { change: (e) => { state.tryCam = e.target.checked; quietCheck(); } } }), "Also test camera and microphone (asks you; switched off straight away)")
        : h("a", { id: "tcown", href: "phone.html", target: "_top" }, "Test camera and microphone too: open Know your data on its own page")),
    h("p", { class: "small", id: "updago", role: "status" }, ""), h("div", { id: "changesbox", class: "small", "aria-live": "polite" }), h("div", { class: "row" }, h("button", { class: "btn alt", type: "button", id: "checkagain", on: { click: () => quietCheck() } }, "Check again now"), h("button", { class: "btn alt", type: "button", id: "golive", on: { click: () => setTab("live") } }, "Watch it live, as it changes")));
  return box;
}
function drawSensors() {
  const el = $("sensorlist"); if (!el) return; const R = state.rep; if (!R) return;
  const cb = $("changesbox"); if (cb) fill(cb, ...(state.changed && state.changed.length ? [h("strong", {}, "Changed since the last check: "), state.changed.join("; ")] : []));
  const lv = $("livevals"); if (lv) fill(lv, h("h3", {}, "What a page can read right now"), h("p", { class: "small" }, "These values were already available to this page. Nothing was asked and nothing is sent."), h("dl", { class: "kv" }, R.items.filter((x) => x.value != null).flatMap((x) => [h("dt", {}, x.label), h("dd", {}, String(x.value))])));
  const sm = summary(R.items, R.sensors); if ($("sensorpill")) $("sensorpill").textContent = `${sm.silent.length} read without asking`;
  fill(el, h("p", { class: "big" }, `${sm.silent.length} read without asking, ${sm.asks.length} ask you first`),
    ...R.sensors.map((x) => { const [w] = STATE_WORD[x.state] || [x.state]; return h("div", { class: "sens" }, h("p", {}, h("strong", {}, x.label), " ", h("span", { class: "st st-" + x.state }, w)), h("p", { class: "small" }, x.plain), whyFor(x.id) ? h("p", { class: "small why" }, "Why it is used: " + whyFor(x.id)) : null); }),
    h("p", { class: "small" }, "Read only means the label is information, not a button. Asks you first means a prompt appears and you decide."));
}

// The mapping flow for one finding: what you gave, what Haq found, how usual it is, which law, and what you can ask.
function mapFlow(f) {
  const law = state.law || "dpdp", c = lawFor(f.kind, f.what, law), ref = c.provisions[0] ? ", " + c.provisions[0].ref : "", pk = f.app ? packFor(f.app) : null;
  const steps = [["You gave", f.line || f.found || "the browser check"], ["Haq found", f.title], f.typical ? ["Compared with usual", f.typical.verdict === "usual" ? "usual for this kind of app" : f.typical.verdict === "sometimes" ? "sometimes usual" : "not usual"] : null, ["Law", c.law + ref], pk ? ["Haq's rule pack", `${pk.name} (${pk.status.replace("-", " ")}): ${pk.rules.length} rules and a grievance contact`] : null, ["You can ask", c.question]].filter(Boolean);
  return h("ol", { class: "mapflow", "aria-label": "How this maps to the law" }, steps.map(([a, b]) => h("li", {}, h("strong", {}, a + ": "), b)));
}
// One summary of the laws behind all the findings: each law's sections once, which findings lean on them, and where to complain.
function lawsCard(finds, sectorCards) {
  const law = state.law || "dpdp", by = new Map(); let name = "", route = [], deadline = "";
  for (const f of finds) { if (!f.kind) continue; const c = lawFor(f.kind, f.what, law); name = c.law; route = c.route; deadline = c.deadline; for (const pv of c.provisions) { const o = by.get(pv.ref) || { pv, n: 0, apps: new Set() }; o.n++; if (f.app) o.apps.add(f.app); by.set(pv.ref, o); } }
  if (!by.size && !sectorCards.length) return h("div", { class: "card", id: "lawscard" }, h("h3", {}, "Laws that may apply"), h("p", { class: "small" }, "Add apps, screenshots or text. When something is found, the laws behind it are listed here."));
  return h("details", { class: "card acc big-acc", id: "lawscard", open: true }, h("summary", {}, h("span", {}, ico("scale"), "Laws that may apply"), h("span", { class: "pill" }, `${by.size} section${by.size === 1 ? "" : "s"}`)), name ? h("p", {}, h("strong", {}, name)) : null,
    by.size ? h("ul", {}, [...by.values()].sort((a, b) => b.n - a.n).map(({ pv, n, apps }) => h("li", {}, h("strong", {}, pv.ref + ": "), pv.says, h("span", { class: "small" }, ` Behind ${n} finding${n === 1 ? "" : "s"}${apps.size ? ` (${[...apps].slice(0, 5).join(", ")})` : ""}.`)))) : null,
    sectorCards.length ? h("div", {}, h("p", {}, h("strong", {}, "For the kind of service:")), h("ul", {}, sectorCards.map((x) => h("li", {}, `${x.category}: ${x.law}`)))) : null,
    route.length ? h("details", {}, h("summary", {}, "Where to ask and complain"), h("ol", {}, route.map((r) => h("li", {}, r))), deadline ? h("p", { class: "small" }, deadline) : null) : null,
    h("p", { class: "small" }, "This shows what the law says and what you can ask. It does not say a company broke it. Information, not legal advice. Reported as per your device's data."));
}
// The proof bundle buttons, used on every tab. sfx keeps ids unique when more than one is on the page.
function bundleButtons(sfx = "") {
  if (!hasProof()) return h("p", { class: "note", id: "nobundle" + sfx }, "No proof bundle yet. A bundle needs something Haq actually saw: an answer with a number, a file, or a finished check. \"Not sure\" is not proof.");
  const { contact, text } = currentLetter(), mail = mailtoUrl(contact, "Request about my personal data", text);
  return h("div", { class: "row" },
    h("button", { class: "btn", type: "button", id: "bundledl" + sfx, on: { click: () => download("know-your-data-proof-bundle.pdf", Uint8Array.from(makePdf(proofBundleText(), { title: "Know your data: proof bundle" }), (c) => c.charCodeAt(0)), "application/pdf") } }, "Download the proof bundle"),
    h("a", { class: "btn alt", id: "bundlemail" + sfx, href: mail.url }, "Email the letter"),
    h("button", { class: "btn alt", type: "button", id: "bundlecopy" + sfx, on: { click: async () => { try { await navigator.clipboard.writeText(proofBundleText()); toast("Proof bundle copied."); } catch { toast("Could not copy. Use Download."); } } } }, "Copy it"));
}
// What-if: tips the person ticks as done. The score shown beside the real one is an estimate, not a new check.
state.fixed = state.fixed || new Set();
const scoreWith = () => { const D = state.data; return withQuick(finalScore((D.result ? D.result.rows : []).filter((r) => !state.fixed.has(r.id)), state.rep ? state.rep.rules : [])); };
const LOANISH = /\b(loan|lending|kreditbee|moneyview|cashe|navi|slice|kissht|earlysalary|mpokket|stashfin|money ?tap|instant credit|emi)\b/i;
// One score everywhere: when the quick check was answered, the report cannot show a better score than those answers gave.
const span = (x) => (x.low === x.high ? String(x.low) : `${x.low}–${x.high}`);
const quickScore = () => (quickDone().length ? score({ os: guessOs(), mode: "quick", answers: state.answers, report: state.report }) : null);
const withQuick = (s) => { const q = quickScore(); return q && q.high < s.high ? { ...s, low: Math.min(s.low, q.low), high: q.high, band: q.high < 40 ? "poor" : q.high < 70 ? "fair" : s.band, quick: true } : s; };
function currentScore() { const D = state.data; return withQuick(finalScore(D.result ? D.result.rows : [], state.rep ? state.rep.rules : [])); }

// Scroll to a part of the page (the dashboard tiles use this). Respects reduced motion.
function goTo(id) { const e = $(id); if (!e) return; if (e.tagName === "DETAILS") e.open = true; e.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "start" }); }
const pct = (n) => Math.max(0, Math.min(100, n)) + "%";
// Dashboard 1: what the checks revealed. Each tile leads to its section; the list shows how many times each thing was tracked.
function dashFound(ctx) {
  const { rep, finds, nApps, nLaws, nPat, tk } = ctx, sm = rep ? summary(rep.items, rep.sensors) : null;
  const tiles = [["sensors", sm ? sm.silent.length : 0, "read without asking", "browserbox"], ["apps", nApps, "apps checked", "datacard"], ["finds", finds.length, "things matched", "matched"], ["laws", nLaws, "law sections", "lawscard"], ["pat", nPat, "patterns", "patterns"], ["track", tk.checked ? tk.score : 0, "tracking, out of 100", "tracking"]];
  const top = finds.filter((f) => f.times).sort((a, b) => b.times - a.times).slice(0, 5);
  return h("div", { class: "card dash", id: "dash1" }, h("h3", {}, ico("search"), "What the checks revealed"), h("p", { class: "small" }, "Tap a tile to jump to that part."),
    h("div", { class: "tiles" }, tiles.map(([k, n, label, id], i) => { const b = h("button", { type: "button", class: "tile t-" + k, on: { click: () => goTo(id) } }, h("b", { class: "n" }, String(n)), h("span", {}, label)); b.style.setProperty("--d", i * 60 + "ms"); return b; })),
    top.length ? h("div", {}, h("h4", {}, "Most often tracked"), h("ul", { class: "tops" }, top.map((f) => h("li", {}, h("button", { type: "button", class: "linkish", on: { click: () => goTo("matched") } }, f.title), h("span", { class: "pill" }, `${f.times} time${f.times === 1 ? "" : "s"}`))))) : h("p", { class: "small" }, "No counts of how often something was tracked yet. They come from reports you add."));
}
// Dashboard 2: your score against worst, good and 100. Moves as tips are ticked.
function dashScore(sc, wi) {
  const mark = (cls, at, label) => { const m = h("span", { class: "mk " + cls }, h("i", {}, label)); m.style.setProperty("--x", pct(at)); return m; };
  const rng = h("span", { class: "rng" }); rng.style.setProperty("--a", pct(sc.low)); rng.style.setProperty("--b", pct(sc.high));
  const bar = h("div", { class: "scale", role: "img", "aria-label": `Your score ${sc.low} to ${sc.high}. Worst is 0, good is 70, best is 100.` }, rng, mark("m-worst", 0, "worst 0"), mark("m-good", 70, "good 70"), mark("m-best", 100, "100"), wi ? mark("m-if", Math.round((wi.low + wi.high) / 2), "if you fix") : null);
  return h("div", { class: "card dash", id: "dash2" }, h("h3", {}, ico("shieldcheck"), "Your score against the scale"), bar,
    h("p", { class: "small" }, `You: about ${span(sc)}. "Good" at 70 is Haq's own line, not a law or a standard. Tick tips below and the "if you fix" marker moves.`));
}
// What happened in the match, one stage after another. The work takes a few milliseconds; the pacing is only so you can follow it.
function stagesStrip() {
  const st = state.stages; if (!st || !(st.exact || st.fuzzy || st.final)) return null; // nothing matched yet: no strip of zeros
  const steps = [["Exact words", st.exact, "found as written"], ["Close spellings", st.fuzzy, "found even with misreads, like OCR"], ["Final result", st.final, "after joining the two"]];
  return h("div", { class: "card stages", id: "stages" }, h("h3", {}, ico("refresh"), "How the match ran"),
    h("ol", {}, steps.map(([a, n, b], i) => { const li = h("li", {}, h("b", {}, a), h("span", { class: "n" }, String(n)), h("span", { class: "small" }, b)); li.style.setProperty("--d", i * 450 + "ms"); return li; })),
    h("p", { class: "small" }, "The real work takes a few milliseconds, so it would flash by. The steps are shown one after another only so you can follow them. Reported as per your device's data."));
}
// Everything Haq matches against, with counts. Lists open on tap.
function datasetsCard() {
  const D = state.data, apps = D.country ? appsFor(D.country) : [], law = state.law || "dpdp";
  const sets = [["Apps for your country", apps.length, apps.slice(0, 80).join(", ") + (apps.length > 80 ? ", and more" : ""), "Haq's own list; what you pick or type is added."],
    ["Sensors and permissions", TEXT_SENSORS.length, TEXT_SENSORS.map((x) => x[1]).join(", "), "Words and names for each, as phones show them."],
    ["Tracker companies", TRACKERS.length, TRACKERS.slice(0, 60).map((x) => x.company).join(", ") + (TRACKERS.length > 60 ? ", and more" : ""), "Built in; more only after you allow a list update."],
    ["Rule packs for platforms", Object.keys(PACKS).length, Object.values(PACKS).map((p) => p.name || p.id).filter(Boolean).join(", "), "Each from the platform's own published rules."],
    ["Kinds of app and their usual access", Object.keys(CATEGORIES).length, Object.values(CATEGORIES).map((c) => c.label).join(", "), "Haq's own guess of what is usual. It can be wrong."],
    ["Laws", LAW_IDS.length, LAW_IDS.map((id) => LAW_NAMES[id] || id).join("; "), "Currently matching under: " + (LAW_NAMES[law] || law) + ". Information, not legal advice."]];
  return h("details", { class: "card acc", id: "datasets" }, h("summary", {}, h("span", {}, ico("book"), "What Haq matches against")),
    h("p", { class: "small" }, "Your text is compared with these lists, on this device, nothing sent. Open one to read it."),
    sets.map(([name, n, list, note]) => h("details", { class: "acc" }, h("summary", {}, h("span", {}, name), h("span", { class: "pill" }, String(n))), h("p", { class: "small" }, list || "none"), h("p", { class: "small" }, note))));
}
const lawCount = (finds) => { const set = new Set(); for (const f of finds) if (f.kind) for (const pv of lawFor(f.kind, f.what, state.law || "dpdp").provisions) set.add(pv.ref); return set.size; };
function refreshShield() {
  const box = $("shield"); if (!box) return; drawSensors();
  const D = state.data, R = D.result, rep = state.rep, sc = currentScore(), rows = R ? R.rows : [], rules = rep ? rep.rules : [];
  const tone = sc.high < 40 ? "bad" : sc.high < 70 ? "warn" : "ok", mid = Math.round((sc.low + sc.high) / 2);
  const num = h("span", { class: "shieldnum", id: "shieldnum" }, String(shown));
  const finds = [...rows.map((r) => ({ times: r.times || 0, title: r.title, found: r.found || "", kind: r.kind, what: r.what, level: r.level, app: r.app, sensor: r.sensor, typical: r.typical, line: r.evidence })), ...rules.map((r) => ({ title: r.title, found: r.found, kind: r.kind, what: r.what, level: r.level, sensor: null }))];
  const improve = rows.map((r) => ({ id: r.id, tip: improveFor(r, r.typical) })).filter((x) => x.tip);
  const generic = R ? R.tips.map((t) => t.tip + (t.first.length ? ` (start with ${t.first.join(", ")})` : "")) : [];
  const tips = [...improve.map((x) => x.tip), ...generic].slice(0, 8), wi = scoreWith(), nfix = improve.filter((x) => state.fixed.has(x.id)).length;
  const loanish = D.apps.some((a) => LOANISH.test(a)) || LOANISH.test(D.pasted || "") || D.files.some((f) => LOANISH.test(f.text || ""));
  const sectors = D.apps.map((a) => sectorFor(a, state.country)).filter(Boolean);
  const seen = new Set(), sectorCards = sectors.filter((x) => !seen.has(x.law) && seen.add(x.law));
  const tk = currentTracking(), mini = $("minishield");
  if (mini) fill(mini, h("span", { class: "dot pulse" }), h("span", {}, h("b", {}, `Score ${span(sc)}`), ` (${sc.band}) · Tracking ${tk.level}`), tips[0] ? h("span", { class: "small" }, " · " + tips[0]) : null);
  const sampleOn = /^Sample, made-up data/.test(D.pasted || "");
  const hasInput = !!(D.apps.length || D.files.length || (D.pasted || "").trim() || rows.length || rules.length), nAppsAll = new Set([...D.apps, ...D.files.flatMap((f) => f.apps || [])]).size;
  const sampleGuide = sampleOn ? h("div", { class: "note", id: "sampleguide" }, h("h3", {}, "This is a sample, so you know what to expect"), h("ul", {}, h("li", {}, h("b", {}, "The shield and score: "), "one number for how exposed the apps and settings look. It moves as you add or fix things."), h("li", {}, h("b", {}, "How much you are tracked: "), "built from this browser's real check, the apps you added, and access that is not usual for the kind of app."), h("li", {}, h("b", {}, "Patterns: "), "the same access across several apps, or risky mixes. Look at these first."), h("li", {}, h("b", {}, "Laws: "), "each finding names the law that may apply and what you can ask the company for. It is shown only when it applies."), h("li", {}, h("b", {}, "Tips: "), "tick a tip to see the score you would get. Nothing changes on your device."), h("li", {}, h("b", {}, "Proof bundle: "), "everything above in one file, with the letter to send. It stays on this device until you send it.")), h("p", { class: "small" }, "The apps and numbers here are made up. To use your own, remove the sample apps and clear the text box, then add yours.")) : null;
  fill(box,
    sampleGuide,
    h("div", { class: "shield " + tone, role: "img", "aria-label": `Privacy score about ${sc.low} to ${sc.high} out of 100, ${sc.band}` }, iconNode("shieldcheck"), num),
    h("p", { class: "big" }, `Privacy score about ${span(sc)} out of 100 (${sc.band})`),
    h("p", { class: "small" }, AS_REPORTED + (sc.quick ? ` It counts your quick check answers (${quickDone().length} of ${quickList().length}).` : "") + (R && R.lines ? ` Read ${R.lines} lines from what you added.` : "") + ` Updated ${new Date().toLocaleTimeString("en-GB")}. It changes as you add things.`),
    !rep ? h("p", { class: "note" }, "The browser check is still running.") : null,
    ...(hasInput ? [
    stagesStrip(),
    dashFound({ rep, finds, nApps: nAppsAll, nLaws: lawCount(finds), nPat: patterns(rows).length, tk }),
    dashScore(sc, nfix ? wi : null),
    h("h3", {}, "Make it better"),
    sc.quick ? h("div", { id: "quickfixes" }, h("p", { class: "small" }, "From your quick check answers, which set this score:"), h("ul", {}, quickScore().fixes.slice(0, 4).map((f) => h("li", {}, h("strong", {}, `Take ${WHAT[f.id] || "this"} away from the apps that do not need it. `), f.steps[0])))) : null,
    improve.length ? h("p", { class: "small" }, "Tick a tip when you have done it. The what-if score below moves. It is an estimate, not a new check.") : null,
    improve.length ? h("div", { id: "improvelist" }, improve.map((x) => h("label", { class: "sw tipdo" }, h("input", { type: "checkbox", checked: state.fixed.has(x.id), on: { change: (e) => { if (e.target.checked) state.fixed.add(x.id); else state.fixed.delete(x.id); refreshShield(); } } }), x.tip))) : null,
    nfix ? h("p", { class: "big pop", id: "whatif" }, `If you do the ${nfix} ticked: about ${span(wi)} out of 100 (${wi.band})`) : null,
    h("details", { class: "acc", id: "watchout" }, h("summary", {}, "Watch out for"), h("p", { class: "small" }, "Ordinary use is fine. A browser using the camera on a call is what it is for. These are the patterns worth a look."), h("ul", {}, WATCH.map((t) => h("li", {}, t)))),
    generic.length ? h("ul", { id: "tipslist" }, generic.map((t) => h("li", {}, t))) : improve.length || sc.quick ? null : h("p", {}, sc.high >= 70 ? "Nothing to fix from what Haq has seen. Add more apps or files to check more." : "Add your apps and what your device shows, and Haq lists what to change."),
    lawsCard(finds, sectorCards),
    (() => { const P = patterns(rows), nApps = new Set([...D.apps, ...D.files.flatMap((f) => f.apps || [])]).size; return h("div", { class: "card", id: "patterns" }, h("h3", {}, `Patterns across your ${nApps} app${nApps === 1 ? "" : "s"} and ${D.files.length} file${D.files.length === 1 ? "" : "s"}`), P.length ? h("ul", {}, P.slice(0, 8).map((x) => h("li", { class: x.level > 1 ? "pat warn" : "pat" }, x.text))) : h("p", { class: "small" }, "Add more apps or screenshots. Haq looks for the same company in several apps, risky mixes of access, and access used very often."), h("p", { class: "small" }, "A pattern is a reason to look, not proof. It updates as you add more.")); })(),
    ] : [h("div", { class: "card note", id: "nothingyet" }, h("p", { class: "big" }, "Nothing to show yet"), h("p", { class: "small" }, "Add your apps, a screenshot or some text above. The results, laws and tips appear here once there is something to check."))]),
    h("div", { class: "card", id: "tracking" }, h("h3", {}, "How much are you tracked?"), h("p", { class: "big" }, tk.checked ? `Tracking about ${tk.score} out of 100 (${tk.level})` : "The browser check is still running."), h("div", { class: "meter", role: "img", "aria-label": `Tracking ${tk.score} out of 100` }, meterBar(tk.score)),
      h("ul", {}, tk.parts.map((x) => h("li", {}, `${x.label}: ${x.value} of ${x.max} (${x.detail})`))), h("p", { class: "small" }, "How it adds up: each part adds points up to its own limit, and the total stops at 100. Below 25 is low, 25 to 49 some, 50 to 74 high, 75 and above very high. Haq's own scale, built from this device's real check and what you added. " + AS_REPORTED)),
    ...(hasInput ? [
    h("h3", { id: "matched" }, "What matched"), finds.length ? null : h("p", {}, "Nothing matched yet. Pick your apps and add what your device shows."),
    ...finds.slice(0, 30).map((f) => h("div", { class: "card rule l" + (f.level || 0) }, h("p", {}, h("strong", {}, f.title), f.typical ? h("span", { class: "pill" }, f.typical.verdict === "usual" ? "usual for this kind of app" : f.typical.verdict === "sometimes" ? "sometimes usual" : "not usual") : null),
      f.found ? h("p", { class: "small" }, f.found) : null, f.line ? h("p", { class: "small" }, "Line: " + f.line) : null,
      f.typical ? h("p", { class: "small" }, f.typical.plain) : null, f.sensor && whyFor(f.sensor) ? h("p", { class: "small why" }, "Why it is used: " + whyFor(f.sensor)) : null,
      mapFlow(f), lawBlock(f.kind, f.what, null))),
    state.report ? patternCard(state.report) : null,
    packsCard(),
    sectorCards.length ? h("div", { class: "card" }, h("h3", {}, "Rules for this kind of service"), ...sectorCards.map((x) => h("div", {}, h("p", {}, h("strong", {}, `${x.category}: ${x.law}`)), h("p", { class: "small" }, x.says), h("p", { class: "small" }, x.status), h("p", { class: "small" }, "Source: ", h("a", { href: x.source, target: "_blank", rel: "noopener noreferrer" }, x.sourceLabel), ". It opens only if you tap it.")))) : null,
    loanish ? h("div", { class: "card" }, h("h3", {}, "A lending app showed up"), h("p", {}, "Instant-loan apps are checked against the RBI list and for what they ask. That is a separate check."), h("button", { class: "btn alt", type: "button", id: "goloan", on: { click: () => setTab("loan") } }, "Check this lending app")) : null,
    datasetsCard(),
    ] : []),
    h("p", { class: "small" }, USAGE_NOTE));
  animateTo($("shieldnum"), mid); void rules;
  if ($("bundlehold") && !$("bundledl") && hasProof()) fill($("bundlehold"), bundleButtons(""));
  for (const m of document.querySelectorAll("a[id^=bundlemail]")) { const { contact, text } = currentLetter(); m.href = mailtoUrl(contact, "Request about my personal data", text).url; }
}
// Keep a snapshot of this check (labels and levels only) and compare it with an earlier one. The file is the person's; Haq keeps nothing.
function snapshotRow() {
  const R = state.rep;
  return h("div", {}, h("div", { class: "row" },
    h("button", { class: "btn alt", type: "button", id: "snapbtn", disabled: !R, on: { click: () => download("know-your-data-snapshot.json", JSON.stringify(saveShot(state.rep), null, 1), "application/json") } }, "Download a snapshot to compare later"),
    h("label", { class: "btn alt", for: "snapfile" }, "Compare with an earlier snapshot"), h("input", { type: "file", id: "snapfile", class: "visually", on: { change: async (e) => { const f = e.target.files[0]; e.target.value = ""; if (!f || !state.rep) return; const o = parseSnapshot(await f.text()); const box = $("compareout"); box.replaceChildren(); if (!o) { box.append(h("p", { class: "note" }, "That is not a Know your data snapshot. Use a file you downloaded here.")); return; } const c = compare(o, saveShot(state.rep)); box.append(h("p", {}, h("strong", {}, c.verdict)), c.olderWhen ? h("p", { class: "small" }, "Earlier report: " + c.olderWhen.slice(0, 10)) : null, h("ul", {}, c.changes.map((x) => h("li", {}, (x.worse ? "Look: " : "") + x.plain)))); } } })),
    h("div", { id: "compareout" }), h("p", { class: "small" }, "A snapshot holds only labels, states and levels. It has no device details, apps, accounts or location."));
}
// Where Haq's data lives, how to clear it, and how to check it kept nothing.
function clearNote() {
  return h("div", { class: "card note", id: "clearnote" }, h("h3", {}, "Clear Haq's data, and check it kept nothing"),
    h("ol", { class: "steps" },
      h("li", {}, "Haq has no server that stores your data. The report, your files and your matches live only in this page's memory, and closing the tab drops them."),
      h("li", {}, "To clear now, press Clear Haq's check data below. To also remove Haq's saved settings and offline copy from this device, open All clear and press Erase all Haq data."),
      h("li", {}, "To check what Haq kept, open All clear. It lists every setting, offline copy, database and background worker Haq made, and it says none after you erase. Your browser also lists site data in its own privacy settings (look for this site's address); it should show nothing from Haq after you erase.")),
    h("div", { class: "row" }, h("button", { class: "btn alt", type: "button", id: "clearcheck", on: { click: () => { if (!confirm("Clear this report, the log and your answers? Haq's offline copy stays.")) return; clearCheck(); renderReport(); } } }, "Clear Haq's check data"),
      h("button", { class: "btn alt", type: "button", id: "seekept", on: { click: () => setTab("clean") } }, "See everything Haq kept")));
}
// The full check's steps, in the order a person does them. A computer gets one more step; the numbers follow.
const stepNo = (id) => { const pc = state.os === "mac" || state.os === "win"; return { apps: 1, deep: 2, habits: pc ? 3 : 2, ask: pc ? 4 : 3, report: pc ? 5 : 4 }[id]; };
// Asking the company is a choice, not a step everyone must take.
function askCard() {
  const D = state.data, who = D.apps.length ? D.apps.slice(0, 3).join(", ") + (D.apps.length > 3 ? " and others" : "") : "";
  return h("div", { class: "card", id: "askcard" }, h("h2", {}, `${stepNo("ask")}. Do you want to ask an app what it holds about you?`), h("p", {}, "This step is optional. The law lets you ask a company what data it has on you, and to correct or erase it. Haq writes the letter; you send it from your own email." + (who ? ` You picked ${who}.` : "")),
    h("div", { class: "row" }, h("button", { class: "btn", type: "button", id: "emailsteps", on: { click: () => setTab("proof") } }, "Yes, write the letter"), h("button", { class: "btn alt", type: "button", id: "askskip", on: { click: () => goTo("shieldcard") } }, "Not now, show my report")));
}
function endCard() {
  return h("div", { class: "card", id: "proofbundle" }, h("h2", {}, ico("file"), "Last: keep a copy (the proof bundle)"),
    h("p", {}, "One file with everything above that you actually did: your apps and what matched, the score, how much you are tracked, your habits, the lending check, a letter that cites the law, and where to complain. It is made on this device and nothing is sent."),
    h("div", { id: "bundlehold" }, bundleButtons("")),
    h("p", { class: "small" }, "Email opens your own mail app with the letter filled in. Attach the downloaded bundle yourself. Haq sends nothing."),
    h("details", { id: "endmore" }, h("summary", {}, "More: clear Haq's data, or compare with an earlier check"), clearNote(), snapshotRow()));
}
function renderReport() {
  const v = $("v-report"); v.replaceChildren(); wireLive();
  const F = state.flow; if (!F.device) F.device = state.os || guessOs(); if (state.os !== F.device) { state.os = F.device; store.set("haq-phone-os", state.os); }
  const pc = F.device === "mac" || F.device === "win", strip = [["datacard", "Your apps"], ...(pc ? [["deepcard", "This computer"]] : []), ["habitscard", "Your habits"], ["askcard", "Ask the app"], ["shieldcard", "Your report"]];
  put(v, h("div", { class: "card", id: "fullhero" }, h("p", { class: "eyebrow" }, "Full check"), h("h2", {}, "The whole picture, in about 10 minutes"), h("p", {}, "Pick your apps, add a screenshot of your settings, and tell Haq about ads that follow you. Your report builds itself as you go, and the proof bundle comes last. Nothing is uploaded."),
    h("div", { class: "stepstrip", role: "group", "aria-label": "Steps" }, strip.map(([id, t], i) => h("button", { type: "button", on: { click: () => goTo(id) } }, h("b", {}, String(i + 1)), t)))));
  put(v, h("button", { class: "minishield", id: "minishield", type: "button", "aria-live": "polite", title: "Go to your report", on: { click: () => goTo("shieldcard") } }, h("span", { class: "small" }, "Your score appears here as you add things.")));
  put(v, h("details", { class: "card acc", id: "devicecard" }, h("summary", {}, h("span", {}, "Your device: ", h("strong", {}, (DEVICES.find((d) => d.id === F.device) || DEVICES[0]).label)), h("span", { class: "pill" }, "Change")), h("p", { class: "small" }, "Haq picked this from your browser. Change it if it is wrong. " + AS_REPORTED),
    h("fieldset", {}, h("legend", {}, "Your device"), h("div", { class: "bigtiles" }, DEVICES.map((d) => h("button", { class: "devtile", type: "button", "aria-pressed": F.device === d.id, on: { click: () => { F.device = d.id; state.os = d.id; store.set("haq-phone-os", d.id); renderReport(); } } }, h("span", { class: "dtick", "aria-hidden": "true" }, iconNode("check")), h("b", {}, d.label), h("span", { class: "small" }, d.sub)))))));
  put(v, dataCard());
  if (F.device === "ios") put(v, h("div", { class: "card" }, h("p", {}, "iPhone: the App Privacy Report shows what each app did in the last 7 days."), h("div", { class: "row" }, h("button", { class: "btn alt", type: "button", id: "goreport", on: { click: () => { buildScan(); setTab("scan"); } } }, "Add my App Privacy Report"), state.report ? h("button", { class: "btn alt", type: "button", id: "goledger", on: { click: () => setTab("ledger") } }, "Who did it, app by app") : null)));
  if (pc) put(v, h("div", { class: "card", id: "deepcard" }, h("h2", {}, "2. On this computer: which programs are talking to the internet"), h("p", {}, "About 5 minutes. You copy one line into a window on your computer, paste back what it prints, and Haq explains it in plain words. It only reads; nothing is changed or sent."),
    state.deep ? h("p", { class: "note", id: "deepdone" }, h("strong", {}, `Done at ${state.deep.when.toLocaleTimeString("en-GB")}: `), `${state.deep.n} program${state.deep.n === 1 ? "" : "s"} talking to the internet. ` + (state.deep.check.length ? `Worth a look: ${state.deep.check.join(", ")}.` : "Nothing marked worth a look.") + " It is in your proof bundle.") : null,
    h("div", { class: "row" }, h("button", { class: "btn alt", type: "button", id: "goterm", on: { click: () => setTab("term") } }, state.deep ? "Run the deeper check again" : "Deeper check on this computer"))));
  put(v, habitsEntry(), askCard());
  put(v, h("div", { class: "card", id: "shieldcard" }, h("h2", {}, `${stepNo("report")}. Your report, live`), h("p", { class: "small" }, "The score, the dashboard, the laws and the tips. It updates each time you add or change something above."), h("div", { id: "shield", "aria-live": "polite" })), sensorsCard(), h("div", { id: "endcard" }, endCard()));
  drawSensors(); refreshShield(); if (!state.rep) quietCheck(); else liveMatch();
}

// ---------- apps and habits: pick apps, say how often, say what you noticed, see an estimate ----------
function habitsEntry() {
  const H = state.habits, n = H.apps.length, r = n ? habitsReport(H) : null;
  return h("div", { class: "card", id: "habitscard" }, h("h2", {}, `${stepNo("habits")}. Your habits, and ads that follow you`),
    h("p", {}, "Say how often you use each app, and tell Haq about an ad that seemed to know too much. Haq traces how the ad could have reached you, and how to check and stop it. " + HABITS_NOTE),
    r && r.overall != null ? h("p", { class: "small" }, `So far: about ${r.overall} out of 100 (${r.level}) across ${n} app${n === 1 ? "" : "s"}.`) : null,
    h("div", { class: "row" }, h("button", { class: "btn alt", type: "button", id: "gohabits", on: { click: () => setTab("habits") } }, n ? "Change my apps and habits" : "Start: pick my apps")));
}
function renderHabits() {
  const v = $("v-habits"); v.replaceChildren(); const H = state.habits;
  H.apps = H.apps.filter((a) => !a.from1 || state.data.apps.includes(a.name)); for (const n of state.data.apps) if (!H.apps.some((a) => a.name === n)) H.apps.push({ name: n, freq: "weekly", from1: true }); // carried over from step 1
  const picker = h("div", { class: "chips", role: "group", "aria-label": "Apps you use" }), list = h("div", {}), noticed = h("div", {}), out = h("div", { id: "habitsout", "aria-live": "polite" }), msg = h("p", { class: "small", "aria-live": "polite" });
  const has = (n) => H.apps.some((a) => a.name === n);
  const toggle = (n) => { if (has(n)) { H.apps = H.apps.filter((a) => a.name !== n); H.events.forEach((e) => { if (e.where === n) e.where = ""; if (e.from === n) e.from = ""; e.seen = (e.seen || []).filter((x) => x !== n); }); delete H.answers.off[n]; } else H.apps.push({ name: n, freq: "weekly" }); draw(); };
  const drawChips = () => fill(picker, ...appsFor(state.country || "GLOBAL").map((n) => h("button", { type: "button", "aria-pressed": has(n), on: { click: () => toggle(n) } }, n)), ...H.apps.filter((a) => !appsFor(state.country || "GLOBAL").includes(a.name)).map((a) => h("button", { type: "button", "aria-pressed": "true", on: { click: () => toggle(a.name) } }, a.name)));
  const drawList = () => fill(list, ...(H.apps.length ? H.apps.map((a) => h("div", { class: "row" }, h("label", {}, h("strong", {}, a.name), " ", h("span", { class: "small" }, "How often?"), " ",
    h("select", { "aria-label": `How often do you use ${a.name}?`, on: { change: (e) => { a.freq = e.target.value; drawOut(); } } }, FREQS.map(([k, t]) => h("option", { value: k, selected: a.freq === k }, t)))),
    ((s) => s ? h("div", { class: "chips", role: "group", "aria-label": `Switched off for ${a.name}` }, h("span", { class: "small" }, "Switched off for it: "), [...s.set, ...(H.answers.off[a.name] || [])].sort().map((x) => { const on = (H.answers.off[a.name] || []).includes(x); return h("button", { type: "button", "aria-pressed": on, on: { click: () => { const cur = new Set(H.answers.off[a.name] || []); on ? cur.delete(x) : cur.add(x); H.answers.off[a.name] = [...cur]; drawList(); drawOut(); } } }, x); })) : null)(appSets([a], H.answers.off).sets[0]))) : [h("p", { class: "small" }, "Pick at least one app above.")]));
  // A search is traced from where it was typed to every place the ad showed up; the other kinds ask for one place.
  const drawNoticed = () => fill(noticed, ...Object.entries(EVENTS).map(([k, e]) => { const on = H.events.find((x) => x.kind === k), names = H.apps.map((a) => a.name);
    return h("div", { class: "noticed" }, h("div", { class: "opts" }, h("label", {}, h("input", { type: "checkbox", checked: !!on, on: { change: (ev) => { if (ev.target.checked) H.events.push({ kind: k, where: "", from: "", seen: [] }); else H.events = H.events.filter((x) => x.kind !== k); drawNoticed(); drawOut(); } } }), " ", e.label)),
      !on ? null : k === "search" ? h("div", { class: "sub" },
        h("label", { class: "small" }, "Where did you search? ", h("select", { id: "searchfrom", "aria-label": "Where did you search?", on: { change: (ev) => { on.from = ev.target.value; drawOut(); } } }, [["", "Not sure"], ...[...new Set(["Google Search", ...names])].map((n) => [n, n])].map(([val, t]) => h("option", { value: val, selected: on.from === val }, t)))),
        h("p", { class: "small" }, "Where did the ad show up? Tap every place."), h("div", { class: "chips", id: "searchseen", role: "group", "aria-label": "Where the ad showed up" }, [...names.filter((n) => n !== on.from), OTHER_SITES].map((n) => { const hit = (on.seen || []).includes(n); return h("button", { type: "button", "aria-pressed": hit, on: { click: () => { on.seen = hit ? on.seen.filter((x) => x !== n) : [...(on.seen || []), n]; drawNoticed(); drawOut(); } } }, n); })))
      : names.length ? h("label", { class: "small sub" }, "Where did you see it? ", h("select", { "aria-label": "Where did you see the ad?", on: { change: (ev) => { on.where = ev.target.value; drawOut(); } } }, h("option", { value: "" }, "Not sure"), names.map((n) => h("option", { value: n, selected: on.where === n }, n)))) : null); }));
  const adsel = h("select", { id: "habitsads", "aria-label": "Are personalised ads on?", on: { change: (e) => { H.answers.adId = e.target.value; drawOut(); } } }, [["unsure", "Not sure"], ["on", "On"], ["off", "Off"]].map(([k, t]) => h("option", { value: k, selected: H.answers.adId === k }, t)));
  const drawOut = () => {
    const r = habitsReport(H);
    if (!H.apps.length) { fill(out); return; }
    fill(out, h("div", { class: "card" }, h("h2", {}, "Your estimate"), h("p", { class: "small" }, HABITS_NOTE),
      r.overall != null ? h("p", {}, h("strong", {}, `About ${r.overall} out of 100 (${r.level})`), " across your most exposed known apps.") : h("p", {}, "Haq knows none of these apps yet, so it gives no number."),
      h("ul", {}, r.per.map((p) => h("li", {}, p.known ? `${p.app} (${p.category}): about ${p.score} out of 100, ${levelOf(p.score)}.` : `${p.app}: not a kind of app Haq knows yet, so no number.`))),
      r.sets.union.length ? h("p", { class: "small" }, `What any of your apps may use (the number is how many of your apps): ${r.sets.union.map((x) => `${x} (${r.sets.weight[x].apps.length})`).join(", ")}. What every one of them may use: ${r.sets.intersection.join(", ") || "nothing in common"}.`) : null,
      ...r.traces.map((t) => h("div", { class: "trace" }, h("h3", {}, t.label), t.routes.length ? null : h("p", {}, h("strong", {}, t.verdict)),
        ...t.routes.map((rt) => h("div", { class: "card rule l2 route" }, h("p", {}, h("strong", {}, "How it reached " + rt.place), h("span", { class: "pill" }, rt.strength)), h("p", {}, rt.how), h("p", { class: "small" }, h("strong", {}, "Check it yourself: "), rt.check), rt.stop ? h("p", { class: "small" }, h("strong", {}, "To stop it: "), rt.stop) : null)),
        t.kind === "search" && !t.routes.length ? h("p", { class: "note" }, "Tap the places where the ad showed up, above, and Haq explains the route to each one.") : null,
        t.apps.length ? h("p", {}, "Most likely among your apps: " + t.apps.map((a) => a.app).join(", ") + ".") : null,
        t.routes.length ? h("p", {}, t.verdict) : null,
        h("p", { class: "small" }, "Z to A: Haq starts at the end, the ad you saw (Z), and walks back to the start, the data that was collected (A). At each step it checks what your apps can supply against what the step needs. Tap a step to see why it fits or not."),
        h("div", { class: "tracesteps" }, t.steps.map((s, i) => h("details", { class: "tstep m-" + s.mark.replace(/ /g, "-") }, h("summary", {}, h("b", {}, String(i + 1)), h("span", {}, s.name), h("span", { class: "pill" }, s.mark)), h("p", { class: "small" }, s.plain + "."), h("p", {}, s.why)))),
        h("ul", {}, t.others.map((o) => h("li", {}, "Also possible: " + o))))),
      h("div", { class: "row" }, h("button", { class: "btn alt", type: "button", id: "habitscopy", on: { click: async () => { try { await navigator.clipboard.writeText(habitsText(r)); toast("Copied. It stays on your device until you paste it."); } catch { toast("Could not copy. Select the text and copy it."); } } } }, "Copy this estimate")),
      h("p", { class: "small" }, "Nothing here is saved or sent. Closing or clearing the page removes it. It is added to your proof bundle only when you make one.")));
  };
  const add = h("input", { type: "text", id: "habitsadd", "aria-label": "Add an app by name", autocomplete: "off", maxlength: "60", placeholder: "Not listed? Type its name" });
  const addBtn = h("button", { class: "btn alt", type: "button", id: "habitsaddgo", on: { click: () => {
    const t = typedApp(add.value); if (!t) return; const m = matchApp(t);
    if (m && !m.exact) { msg.textContent = `Added ${m.name}. (You typed ${t}.)`; if (!has(m.name)) H.apps.push({ name: m.name, freq: "weekly" }); }
    else if (m) { if (!has(m.name)) H.apps.push({ name: m.name, freq: "weekly" }); msg.textContent = ""; }
    else { if (!has(t)) H.apps.push({ name: t, freq: "weekly" }); msg.textContent = `Haq does not know ${t} yet. It is listed, but it gets no number.`; }
    add.value = ""; draw(); } } }, "Add");
  const draw = () => { drawChips(); drawList(); drawNoticed(); drawOut(); };
  put(v, h("div", { class: "card" }, h("h2", {}, "Apps and habits"), h("p", {}, "Pick the apps you use, then tell Haq about an ad that seemed to know too much. Haq works back from the ad, step by step, to how it could have reached you, and tells you how to check and how to stop it. It reads nothing from your device: it uses only what you tell it."),
    h("p", { class: "small" }, HABITS_NOTE), h("h3", {}, "1. Your apps"), picker, h("div", { class: "row" }, add, addBtn), msg, h("h3", {}, "2. How often"), list, h("h3", {}, "3. Have you noticed this?"), noticed,
    h("h3", {}, "4. Personalised ads"), h("div", { class: "field" }, h("label", { for: "habitsads" }, "Are personalised ads (the advertising ID) on in your device's settings?"), adsel)), out,
    h("div", { class: "navrow" }, h("button", { class: "btn alt", type: "button", on: { click: () => setTab("report") } }, "Back to the full check"), h("button", { class: "btn", type: "button", id: "habitsnext", on: { click: () => setTab("proof") } }, "Next: keep it or send it")));
  draw();
}

// ---------- is Haq clean ----------
async function renderClean() {
  const v = $("v-clean"); v.replaceChildren();
  const log = counter.log(); const pr = pageRequests(performance, location.origin);
  const mine = log.filter((l) => l.same), away = log.filter((l) => !l.same);
  put(v, h("div", { class: "card" }, h("h2", {}, ico("shieldcheck"), "What this page sent"),
    h("p", { class: "big" }, away.length ? `${away.length} requests went to other sites.` : "Nothing went to any other site."),
    away.length ? h("ul", {}, away.map((l) => h("li", {}, `${l.kind}: ${l.target}`))) : null,
    h("p", { class: "small" }, `Requests this page made while you used it: ${mine.length}. These go only to Haq's own site (for example the picture reader files) and carry none of your data.`),
    mine.length ? h("details", {}, h("summary", {}, "List Haq's own file requests"), h("ul", {}, mine.map((l) => h("li", {}, `${l.kind}: ${l.target}`)))) : null,
    h("p", { class: "small" }, `Files this page loaded when it opened: ${pr.total}. From other sites: ${pr.other.length}${pr.other.length ? " (" + pr.other.join(", ") + ")" : ""}.`),
    h("p", { class: "small" }, "This shows what this page did. It cannot see inside your device or the host that serves the page, and Haq has no server that stores your data."),
    h("div", { class: "row" }, h("button", { class: "btn", type: "button", id: "rematch", on: { click: () => { setTab("report"); try { window.scrollTo({ top: 0 }); } catch {} } } }, "Back to the full check"))));
  const inv = await inventory(window);
  const out = h("div", { class: "card" }, h("h2", {}, "What Haq keeps on this device"),
    h("ul", {}, h("li", {}, `Saved settings and summary: ${inv.local.length ? inv.local.join(", ") : "none"}`), h("li", {}, `Offline copies of the page: ${inv.caches.length ? inv.caches.join(", ") : "none"}`), h("li", {}, `Databases: ${inv.databases.length ? inv.databases.join(", ") : "none"}`), h("li", {}, `Background workers: ${inv.workers}`)),
    inv.notes.map((n) => h("p", { class: "small" }, n)),
    h("button", { class: "btn", type: "button", on: { click: async () => { if (!confirm("Erase everything Haq keeps on this device? Haq will not work offline until you open it again.")) return; const r = await wipe(window); toast(`Erased: ${r.local} saved items, ${r.caches} offline copies, ${r.databases} databases, ${r.workers} workers.`); state.prev = null; renderClean(); } } }, "Erase all Haq data on this device"),
    h("p", { class: "small" }, "The report you add is never saved. It is dropped when you close the page."));
  put(v, out);
  put(v, h("div", { class: "card" }, h("h2", {}, "Data other services hold about you"), h("p", {}, "These are the official places to see or delete data held by big services. Open them yourself; Haq does not log in anywhere."),
    h("ul", {}, h("li", {}, "Google: myactivity.google.com (delete activity, set auto-delete)."), h("li", {}, "Apple: privacy.apple.com (copy, correct or delete your data)."), h("li", {}, "Android: Settings > Privacy > Ads > Delete advertising ID (names vary)."), h("li", {}, "California: the state's DROP page lets residents ask data brokers to delete data.")), h("p", { class: "small" }, "Last checked 12 Dec 2026. Menus change; use the Settings search.")));
}

// ---------- the two-minute tab: check, then the law and the letter ----------
// The law and the next step appear only when something you answered applies, and they name what they are for.
function bundleCard(findings = []) {
  const law = state.law || "dpdp", au = authorityFor(law), c = lawFor("access", "data", law);
  return h("div", { class: "card pop", id: "bundle" }, h("h2", {}, ico("scale"), "Your law and your next step"),
    h("p", {}, h("strong", {}, LAW_NAMES[law]), `. This is the law Haq reads your answers under, for ${COUNTRIES[state.country] || "your country"}.`),
    findings.length ? h("p", { class: "small" }, "It applies because of: " + findings.map((f) => f.text).join("; ")) : null,
    h("ol", { class: "steps" }, c.route.map((t) => h("li", {}, t))),
    h("p", {}, "If the company does not help: ", h("a", { href: au.url, target: "_blank", rel: "noopener noreferrer" }, au.name), ". The link opens only if you tap it."),
    h("div", { class: "row" },
      h("button", { class: "btn", type: "button", id: "quickletter", on: { click: () => { state.proof.law = law; state.proof.withPhone = !!state.report; setTab("proof"); fill($("buildhead"), h("div", { class: "row" }, h("button", { class: "btn alt", type: "button", id: "backsteps", on: { click: () => setTab("quick") } }, "Back to my quick check result"))); } } }, "Write the letter"),
      h("button", { class: "btn alt", type: "button", id: "quickfull", on: { click: () => setTab("report") } }, "Do the full check and build a report")));
}
function renderQuick() {
  const v = $("v-quick"), host = h("div", { id: "bundlehost" }), proof = h("div", { class: "card", id: "quickbundle" }), more = h("details", { class: "card acc", id: "quickmore" });
  const { box, past } = appsCard((sc, done, end) => {
    host.hidden = proof.hidden = !end || !done; more.hidden = !end;
    fill(host, sc.fixes.length || sc.combos.length ? bundleCard([...sc.combos.map((x) => x.text.split(".")[0]), ...sc.fixes.slice(0, 3).map((f) => f.text)].slice(0, 4).map((text) => ({ text }))) : h("p", { class: "small", id: "bundlewait" }, "Nothing risky so far, so no law step is needed."));
    fill(proof, h("h2", {}, ico("file"), "Keep a copy"), h("p", {}, "Your answers, the score, what to fix and a letter that cites the law, in one PDF. It is made on this device and nothing is sent."), bundleButtons("qk"));
  });
  fill(more, h("summary", {}, h("span", {}, "Go deeper: which app used what, and when")), h("ul", {}, past.map((t) => h("li", {}, t))),
    h("div", { class: "row" }, guessOs() === "ios" ? h("button", { class: "btn alt", type: "button", on: { click: () => { state.os = "ios"; store.set("haq-phone-os", "ios"); buildScan(); setTab("scan"); } } }, "Add my App Privacy Report") : null, h("button", { class: "btn alt", type: "button", on: { click: () => setTab("ledger") } }, "Who did it, app by app"), h("button", { class: "btn", type: "button", on: { click: () => setTab("report") } }, "Do the full check (10 minutes)")),
    settingsEvidenceCard("q"));
  fill(v, box, host, proof, more);
}
// ---------- feedback for Know your data (its own cohort): device, what you used, what you thought, and questions about this feature ----------
const FEEDBACK_URL = "https://feedback.abhisek-goswami.com/?product=know";
{ const a = document.getElementById("fbtracker"); if (a) a.href = FEEDBACK_URL; }
const FB_DEVICES = ["iPhone", "iPad", "Android phone", "Android tablet", "Mac", "Windows PC", "Other"], FB_BROWSERS = ["Safari", "Chrome", "Firefox", "Edge", "Samsung Internet", "Other"];
function renderFeedback() {
  fill($("feedback"), h("div", { class: "card", id: "fbcard" }, h("h2", { id: "fb-h" }, ico("chat"), "Tell us what you think"), h("p", {}, "Feedback goes to the feedback tracker. Pick \"Know your data\" as the product, and say which device and browser you used. The tracker fills groups of 20 by itself."),
    h("div", { class: "row" }, h("a", { class: "btn alt", id: "fbopen", href: FEEDBACK_URL, target: "_blank", rel: "noopener noreferrer", referrerpolicy: "no-referrer" }, "Open the feedback tracker"))));
}

// ---------- questions people ask ----------
const FAQ = [
  ["Does Haq send my data anywhere?", "No. Everything is read and matched on this device. The counter at the top shows requests that left this site; a letter leaves only through your own email or share app, and only if you send it."],
  ["Why can't Haq just look at my apps?", "A web page is not allowed to see your other apps. Your device keeps its own privacy record, so Haq shows you where it is, and you add it (a file, a screenshot, a PDF, or the words you see)."],
  ["What is the score?", "A rough estimate from what you told Haq and what it matched. It starts at 100 and goes down: about 6 points for each serious match and 2 for a lesser one, a little more for heavy use, and a few for each law rule. Normal use, like a browser using the camera on a call, costs nothing. It is not a security certificate, and a match is a reason to ask, not proof."],
  ["How is \"how much you are tracked\" worked out?", "It is a separate scale where more means more tracked. It adds four parts: clues that can recognise this device (up to 40), sensors any page can read without asking (up to 24), tracker companies in what you added (up to 24) and access that is unusual for the kind of app (up to 12). The card shows every part, so you can see why."],
  ["Does a match mean a company broke the law?", "No. Haq shows what the law says and what you can ask. Only the company's answer, a regulator or a court can decide that. This is information, not legal advice."],
  ["How are screenshots and PDFs read?", "On this device. Pictures are read by a reader bundled with the page (about 7 MB, loaded only when you add a picture, so the first read is slower). A PDF with simple text is read directly; if a PDF gives nothing, add a screenshot or paste the words."],
  ["Which countries does it cover?", "India, the EU (Germany), the UK, Brazil and California. For any other country you choose which of these laws to read your results under."],
  ["How do I clear everything?", "The last step, All clear, shows what Haq keeps and has a button to erase it. Closing the page also drops the report you added."],
];
function renderFaq() {
  fill($("faq"), h("div", { class: "card" }, h("h2", { id: "faq-h" }, ico("help"), "Questions people ask"), FAQ.map(([q, a]) => h("details", {}, h("summary", {}, q), h("p", {}, a)))));
}

// ---------- start ----------
if ("serviceWorker" in navigator) {
  const had = !!navigator.serviceWorker.controller; let reloaded = false;
  navigator.serviceWorker.register("sw.js").catch(() => {});
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (had && !reloaded && !state.report && !state.rep && !state.busy && !state.log.length && Date.now() - bootAt < 4000) { reloaded = true; location.reload(); } });
}
buildScan(); renderTips(); renderWords(); renderFaq(); renderFeedback(); renderReset(); $("tabs").hidden = !state.country; $("gate").classList.toggle("set", !!state.country); gateSections(); $("lawfield").hidden = state.country !== "GLOBAL"; $("lawpick").value = state.law || "dpdp"; setTab("quick");

// ---------- tips ----------
// ---------- Did you know: facts from your real check, Haq's own guesses (labelled), and the tips with sources ----------
const KNOW_SENSORS = ["clipboard", "accessibility", "overlay", "notif", "sms", "contacts", "bluetooth", "wifi", "screen", "unknown"];
function knowFacts() {
  const out = [], D = state.data, rep = state.rep;
  if (rep) { const sm = summary(rep.items, rep.sensors), u = uniqueness(rep.items); out.push({ tag: "From your real check", title: "What any page can read here", plain: `This browser let any page read ${sm.silent.length} things without asking, and ${sm.asks.length} sensors ask you first.` }, { tag: "From your real check", title: "How recognisable this device is", plain: u.text }); }
  for (const a of D.apps.slice(0, 10)) { const c = categoryOf(a); if (c) out.push({ tag: "Haq's own guess", title: `${a} is a ${c.label} app`, plain: c.usual.length ? `Apps of this kind usually need ${c.usual.join(", ")} while you use them.` : "Apps of this kind do not usually need any sensor all the time." }); }
  for (const id of KNOW_SENSORS) if (whyFor(id)) out.push({ tag: "Haq's own wording", title: `Why apps use ${id === "notif" ? "notification access" : id === "unknown" ? "install-other-apps" : id}`, plain: whyFor(id) });
  const t = regionTips(state.country); for (const x of [...t.region, ...t.universal]) out.push({ tag: kindLabel[x.kind], title: x.title, plain: x.plain, source: x.source });
  return out;
}
function renderKnow() {
  const v = $("v-know"); v.replaceChildren(); let i = 0, auto = !calm(), facts = knowFacts();
  const card = h("div", { class: "card", id: "kcard", "aria-live": "polite" }), count = h("p", { class: "small", id: "kcount" });
  const show = (n) => { facts = knowFacts(); if (!facts.length) { fill(card, h("p", {}, "No facts yet.")); return; } i = (n + facts.length) % facts.length; const f = facts[i];
    fill(card, h("p", { class: "tag" }, f.tag), h("h2", {}, "Did you know? " + f.title), h("p", { class: "big" }, f.plain), f.source ? h("p", { class: "small" }, "Source: ", h("a", { href: f.source.url, target: "_blank", rel: "noopener noreferrer" }, f.source.label), ". It opens only if you tap it.") : null); count.textContent = `${i + 1} of ${facts.length}`; };
  const pause = () => { auto = false; };
  put(v, h("div", { class: "card" }, h("h2", {}, "Did you know"), h("p", {}, "Facts that change with what Haq found on this device and the apps you picked. Tap Next, or let them move by themselves."), card, count,
    h("div", { class: "row" }, h("button", { class: "btn alt", type: "button", id: "kprev", on: { click: () => { pause(); show(i - 1); } } }, "Previous"), h("button", { class: "btn", type: "button", id: "knext", on: { click: () => { pause(); show(i + 1); } } }, "Next"),
      h("button", { class: "btn alt", type: "button", id: "kmix", on: { click: () => { pause(); show(Math.floor(Math.random() * Math.max(1, facts.length))); } } }, "Surprise me"))));
  show(0); card.addEventListener("mouseenter", pause); card.addEventListener("focusin", pause);
  state.knowT = setInterval(() => { if (auto && !document.hidden) show(i + 1); }, 9000);
}
function renderTips() {
  const v = $("tipsdash"); v.replaceChildren(); const D = state.data, out = h("div", { id: "tipsout" });
  const tip = (t) => h("details", { class: "tip" }, h("summary", {}, t.title), h("p", {}, t.plain),
    h("p", { class: "small" }, h("span", { class: "tag" }, kindLabel[t.kind]), " ", t.source ? h("span", {}, "Source: ", h("a", { href: t.source.url, rel: "noopener noreferrer", target: "_blank" }, t.source.label), " (opens only if you tap it)") : "No outside source."));
  const upd = h("div", { id: "updatebox" });
  const drawUpd = () => {
    upd.replaceChildren();
    if (state.listsAsk) put(upd, h("div", { class: "note", id: "updateask" }, h("p", {}, h("strong", {}, "Before you allow")), h("ul", {}, h("li", {}, "Haq asks its own website, the same site as this page, for its newest lists."), h("li", {}, "It sends nothing about you or your device."), h("li", {}, "The answer stays in this page's memory only. It is gone when you close or reload the tab, or tap Clear. Haq asks again each visit."), h("li", {}, "Nothing is saved on your device.")),
      h("div", { class: "row" }, h("button", { class: "btn", type: "button", id: "updateallow", on: { click: doUpdate } }, "Allow, once"), h("button", { class: "btn alt", type: "button", on: { click: () => { state.listsAsk = false; drawUpd(); } } }, "Not now"))));
    else put(upd, h("div", { class: "row" }, h("button", { class: "btn alt", type: "button", id: "updatebtn", on: { click: () => { state.listsAsk = true; drawUpd(); } } }, state.lists ? "Update again" : "Update Haq's lists")));
    if (state.listsMsg) put(upd, h("p", { class: "small", id: "updatemsg", role: "status" }, state.listsMsg));
  };
  const doUpdate = async () => {
    state.listsAsk = false; state.listsMsg = "Asking Haq's own site…"; drawUpd();
    try {
      logIt("Asked Haq's own site for the newest lists (you chose this)");
      const r = await fetch(new URL(LISTS_FILE, location.href), { method: "GET", cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer", redirect: "error" });
      if (!r.ok) throw new Error("status");
      const v = validateLists(await r.text()); if (!v) throw new Error("shape");
      state.lists = v; state.listsMsg = `Lists updated (dated ${v.updated || "unknown"}): ${v.tips.length} extra tips, ${Object.values(v.apps).flat().length} app names, ${v.trackers.length} tracker words. Held in memory only.`;
    } catch { state.listsMsg = "Could not update. Nothing changed, and Haq's own lists still work."; }
    drawUpd(); draw();
  };
  const draw = () => { const T = regionTips(D.country), extra = (state.lists ? state.lists.tips : []).filter((t) => !t.country || t.country === D.country); fill(out, h("h3", {}, "Anywhere in the world"), ...T.universal.map(tip), ...extra.filter((t) => !t.country).map(tip),
    h("h3", {}, T.regionName ? "Phone calls in " + T.regionName : "Phone calls in your country"), h("p", { class: "small" }, T.regionNote), ...T.region.map(tip), ...extra.filter((t) => t.country).map(tip), extra.length ? h("p", { class: "small" }, "Tips marked from an update came from Haq's list file in this visit; each shows its source.") : null); };
  put(v, h("div", { class: "card" }, h("h2", { id: "tips-h" }, ico("bulb"), "Tips"), h("p", {}, D.country ? "Short notes you can check yourself, with your country's call-number notes. Each says where it comes from. The links open only if you tap them." : "Short notes you can check yourself. Choose your country above to add its call-number notes. Each says where it comes from. The links open only if you tap them."), out, h("h3", {}, "Newest lists"), h("p", { class: "small" }, "Haq works fully on its own. If you like, it can ask its own website for newer lists. You decide each time."), upd,
    h("p", { class: "small" }, `Tips list dated ${TIPS_VERSION}. Information, not legal advice. What a device does depends on its apps and settings, so Haq's findings are worded "reported as per your device's data".`)));
  drawUpd(); draw();
}

// ---------- plain words ----------
function renderWords() {
  const v = $("v-words"); v.replaceChildren(); const out = h("div", { id: "wordsout" });
  const ta = h("textarea", { "aria-label": "Text from an app's privacy notice", spellcheck: "false", placeholder: "Paste a few sentences from an app's privacy notice here…" });
  const run = () => { out.replaceChildren(); const hits = decode(ta.value); if (!ta.value.trim()) return; if (!hits.length) { put(out, h("p", {}, "Haq found none of the phrases it knows. That does not mean the notice is clear; read it all.")); return; }
    for (const t of hits) put(out, h("div", { class: "note" }, h("p", {}, h("strong", {}, `"${t.found}"`)), h("p", {}, t.means), h("p", { class: "small" }, "You may ask: " + t.ask))); };
  ta.addEventListener("input", run);
  const box = h("details", { class: "card", id: "wordsbox" }, h("summary", {}, ico("book"), "Plain words: what privacy notices really mean"));
  put(box, h("div", { class: "card" }, h("h2", {}, "What the words can mean"), h("p", {}, "Privacy notices often use soft words for things like profiling and ad measurement. Paste some text and Haq points out phrases it knows, and what to ask. It reads on this device only."), ta, h("div", { class: "row" }, h("label", { class: "btn alt", for: "noticefile" }, "Add a picture of the notice"), h("input", { type: "file", id: "noticefile", class: "visually", on: { change: async (e) => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; const r = await readPicture(f); ta.value = r.text; toast(r.note); run(); } } })), ocrSwitch(), out,
    h("p", { class: "small" }, "A plain-language reading, not legal advice. What a phrase means depends on the whole notice.")),
    h("div", { class: "card" }, h("h2", {}, "All the phrases Haq knows"), TERMS.map((t) => h("details", {}, h("summary", {}, t.phrase), h("p", {}, t.means), h("p", { class: "small" }, "You may ask: " + t.ask))),
      h("h3", {}, "Attribution, in one line"), h("p", {}, "Attribution links something you did to an ad or to you. When it happens without a clear choice from you, ask the app which identifiers it uses and on what basis. The letter in the full check has that question ready.")));
  put(v, box);
}

// ---------- terminal stats ----------
const TERM_OPEN = {
  mac: ["Press the Command key and the Space bar together.", "Type: Terminal", "Press Enter. A window with text opens. This is where you paste."],
  win: ["Press the Windows key on your keyboard.", "Type: PowerShell", "Press Enter. A window with text opens. This is where you paste. Do not choose \"Run as administrator\"."],
};
function renderTerm() {
  const v = $("v-term"); v.replaceChildren(); if (termOff) { termOff(); termOff = null; }
  const st = state.term2 || (state.term2 = { step: 1, i: 0 });
  const go = (n) => { st.step = n; renderTerm(); window.scrollTo({ top: 0 }); };
  const head = (n, t) => h("div", { class: "card" }, h("p", { class: "small" }, `Deeper check, step ${n - 1} of 3`), h("h2", {}, t));
  const safe = h("details", { class: "note", open: st.step <= 2 }, h("summary", {}, "Is this safe?"), h("p", {}, "Yes, if you only use the box Haq gives you. Haq never runs anything. Every command here only reads: it cannot change, install, delete or send anything. The result stays on this page and is dropped when you close it."), h("p", {}, h("strong", {}, "Never paste a command someone else sent you. "), "Scammers use that trick. Only paste what you copied from this page."));
  if (state.os !== "mac" && state.os !== "win") { put(v, h("div", { class: "card" }, h("h2", {}, "Deeper check"), h("p", {}, "The deeper check is for Mac and Windows computers, where you can type a command. Your device has its own report instead: add it in the evidence step.")), h("div", { class: "row" }, h("button", { class: "btn", type: "button", on: { click: () => setTab("report") } }, "Back to the full check"))); return; }
  if (st.step === 1) st.step = 2; // the device is already chosen
  const cmds = COMMANDS[state.os] || []; const c = cmds[st.i] || cmds[0];
  if (!c) { go(1); return; }
  if (st.step === 2) {
    put(v, head(2, "Open the place where you type"), h("div", { class: "card" }, h("h3", {}, "What this is for"), h("p", {}, "A web page cannot look inside your computer, and Haq does not want to. So you do the looking: you copy one short line from Haq, paste it in a window on your computer, and it lists which apps may use your camera, microphone, location and other private things."), h("p", {}, h("strong", {}, "It only reads. Nothing is changed, installed, deleted or sent."), " You then copy what appeared and paste it back here, and Haq explains it in plain words. If you would rather not, tap Back: the check works without it.")), h("div", { class: "card" }, h("ol", { class: "steps" }, ...TERM_OPEN[state.os].filter(Boolean).map((t) => h("li", {}, t)))),
      h("div", { class: "row" }, h("button", { class: "btn alt", type: "button", on: { click: () => setTab("report") } }, "Back"), h("button", { class: "btn", type: "button", on: { click: () => go(3) } }, "It is open")), safe);
    return;
  }
  if (st.step === 3) {
    st.done = st.done || new Set();
    const total = 4, bar = h("div", { class: "progress" }, h("i", {})), cnt = h("span", { class: "small" }, "");
    const upd = () => { bar.firstChild.style.setProperty("--w", (st.done.size / total) * 100 + "%"); cnt.textContent = `${st.done.size} of ${total} done`; goBtn.className = "btn" + (st.done.size >= 3 ? " pop" : " alt"); };
    const copyBtn = h("button", { class: "btn", type: "button" }, st.copied ? "Copied ✓ (tap to copy again)" : "1. Copy the command");
    const copy = async () => { try { await navigator.clipboard.writeText(c.cmd); } catch { toast("Select the grey box and copy it yourself."); } st.copied = true; st.done.add(0); copyBtn.textContent = "Copied ✓ (tap to copy again)"; chk[0].checked = true; upd(); toast("Copied. Now go to the other window."); };
    copyBtn.addEventListener("click", copy);
    const labels = ["Copied the command", "Pasted it in the window I opened", "Pressed Enter and waited a few seconds", "Selected everything that appeared and copied it"];
    const chk = labels.map((t, i) => h("input", { type: "checkbox", checked: st.done.has(i), on: { change: (e) => { e.target.checked ? st.done.add(i) : st.done.delete(i); upd(); } } }));
    const goBtn = h("button", { class: "btn alt", type: "button", on: { click: () => go(4) } }, "Next: paste the result");
    if (termOff) termOff();
    const back = () => { if (document.visibilityState === "visible" && st.copied && st.done.size < total) toast("Welcome back. Tick what you did, then tap Next."); };
    document.addEventListener("visibilitychange", back); termOff = () => document.removeEventListener("visibilitychange", back);
    put(v, head(3, "Copy, paste, press Enter"), h("div", { class: "card" }, h("p", {}, h("strong", {}, c.title)), h("p", {}, "What happens: " + c.does), h("p", { class: "small" }, "Where to paste: " + c.where),
      h("pre", { class: "cmd", tabindex: "0" }, c.cmd), copyBtn, bar, cnt,
      h("ul", { class: "steps nolist" }, labels.map((t, i) => h("li", {}, h("label", { class: "sw" }, chk[i], t))))),
      cmds.length > 1 ? h("div", { class: "row" }, h("button", { class: "btn alt", type: "button", on: { click: () => { st.i = (st.i + 1) % cmds.length; st.done = new Set(); st.copied = false; renderTerm(); } } }, "Show another check")) : null,
      h("div", { class: "row" }, h("button", { class: "btn alt", type: "button", on: { click: () => go(2) } }, "Back"), goBtn), safe);
    upd();
    return;
  }
  if (termOff) { termOff(); termOff = null; }
  const ta = h("textarea", { "aria-label": "Paste the result here", spellcheck: "false", placeholder: "Paste the result here (or tap the big button)" }), out = h("div", { id: "termout" });
  const status = h("p", { class: "big", id: "termstatus", "aria-live": "polite" }, "Waiting. Paste what appeared after you pressed Enter.");
  let timer = null;
  const read = (text) => { const d = diagnose(text); status.textContent = d.msg; status.className = "big pop verdict-" + (d.state === "ok" ? "normal" : d.state === "empty" ? "" : "unknown"); out.replaceChildren(); if (d.state === "ok") showTerm(out, d.result); };
  const feed = (t) => { ta.value = t; read(t); };
  ta.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(() => read(ta.value), 250); });
  const pasteBtn = h("button", { class: "btn", type: "button", id: "termpaste", on: { click: async () => { try { const t = await navigator.clipboard.readText(); if (!t.trim()) { toast("Nothing is copied yet."); return; } feed(t); } catch { ta.focus(); toast("Your browser kept the clipboard private. Press and hold in the box, then tap Paste."); } } } }, "Paste what I copied");
  const file = h("input", { type: "file", id: "termfile", class: "visually" });
  const fromFile = async (f) => { if (!f) return; if (f.size > 80 * 1024 * 1024) { toast("That file is too large."); return; } feed(await f.text()); };
  file.addEventListener("change", () => fromFile(file.files[0]));
  const card = h("div", { class: "card" }, pasteBtn, " ", h("label", { class: "btn alt", for: "termfile" }, "Use a saved file"), file, " ", status, ta, out);
  card.addEventListener("dragover", (e) => { e.preventDefault(); card.classList.add("dropping"); }); card.addEventListener("dragleave", () => card.classList.remove("dropping"));
  card.addEventListener("drop", (e) => { e.preventDefault(); card.classList.remove("dropping"); fromFile(e.dataTransfer.files[0]); });
  put(v, head(4, "Paste the result"), card, h("div", { class: "navrow" }, h("button", { class: "btn alt", type: "button", on: { click: () => go(3) } }, "Back"), h("button", { class: "btn", type: "button", id: "termnext", on: { click: () => setTab("report") } }, "Back to the full check")),
    h("p", { class: "small" }, "A snapshot of this moment. Haq shows connection addresses as numbers and does not guess whose they are."));
}
// The deeper check's result. It starts with what it means in plain words, then lists the programs; the numbers come last.
const WHY_LEVEL = { normal: "Nothing unusual. It uses the ordinary connections almost every app uses.", check: "Worth a look, because of how it connects (see below). It is fine if you set this up yourself or know why the program needs it.", unknown: "Haq does not know this kind of connection. That is not a warning by itself. Make sure you know what this program is." };
function showTerm(out, r) {
  if (r.kind === "conn") {
    const worst = (p) => { const l = [...p.ports, ...p.listen].map((x) => portInfo(x).level); return l.includes("check") ? "check" : l.includes("unknown") ? "unknown" : "normal"; };
    const rows = r.processes.filter((p) => p.conns || p.listen.length).map((p) => ({ ...p, level: worst(p) }));
    if (!rows.length) { state.deep = null; put(out, h("div", { class: "card pop", id: "termplain" }, h("p", { class: "eyebrow" }, "In plain words"), h("h2", {}, "Haq found no connections in what you pasted"), h("p", {}, "The text has the right headings but no programs under them. That usually means the copy stopped early. Run the line again, select everything it prints, and paste it all."))); return; }
    state.deep = { when: new Date(), n: rows.length, total: r.total, check: rows.filter((p) => p.level === "check").map((p) => p.name), unknown: rows.filter((p) => p.level === "unknown").map((p) => p.name), rows: rows.map((p) => `${p.name}: ${levelWord(p.level)}, talks to ${p.external} place${p.external === 1 ? "" : "s"}` + (programInfo(p.name) ? `. ${programInfo(p.name)}` : "")) };
    let pick = "all";
    const count = (l) => rows.filter((p) => p.level === l).length, names = (l) => rows.filter((p) => p.level === l).map((p) => p.name).slice(0, 6).join(", ");
    const listBox = h("div", {}), chips = h("div", { class: "chips", role: "group", "aria-label": "Filter programs" });
    const draw = () => {
      fill(chips, ...[["all", `All programs (${rows.length})`], ["check", `Worth a look (${count("check")})`], ["unknown", `Not in the list (${count("unknown")})`], ["normal", `Normal (${count("normal")})`]].map(([k, t]) => h("button", { type: "button", "aria-pressed": pick === k, on: { click: () => { pick = k; draw(); } } }, t)));
      const shown = rows.filter((p) => pick === "all" || p.level === pick);
      fill(listBox, ...(shown.length ? shown.map((p) => h("details", { class: "card" },
        h("summary", {}, h("strong", {}, p.name), ` talks to ${p.external} place${p.external === 1 ? "" : "s"} `, h("span", { class: "pill verdict-" + p.level }, levelWord(p.level))),
        h("p", {}, h("strong", {}, "What this means: "), (programInfo(p.name) ? programInfo(p.name) + " " : "") + WHY_LEVEL[p.level]),
        p.ports.length ? h("div", {}, h("p", {}, h("strong", {}, "How it connects:")), h("ul", {}, p.ports.map((x) => { const i = portInfo(x); return h("li", {}, h("strong", {}, i.label + ": "), i.plain); }))) : null,
        p.listen.length ? h("div", {}, h("p", {}, h("strong", {}, "It also accepts connections from other devices:")), h("ul", {}, p.listen.map((x) => { const i = portInfo(x); return h("li", {}, h("strong", {}, i.label + ": "), i.plain); }))) : null,
        p.sample.length ? h("p", { class: "small" }, "Example addresses it talks to (numbers only): " + p.sample.join(", ")) : null,
        p.external >= 15 ? h("p", { class: "note" }, "This program talks to many places at once. Browsers do. For anything else, ask why.") : null,
        lawBlock("tracker", p.name, null))) : [h("p", { class: "small" }, "Nothing here.")]));
    };
    const nc = count("check"), nu = count("unknown");
    put(out, h("div", { class: "card pop", id: "termplain" }, h("p", { class: "eyebrow" }, "In plain words"),
      h("h2", {}, nc ? `${nc} program${nc === 1 ? "" : "s"} worth a look, the rest look normal` : nu ? "Nothing worrying. A few programs Haq does not know" : "Nothing unusual here"),
      h("p", {}, `Right now ${rows.length} program${rows.length === 1 ? " is" : "s are"} talking to the internet from this computer. That is normal: every open app talks to its own company's computers, to load pages, check for mail or sync files.`),
      h("ul", {}, h("li", {}, h("strong", {}, `${count("normal")} look normal. `), "You do not need to do anything about them."),
        nc ? h("li", {}, h("strong", {}, `${nc} worth a look: ${names("check")}. `), "They connect in a way that can let someone reach this computer or read what passes, such as screen sharing, remote login, file sharing or a website with no lock.") : null,
        nu ? h("li", {}, h("strong", {}, `${nu} Haq does not know: ${names("unknown")}. `), "They use a connection that is not on Haq's short list. That alone means nothing.") : null),
      h("h3", {}, "What to do"),
      h("ol", { class: "steps" }, ...(nc || nu ? [h("li", {}, "Open each program marked Worth a look below and read what it means."), h("li", {}, "If you know the program and why it does that (you switched on screen sharing, or it is your own backup tool), leave it."), h("li", {}, "If you do not recognise the name, search for it. If you still do not know it, close it or remove it, or ask someone you trust.")] : [h("li", {}, "Nothing. Run this check again whenever you install something new.")])),
      h("p", { class: "small" }, `This shows which programs are connected (${r.total} connections in all), not what they are saying. It is a snapshot of this moment and it is not a virus scan.`),
      h("details", {}, h("summary", {}, "What is a \"door\" (port)?"), h("p", {}, PORT_IDEA))), h("p", { class: "small" }, "Tap a program to open it. Tap a button to filter."), chips, listBox);
    draw();
    if (r.listening.length) put(out, h("details", {}, h("summary", {}, `${r.listening.length} programs accept connections from other devices`), h("ul", {}, r.listening.slice(0, 20).map((l) => { const i = portInfo(l.port); return h("li", {}, `${l.name}: ${i.label}. ${i.plain}`); })), h("p", { class: "small" }, "Some programs do this on purpose, such as music apps finding speakers. Ask yourself if you know why each one needs to.")));
  } else if (r.kind === "adapters") {
    const top = [...r.rows].sort((a, b) => b.rx + b.tx - a.rx - a.tx)[0];
    put(out, h("div", { class: "card pop", id: "termplain" }, h("p", { class: "eyebrow" }, "In plain words"), h("h2", {}, "How much data went in and out of this computer"),
      h("p", {}, "Each row is one way this computer connects, such as Wi-Fi or a cable. Received is what came in (pages, video, downloads). Sent is what went out (uploads, backups, calls)." + (top ? ` Most of it went through ${top.name}: ${fmtBytes(top.rx)} in, ${fmtBytes(top.tx)} out.` : "")),
      h("p", {}, h("strong", {}, "What to look for: "), "Received is usually much larger than Sent. A very large Sent number, when you have not been uploading, backing up or on video calls, is worth asking about. Run the other check to see which programs are connected.")),
      h("table", {}, h("thead", {}, h("tr", {}, ["Connection", "Received", "Sent"].map((x) => h("th", {}, x)))), h("tbody", {}, r.rows.map((a) => h("tr", {}, h("td", {}, a.name), h("td", {}, fmtBytes(a.rx)), h("td", {}, fmtBytes(a.tx)))))), h("p", { class: "small" }, "Totals since the computer started, per connection, not per app."));
  }
}
// ---------- Who did it: the usage ledger ----------
function ledgerCard(r) {
  const goes = r.goes === null ? h("p", {}, NO_GOES)
    : r.goes.length ? h("ul", {}, r.goes.slice(0, 8).map((g) => h("li", {}, h("strong", {}, g.company || "Unnamed addresses"), g.company ? ` (${g.role})` : " (only a number; Haq cannot name them)", " ", g.tracker ? h("span", { class: "pill" }, "flagged as tracking") : null, h("div", { class: "small" }, g.domains.slice(0, 3).join(", ")))))
      : h("p", {}, "No other company is shown for this app in the report.");
  const shared = r.goes && r.goes.some((g) => g.tracker);
  return h("div", { class: "card pop ledger" },
    h("p", {}, h("strong", {}, r.who), " used your ", h("strong", {}, r.what.toLowerCase()), r.night >= 2 ? h("span", { class: "pill" }, "at night") : null, r.bg ? h("span", { class: "pill" }, "while closed") : null),
    h("p", { class: "small" }, "When: " + r.when + "."),
    h("p", {}, h("strong", {}, "Where it might go:")), goes, r.goes !== null ? h("p", { class: "small" }, GOES_NOTE) : null,
    h("p", {}, h("strong", {}, "You can ask:")), lawBlock(r.kind, r.what.toLowerCase(), { id: r.appId }), shared ? lawBlock("shared", r.who, { id: r.appId }) : null);
}
function renderLedger() {
  const v = $("v-ledger"); v.replaceChildren();
  if (!state.report) {
    put(v, h("div", { class: "card" }, h("h2", {}, "Who did it, and where might it go?"), h("p", {}, "For each time an app used your camera, microphone, location, contacts or photos, Haq lists who did it, what, when, which companies the same app talked to, and what you can ask. It is built from your device's own record, on this device."),
      h("div", { class: "row" }, h("button", { class: "btn", type: "button", on: { click: () => { state.os = "ios"; store.set("haq-phone-os", "ios"); buildScan(); setTab("scan"); } } }, "iPhone: add my App Privacy Report"), h("button", { class: "btn alt", type: "button", on: { click: () => setTab("quick") } }, "Android: my apps check")),
      h("p", { class: "small" }, "On Android, the device keeps this record itself: Settings, Privacy, Privacy dashboard. My report shows where.")), nextRow("Back to the full check", "report", "ledgernext"));
    return;
  }
  const rows = rowsFromReport(state.report); let pick = "all";
  const night = rows.filter((r) => r.night >= 2).length, cos = new Set(rows.flatMap((r) => (r.goes || []).filter((g) => g.company).map((g) => g.company)));
  const chips = h("div", { class: "chips", role: "group", "aria-label": "Filter" }), list = h("div", {});
  const draw = () => {
    const f = [["all", `All (${rows.length})`], ["night", `At night (${night})`], ...[...new Set(rows.map((r) => r.cat))].map((c) => [c, CAT_LABEL[c] || c])];
    fill(chips, ...f.map(([k, t]) => h("button", { type: "button", "aria-pressed": pick === k, on: { click: () => { pick = k; draw(); } } }, t)));
    const shown = rows.filter((r) => pick === "all" || (pick === "night" ? r.night >= 2 : r.cat === pick));
    fill(list, ...(shown.length ? shown.map(ledgerCard) : [h("p", { class: "small" }, "Nothing here.")]));
  };
  put(v, h("div", { class: "card" }, h("h2", {}, `${rows.length} uses by ${new Set(rows.map((r) => r.appId)).size} apps`),
    h("p", {}, `${night} of them at night. ${cos.size} named ${cos.size === 1 ? "company" : "companies"} appear alongside these apps. Tap a filter, then open the law card on any line.`),
    h("div", { class: "row" }, h("button", { class: "btn alt", type: "button", id: "ledgercopy", on: { click: async () => { try { await navigator.clipboard.writeText(ledgerText(rows)); toast("Copied. It stays on your device until you paste it."); } catch { toast("Your browser did not allow copying."); } } } }, "Copy this list as text"))), chips, list);
  draw();
  put(v, nextRow("Back to the full check", "report", "ledgernext"));
}

// ---------- Right now: live, interactive ----------
function stopLive() { clearInterval(liveTimer); liveTimer = null; for (const f of liveStop) f(); liveStop = []; if (motionOff) motionOff(); motionOff = null; }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const calm = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } };
async function renderLive() {
  stopLive();
  const root = $("v-live"); root.replaceChildren();
  const bar = h("div", { class: "livebar", "aria-live": "polite" }), hero = h("div", { class: "card" }), answers = h("div", { class: "card q3" }), tracker = h("div", {}), tools = h("div", { class: "card" }), list = h("div", {}), fixes = h("div", { class: "card" });
  const match = h("div", { class: "card", id: "livematch", "aria-live": "polite" });
  const feed = h("div", { class: "card", id: "livefeed", "aria-live": "polite" }), events = [];
  // Live activity: what this page sees happen, as it happens. A web page cannot read your system's own logs, so this is the page's own view.
  const drawFeed = () => fill(feed, h("h2", {}, ico("clock"), "Live activity"), h("p", { class: "small" }, "Each line appears the moment this page sees the change. It is kept in this page's memory only."),
    h("ul", { class: "log" }, events.length ? events.map((e) => h("li", {}, `${e.t.toLocaleTimeString("en-GB")}  ${e.text}`)) : [h("li", {}, "Waiting for something to change. Turn the screen, switch the network, open another tab and come back.")]));
  const note = (text) => { events.unshift({ t: new Date(), text }); if (events.length > 40) events.length = 40; logIt(text); drawFeed(); };
  put(root, bar, hero, match, feed, answers, tracker, tools, list, fixes, nextRow("Back to the full check", "report", "livenext"));
  let prev = {}, last = 0, items = [], scanning = false, sens = state.rep ? state.rep.sensors : [];
  // Live matching: every time something this page can see changes, the findings are matched to your law again and the tips are redrawn.
  const drawMatch = (changed = []) => {
    const title = h("h2", {}, ico("scale"), "Live: matched to your law");
    if (!items.length) { fill(match, title, h("p", {}, "Scan first. After that this updates by itself when something on your device changes. It is a guess from what this page can see, not proof.")); return; }
    const rules = matchRules(items, sens, []), c = checklist(items);
    fill(match, title, h("p", { class: "small" }, `Updated ${new Date().toLocaleTimeString("en-GB")}. ${AS_REPORTED} Sensors tried: ${sens.length ? sens.filter((x) => x.state === "read").length + " read without asking, " + sens.filter((x) => x.state === "asks").length + " ask first, " + sens.filter((x) => x.state === "missing" || x.state === "silent").length + " not available here" : "none yet (tap Scan my device now)"}.`),
      changed.length ? h("p", { class: "note" }, "Changed just now: " + items.filter((x) => changed.includes(x.id)).map((x) => `${x.label} (${x.value})`).join(", ")) : null,
      ...(rules.length ? rules.map((r) => h("div", { class: "card rule l" + r.level }, h("p", {}, h("strong", {}, r.title)), h("p", { class: "small" }, r.found), lawBlock(r.kind, r.what, null))) : [h("p", {}, "Nothing matched a rule right now.")]),
      h("h3", {}, "Tips right now"), ...(c.fixes.length ? c.fixes.slice(0, 4).map((f) => h("p", {}, h("strong", {}, f.label + ": "), f.fix)) : [h("p", {}, "Nothing to change that this page can see.")]));
  };
  const sum = h("div", {}), prog = h("ul", { class: "log" }), pbar = h("div", { class: "progress" }, h("i", {}));
  const scanBtn = h("button", { class: "btn", type: "button", id: "scanbtn" }, "Scan my device now");
  put(hero, h("h2", {}, "Scan my device"), h("p", {}, "A website can read these things about your device without asking you. Tap the button and watch it happen."), h("div", { class: "row" }, scanBtn), pbar, prog, sum);
  pbar.hidden = true;
  const setBar = () => {
    const c = items.length ? checklist(items) : null, tone = !c ? "" : c.high >= 3 ? "bad" : c.high || c.medium >= 4 ? "warn" : "ok";
    bar.className = "livebar " + tone;
    fill(bar, h("span", { class: "dot" }), h("div", { class: "grow" }, h("b", {}, c ? `${c.high} strong ${c.high === 1 ? "clue" : "clues"}, ${c.medium} medium` : "Not scanned yet"), h("div", { class: "small" }, last ? `Live. Last scan ${Math.max(0, Math.round((Date.now() - last) / 1000))} s ago. Nothing is sent anywhere.` : "Tap Scan.")), h("span", { class: "small" }, `${counter.count()} requests sent`));
  };
  const drawAnswers = () => {
    const open = state.q3 || "", c = checklist(items), law = lawFor("exposure", "", state.law || "dpdp");
    const qs = [["where", "Where is my data?"], ["what", "What is taken, and by whom?"], ["law", "Can I legally ask?"]];
    const go = (t, f) => h("button", { class: "btn alt", type: "button", on: { click: f } }, t);
    const panels = {
      where: [h("p", {}, h("strong", {}, "On this page: nowhere. "), `It was read here and stayed here. This page has sent ${counter.count()} requests since you opened it.`), go("See the list of requests", () => setTab("clean")), go("Who did what with my data?", () => setTab("ledger")),
        h("p", {}, h("strong", {}, "Your apps are different. "), "A web page cannot see where an app sends your data. These can:"),
        h("div", { class: "row" }, go("iPhone: read the App Privacy Report", () => { state.os = "ios"; store.set("haq-phone-os", "ios"); buildScan(); setTab("scan"); }), go("Android or computer: Deeper check", () => setTab("term")))],
      what: [h("p", {}, h("strong", {}, "What: "), items.length ? `any site can read ${items.length} things about this device without asking you. ${c.high} are strong clues and ${c.medium} are medium.` : "Run the scan first."),
        h("p", {}, h("strong", {}, "By whom: "), "every site you open, and the advertising and statistics companies running inside it. This page cannot name them, because it cannot watch other sites."),
        h("p", {}, h("strong", {}, "Your apps: "), "this page cannot see what they take. The Deeper check can."),
        h("div", { class: "row" }, go(state.trackerOpen ? "Hide the tracker's note" : "Show what a tracker would write about me", () => { state.trackerOpen = !state.trackerOpen; drawTracker(); drawAnswers(); }), go("Check my apps", () => setTab("term")), go("Who did what with my data?", () => setTab("ledger")))],
      law: [h("p", {}, h("strong", {}, "Yes. You can ask, and you can ask in writing.")), h("p", {}, h("strong", {}, "The question to ask: "), law.question), h("p", {}, law.route[0]),
        lawBlock("exposure", "", null), h("div", { class: "row" }, go("Write the letter", () => { state.proof.law = state.law || "dpdp"; state.proof.withPhone = true; setTab("proof"); }))],
    };
    fill(answers, h("h2", {}, "Your three questions"), h("div", { class: "grid" }, qs.map(([id, t], i) => h("button", { class: "tile", type: "button", "aria-pressed": open === id, on: { click: () => { state.q3 = open === id ? "" : id; drawAnswers(); } } }, `${i + 1}. ${t}`))), open ? h("div", { class: "pop" }, ...panels[open]) : h("p", { class: "small" }, "Tap a question."));
  };
  const drawTracker = () => {
    if (!state.trackerOpen || !items.length) { tracker.replaceChildren(); return; }
    const t = trackerProfile(items);
    fill(tracker, h("div", { class: "card pop" }, h("h2", {}, "If a tracker wrote a note about you"), h("ul", {}, t.lines.map((l) => h("li", {}, l))), h("p", { class: "small" }, t.closing)));
  };
  const paint = (its) => {
    items = its; const u = uniqueness(its), c = checklist(its);
    const changedIds = its.filter((x) => prev[x.id] !== undefined && prev[x.id] !== x.value).map((x) => x.id);
    for (const id of changedIds) { const x = its.find((y) => y.id === id); note(`${x.label}: ${prev[id]} to ${x.value}`); }
    fill(sum, h("p", { class: "big" }, u.text), h("p", { class: "small" }, `About ${u.bits} bits from ${u.seen} clues (a rough guess, not a measurement). Change a setting, then scan again: the numbers move.`),
      h("p", {}, `${c.high} can be read at a high level, ${c.medium} at a medium level.`));
    fill(list, ...its.map((x) => h("details", { class: "card lv-" + levelName(x.level) + (changedIds.includes(x.id) ? " flash" : "") },
      h("summary", {}, h("strong", {}, x.label + ": "), x.value, " ", h("span", { class: "pill" }, levelName(x.level))),
      h("p", {}, x.why), x.fix ? h("p", {}, h("strong", {}, "To change it: "), x.fix) : null)));
    fill(fixes, h("h3", {}, "Worth changing, biggest first"), ...(c.fixes.length ? c.fixes.map((f) => h("p", {}, h("strong", {}, f.label + " (" + f.level + "): "), f.fix)) : [h("p", {}, "Nothing high or medium that you can change here.")]));
    prev = Object.fromEntries(its.map((x) => [x.id, x.value])); last = Date.now(); setBar(); drawAnswers(); drawTracker(); drawMatch(changedIds);
  };
  const refresh = async () => { if (scanning) return; try { paint(await snapshot(window)); } catch (e) { fill(sum, h("p", { class: "note" }, "The scan hit a problem: " + ((e && e.message) || "unknown") + ". Tap Scan again.")); } };
  const scan = async () => {
    if (scanning) return; scanning = true; scanBtn.disabled = true; scanBtn.textContent = "Scanning…"; prog.replaceChildren(); pbar.hidden = false;
    try {
      const its = await snapshot(window); try { sens = await runSensors(window); } catch {}
      for (let i = 0; i < its.length; i++) { const x = its[i]; put(prog, h("li", {}, `${x.label}: ${x.value} [${levelName(x.level)}]`)); pbar.firstChild.style.setProperty("--w", Math.round(((i + 1) / its.length) * 100) + "%"); if (!calm()) await sleep(70); }
      scanning = false; paint(its); fill(prog, h("li", {}, `Done. ${its.length} things read in this browser. Nothing left your device.`));
    } catch (e) { scanning = false; fill(sum, h("p", { class: "note" }, "The scan hit a problem: " + ((e && e.message) || "unknown") + ". Tap Scan again.")); }
    pbar.hidden = true; scanBtn.disabled = false; scanBtn.textContent = "Scan again";
  };
  scanBtn.addEventListener("click", scan); drawMatch(); drawFeed(); note("Live view started. Watching for changes.");
  // live: redraw quietly when anything the page can see changes
  const refreshAll = async () => { try { sens = await runSensors(window); } catch {} await refresh(); };
  const say = (t, ev, label) => {
    if (label) return label;
    if (ev === "visibilitychange") return document.visibilityState === "visible" ? "You came back to this page" : "This page went to the background";
    if (ev === "change" && t === navigator.connection) return `Connection changed: ${t.effectiveType || "?"}, about ${t.downlink ?? "?"} Mb/s`;
    return { online: "The network came back", offline: "The network went away", resize: `The window changed size: ${innerWidth} by ${innerHeight}`, orientationchange: "The screen was turned", levelchange: "The battery level changed", chargingchange: "The charger was plugged in or out" }[ev] || ev;
  };
  const on = (t, ev, fn = refresh, label = "") => { const h2 = (e) => { note(say(t, ev, typeof label === "function" ? label(t) : label)); return fn(e); }; t && t.addEventListener && t.addEventListener(ev, h2); liveStop.push(() => t && t.removeEventListener && t.removeEventListener(ev, h2)); };
  on(window, "online"); on(window, "offline"); on(window, "resize"); on(window, "orientationchange"); on(document, "visibilitychange", refreshAll); on(navigator.connection, "change");
  try { const mq = matchMedia("(prefers-color-scheme: dark)"); on(mq, "change"); } catch {}
  for (const name of ["geolocation", "camera", "microphone", "notifications"]) navigator.permissions?.query({ name }).then((p) => on(p, "change", refreshAll, (q) => `Permission for ${name} is now: ${q.state}`)).catch(() => {});
  navigator.getBattery?.().then((b) => { for (const ev of ["levelchange", "chargingchange"]) on(b, ev); }).catch(() => {});
  liveTimer = setInterval(() => { setBar(); if (!scanning && Date.now() - last > 4500) refresh(); }, 1000);
  refreshAll();
  // interactive tests
  const motionOut = h("div", { class: "bar", "aria-live": "polite" }), motionTxt = h("p", { class: "small" }, "Tap, then shake or tilt your device.");
  const loc = h("p", { class: "small" }, "Tap to see what a site learns if you allow location. Nothing is kept.");
  put(tools, h("h3", {}, "Try it"), h("p", { class: "small" }, "Why these buttons? Phones keep the motion sensor and location shut until you tap. They show what a page could read if you allowed it, and nothing is sent or kept."),
    h("div", { class: "row" },
      h("button", { class: "btn", type: "button", on: { click: async () => {
        if (motionOff) { motionOff(); motionOff = null; return; }
        try { if (typeof DeviceMotionEvent !== "undefined" && DeviceMotionEvent.requestPermission) { const r = await DeviceMotionEvent.requestPermission(); if (r !== "granted") { motionTxt.textContent = "You said no. A site cannot read motion now."; return; } } } catch { motionTxt.textContent = "This browser would not ask."; return; }
        if (typeof DeviceMotionEvent === "undefined") { motionTxt.textContent = "No motion sensor here (a laptop, usually)."; return; }
        const tr = motionTracker(); let got = false;
        const fn = (e) => { const a = e.accelerationIncludingGravity || e.acceleration; if (!a) return; got = true; const m = tr.push(a.x || 0, a.y || 0, a.z || 0), st = tr.stats();
          motionOut.style.setProperty("--w", Math.min(100, Math.round((m / 25) * 100)) + "%"); motionTxt.textContent = `Strength ${st.now}, peak ${st.peak} (m/s²). A site can read this ${"ontouchstart" in window ? "while the page is open" : "too"}. ${st.still ? "You look still." : "You are moving."}`; };
        window.addEventListener("devicemotion", fn); motionOff = () => { window.removeEventListener("devicemotion", fn); motionTxt.textContent = "Stopped."; };
        setTimeout(() => { if (!got) motionTxt.textContent = "No readings came. This device has no motion sensor, or it is blocked."; }, 2000);
      } } }, "Try the motion sensor (shake or tilt)"),
      h("button", { class: "btn alt", type: "button", on: { click: () => { if (!navigator.geolocation) { loc.textContent = "No location here."; return; } loc.textContent = "Asking…";
        navigator.geolocation.getCurrentPosition((p) => { loc.textContent = `A site would learn you are within ${Math.round(p.coords.accuracy)} m of ${p.coords.latitude.toFixed(3)}, ${p.coords.longitude.toFixed(3)}${p.coords.speed != null ? ", moving at " + Math.round(p.coords.speed * 3.6) + " km/h" : ""}. Not kept. Reset it in the browser's site settings.`; refresh(); },
          (e) => { loc.textContent = e.code === 1 ? "Blocked. A site cannot learn where you are." : "Could not get a position."; refresh(); }, { timeout: 8000, maximumAge: 0 }); } } }, "Try location")),
    motionOut, motionTxt, loc);
  setBar(); drawAnswers();
  await scan();
}

// Welcome screen: shown when the page opens (nothing is stored to remember it); it removes itself, and Skip closes it at once.
(() => { const w = document.getElementById("welcome"); if (!w) return; const close = () => w.remove();
  document.getElementById("welcomeskip")?.addEventListener("click", close); w.addEventListener("animationend", (e) => { if (e.animationName === "wout") close(); }); })();
