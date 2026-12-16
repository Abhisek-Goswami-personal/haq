// Check tab: compliance map. Pick industries and regions; Haq lists laws and
// standards that may apply, each with its official source, and a security
// checklist to tick and download. Runs on the device; ticks stay on this phone.
import { COUNTRIES, EU_STATES, checklistFor, clockFor, clockIcs, clockItems, homesFor, mapFor, mapMarkdown, noticePacksFor, notesFor, regionOf, regionsFor, whyFor } from "./map-engine.js";
import { loadPack } from "./common.js";
import { addDictionary, t } from "./i18n.js";
import { readBusiness } from "./describe.js";
import { describePanel, tx } from "./describe-ui.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const KEY = "haq.map.ticks";
let pack;

const store = {
  get() { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } },
  set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode: ticks last for this visit */ } },
};
const chosen = (name) => [...document.querySelectorAll(`input[name="${name}"]:checked`)].map((i) => i.value);
const AWARE = "haq.map.aware", FILED = "haq.map.filed";
// Reports marked as filed, for this visit only and for this "found out" time.
const filed = {
  get(v) { try { const f = JSON.parse(sessionStorage.getItem(FILED) || "{}"); return f.aware === v ? f.done || [] : []; } catch { return []; } },
  set(v, done) { try { sessionStorage.setItem(FILED, JSON.stringify({ aware: v, done })); } catch { /* private mode */ } },
};
const rowKey = (r) => `${r.id}-${r.order}`;
const FUTURE = "That time is in the future. Choose when you found out, or tap Just now.";
const FUTURE_T = { hi: { [FUTURE]: "यह समय भविष्य का है। वह समय चुनें जब आपको पता चला, या अभी-अभी दबाएँ।" }, bn: { [FUTURE]: "এই সময়টি ভবিষ্যতের। কখন জানতে পেরেছেন সেই সময় বেছে নিন, অথবা এইমাত্র চাপুন।" }, es: { [FUTURE]: "Esa hora está en el futuro. Elige cuándo te enteraste o toca Ahora mismo." }, fr: { [FUTURE]: "Cette heure est dans le futur. Choisissez quand vous l'avez appris, ou touchez À l'instant." }, de: { [FUTURE]: "Diese Zeit liegt in der Zukunft. Wähle, wann du davon erfahren hast, oder tippe auf Gerade eben." }, mr: { [FUTURE]: "ती वेळ भविष्यातील आहे. तुम्हाला कधी कळले ते निवडा, किंवा 'आत्ताच' टॅप करा." }, ur: { [FUTURE]: "یہ وقت مستقبل کا ہے۔ چنیں کہ آپ کو کب پتا چلا، یا ابھی ابھی پر ٹیپ کریں۔" }, te: { [FUTURE]: "ఆ సమయం భవిష్యత్తులో ఉంది. మీకు ఎప్పుడు తెలిసిందో ఎంచుకోండి, లేదా ఇప్పుడే ట్యాప్ చేయండి." }, ta: { [FUTURE]: "அந்த நேரம் எதிர்காலத்தில் உள்ளது. உங்களுக்கு எப்போது தெரிந்தது என்று தேர்ந்தெடுங்கள், அல்லது \"இப்போதுதான்\" என்பதைத் தட்டுங்கள்." }, ml: { [FUTURE]: "ആ സമയം ഭാവിയിലാണ്. നിങ്ങൾ എപ്പോഴാണ് അറിഞ്ഞതെന്ന് തിരഞ്ഞെടുക്കുക, അല്ലെങ്കിൽ ഇപ്പോൾ ടാപ്പ് ചെയ്യുക." }, kn: { [FUTURE]: "ಆ ಸಮಯ ಭವಿಷ್ಯದಲ್ಲಿದೆ. ನಿಮಗೆ ಯಾವಾಗ ತಿಳಿಯಿತು ಎಂದು ಆರಿಸಿ, ಅಥವಾ ಈಗಷ್ಟೇ ಟ್ಯಾಪ್ ಮಾಡಿ." } };
const localInput = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60e3).toISOString().slice(0, 16);
const when = (d) => d.toLocaleString(document.documentElement.lang || undefined, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", numberingSystem: "latn", hourCycle: "h23" });
// Time units and the full stop in each language, so "6 h 20 min" is not left in English.
const UNIT = { hi: { d: "दिन", h: "घंटे", min: "मिनट", ".": "।" }, bn: { d: "দিন", h: "ঘণ্টা", min: "মিনিট", ".": "।" }, mr: { d: "दिवस", h: "तास", min: "मिनिटे" }, ta: { d: "நாள்", h: "மணி நேரம்", min: "நிமிடம்" }, te: { d: "రోజులు", h: "గంటలు", min: "నిమిషాలు" }, kn: { d: "ದಿನ", h: "ಗಂಟೆ", min: "ನಿಮಿಷ" }, ml: { d: "ദിവസം", h: "മണിക്കൂർ", min: "മിനിറ്റ്" }, ur: { d: "دن", h: "گھنٹے", min: "منٹ", ".": "۔" }, fr: { d: "j" }, de: { d: "T.", h: "Std.", min: "Min." } };
const unit = (s) => { const u = UNIT[document.documentElement.lang] || {}; return String(s).replace(/(\d+) (d|h|min)(?![a-z])/g, (m, n, k) => `${n} ${u[k] || k}`); };
function left(ms) {
  const m = Math.round(Math.abs(ms) / 60e3), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60;
  const span = unit(d ? `${d} d${h ? ` ${h} h` : ""}` : h ? `${h} h${mm ? ` ${mm} min` : ""}` : `${mm} min`); // a zero part is left out
  return ms >= 0 ? t("{t} left", pack.i18n).replace("{t}", span) : t("Overdue by {t}", pack.i18n).replace("{t}", span);
}
const STATUS = { "in-force": "In force", phased: "Coming in stages", proposed: "Proposed, not final" };

async function init() {
  if (!$("map")) return;
  pack = await loadPack("packs/map/world.json");
  addDictionary(pack.i18n);
  $("m-ind").innerHTML = pack.industries.map((i) => `<label class="chip"><input type="checkbox" name="m-ind" value="${esc(i.id)}"> ${esc(i.label)}</label>`).join("");
  $("m-cli").innerHTML = `<label class="chip"><input type="checkbox" name="m-cli" value="same" checked> <span>Only my region</span></label>` +
    pack.regions.map((r) => `<label class="chip"><input type="checkbox" name="m-cli" value="${esc(r.id)}"> ${esc(r.label)}</label>`).join("") +
    `<label class="chip"><input type="checkbox" name="m-cli" value="all"> <span>All of these</span></label>`;
  initReg();
  $("m-cli").addEventListener("change", (e) => { pickClients(e.target); changed(); });
  syncClients();
  $("m-ind").addEventListener("change", () => !$("m-results").hidden && run(false));
  $("m-run").addEventListener("click", () => run(true));
  // Sample businesses: one company serving its own country, one with clients
  // abroad, one global. Each sets the link, so it can be shared as well.
  $("m-example")?.addEventListener("change", (e) => {
    const v = e.target.value;
    if (!v) return;
    if (location.hash.slice(1) === v) fromLink(); else location.hash = v;
  });
  $("m-dl").addEventListener("click", download);
  $("go-dl").addEventListener("click", download);
  $("go-rules").addEventListener("click", () => { setView("map"); if (chosen("m-ind").length) run(true); else { $("map").scrollIntoView({ behavior: "smooth", block: "start" }); $("m-ind").querySelector("input")?.focus({ preventScroll: true }); } });
  $("m-print").addEventListener("click", () => { document.body.classList.add("print-map"); print(); });
  addEventListener("afterprint", () => document.body.classList.remove("print-map"));
  $("m-check").addEventListener("change", (e) => {
    if (!e.target.matches("input[data-tick]")) return;
    const ticks = new Set(store.get());
    e.target.checked ? ticks.add(e.target.dataset.tick) : ticks.delete(e.target.dataset.tick);
    store.set([...ticks]);
    count();
  });
  document.addEventListener("haq:lang", () => { regRender(); scope(); clock(); if (!$("m-results").hidden) run(false); });
  // Reporting clock: the time is kept for this visit only.
  try { const a = sessionStorage.getItem(AWARE); if (a) $("m-aware").value = a; } catch { /* private mode */ }
  $("m-aware").addEventListener("input", () => { try { sessionStorage.setItem(AWARE, $("m-aware").value); } catch { /* fine */ } clock(); });
  // The date picker offers no time after now.
  $("m-aware").addEventListener("focus", () => { $("m-aware").max = localInput(new Date()); });
  $("m-now").addEventListener("click", () => { $("m-aware").value = localInput(new Date()); $("m-aware").dispatchEvent(new Event("input")); });
  $("m-clock-list").addEventListener("click", (e) => {
    if (e.target.closest("#m-ics")) ics();
    const c = e.target.closest("[data-copy]");
    if (c) { const ta = c.parentElement.querySelector("textarea"); ta.select(); (navigator.clipboard ? navigator.clipboard.writeText(ta.value) : Promise.reject()).catch(() => document.execCommand("copy")).finally(() => { c.textContent = t("Copied"); setTimeout(() => (c.textContent = t("Copy")), 2000); }); }
  });
  $("m-clock-list").addEventListener("change", (e) => {
    const box = e.target.closest("input[data-filed]"); if (!box) return;
    const v = $("m-aware").value, done = new Set(filed.get(v));
    if (box.checked) done.add(box.dataset.filed); else done.delete(box.dataset.filed);
    filed.set(v, [...done]); clock();
    const again = document.querySelector(`input[data-filed="${CSS.escape(box.dataset.filed)}"]`); if (again) again.focus();
  });
  setInterval(() => $("m-aware").value && clock(), 30e3);
  laws();
  $("law-q")?.addEventListener("input", laws);
  document.addEventListener("haq:lang", laws);
  $("m-cli").addEventListener("change", clock);
  $("m-ind").addEventListener("change", clock);
  clock();
  views();
  fromLink();
  addEventListener("hashchange", fromLink);
  // "Describe your business in a sentence": Haq picks the industry and regions; the person checks them.
  const label = (list, id) => t(list.find((x) => x.id === id)?.label || id, pack.i18n);
  describePanel($("m-describe"), {
    title: "Describe your business in a sentence",
    hint: "Optional. For example: “Fintech app in India with EU users.” Haq picks the industry and regions for you to check.",
    empty: "Nothing recognised yet. Try your industry and where your customers are.",
    button: "Show the laws for this",
    read: readBusiness,
    render: (f) => ({ chips: [
      ...f.industry.map((id) => `${tx("Industry")}: ${label(pack.industries, id)}`),
      ...f.home.map((id) => `${tx("Based in")}: ${label(pack.regions, id)}`),
      ...f.clients.map((id) => `${tx("Customers in")}: ${label(pack.regions, id)}`),
    ] }),
    apply: (f) => {
      const h = `map&industry=${f.industry.join(",")}&home=${f.home.join(",")}&clients=${f.clients.join(",")}`;
      if (location.hash.slice(1) === h) fromLink(); else location.hash = h;
    },
  });
}

// Where the business is registered (ISO country codes). Asked at the top of
// the page, never guessed, and kept on this device. A sample business from a
// link shows instead for this visit, without replacing the person's own.
const REG = "haq.reg";
// Only known country codes are ever kept or shown.
const known = (c) => c === "EU" || COUNTRIES.includes(c);
const reg = {
  own() { try { return (JSON.parse(localStorage.getItem(REG) || "[]") || []).filter(known); } catch { return []; } },
  save(v) { try { localStorage.setItem(REG, JSON.stringify(v)); } catch { /* private mode: kept for this visit */ } mem = v; },
};
let mem = null, sample = null, open = false;
const countries = () => sample || mem || (mem = reg.own());
const homes = () => homesFor(countries());
const country = (c) => { try { return new Intl.DisplayNames([document.documentElement.lang || "en", "en"], { type: "region" }).of(c) || c; } catch { return c; } };
const countryNames = (list = countries()) => list.map(country).join(", ");
// Client regions other than the company's own; an empty list means "only my region".
const clients = () => chosen("m-cli").filter((c) => !["same", "all", ...homes()].includes(c));

function initReg() {
  open = !countries().length;
  $("reg-sel").addEventListener("change", (e) => {
    const c = e.target.value; if (!c) return;
    sample = null;
    const now = countries();
    if (!now.includes(c)) setReg([...now, c]);
    e.target.value = "";
  });
  $("reg-list").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-del]"); if (!b) return;
    setReg(countries().filter((c) => c !== b.dataset.del));
    $("reg-sel").focus();
  });
  $("reg-ok").addEventListener("click", () => { open = false; regRender(); $("reg-bar").querySelector("button")?.focus(); });
  $("reg-bar").addEventListener("click", (e) => {
    if (e.target.closest("#reg-change")) { open = true; regRender(); $("reg-sel").focus(); }
    if (e.target.closest("#reg-back")) { sample = null; open = !countries().length; regRender(); regApplied(false); }
  });
  $("m-clock-for").addEventListener("click", (e) => { const q = e.target.closest("[data-quick]"); if (!q) return; sample = null; open = false; setReg([q.dataset.quick]); $("m-now").focus({ preventScroll: true }); });
  document.addEventListener("click", (e) => { if (e.target.closest("[data-reg]")) { e.preventDefault(); open = true; document.querySelector("main").classList.add("reg-open"); regRender(); $("reg").scrollIntoView({ block: "start" }); $("reg-sel").focus(); } });
  regRender();
  regApplied(true);
}
function setReg(list) {
  list = list.filter(known);
  reg.save(list);
  regRender();
  regApplied(true);
}
// Draws the question, the chosen countries and the "Registered in" line.
function regRender() {
  const list = countries(), lang = document.documentElement.lang || "en";
  const sel = $("reg-sel"), opt = (c) => `<option value="${esc(c)}"${list.includes(c) ? " disabled" : ""}>${esc(country(c))}</option>`;
  const cmp = (a, b) => { try { return country(a).localeCompare(country(b), lang); } catch { return country(a).localeCompare(country(b)); } };
  const eu = [...EU_STATES].sort(cmp);
  sel.innerHTML = `<option value="">${esc(t("Choose a country…"))}</option>${["IN", "GB", "US"].map(opt).join("")}<optgroup label="${esc(t("European Union", pack.i18n))}">${eu.map(opt).join("")}</optgroup>`;
  $("reg-list").innerHTML = list.map((c) => `<li><span class="notranslate">${esc(country(c))}</span><button type="button" data-del="${esc(c)}"><span aria-hidden="true">×</span><span class="sr">${esc(t("Remove"))} ${esc(country(c))}</span></button></li>`).join("");
  $("reg-ok").disabled = !list.length;
  const show = !open && list.length;
  $("reg-pick").hidden = !!show;
  $("reg-bar").hidden = !show;
  $("reg-go").hidden = !show;
  $("reg-bar").innerHTML = show ? (sample
    ? `<span>${esc(t("Sample business"))}</span> · <span>${esc(t("Registered in:"))}</span> <span class="notranslate">${esc(countryNames())}</span> · <button type="button" class="linkish" id="reg-back">${esc(t("Back to my business"))}</button>`
    : `<span>${esc(t("Registered in:"))}</span> <span class="notranslate">${esc(countryNames())}</span> · <button type="button" class="linkish" id="reg-change">${esc(t("Change", pack.i18n))}</button>`) : "";
  const hs = homes(), rname = (id) => t((pack.regions.find((r) => r.id === id) || { label: id }).label, pack.i18n);
  $("m-home").innerHTML = hs.length
    ? `${list.map((c) => `<b class="notranslate">${esc(country(c))}</b>${regionOf(c) === "eu" && c !== "EU" ? ` <span class="reg-tag">${esc(rname("eu"))}</span>` : ""}`).join(", ")} · <a href="#reg" data-reg>${esc(t("Change", pack.i18n))}</a>`
    : `<span>${esc(t("Choose where your business is registered first."))}</span> <a href="#reg" data-reg>${esc(t("Choose a country"))}</a>`;
  regNote();
}
// After a change: the notice check, the clients, the clock and the map follow.
function regApplied(packs) {
  if (packs && !sample && homes().length) {
    const want = noticePacksFor(homes()).packs;
    document.querySelectorAll('input[name="pack"]').forEach((b) => (b.checked = want.includes(b.value)));
  }
  regNote();
  syncClients();
  clock();
  if (!$("m-results").hidden) run(false);
}
// Step 2: why these laws are ticked, and which notice checks are still to come.
function regNote() {
  const box = $("reg-note"); if (!box) return;
  const hs = homes();
  if (!hs.length || sample) { box.hidden = true; box.innerHTML = ""; return; }
  const { packs, planned } = noticePacksFor(hs);
  const lines = [];
  if (packs.length) lines.push(`<p class="muted">${esc(t("Chosen for where your business is registered. You can change it."))}</p>`);
  if (planned.includes("uk")) lines.push(`<p class="check-note">${esc(t("UK: a notice check for the UK GDPR is planned for Haq 2.0. The UK GDPR keeps most of the GDPR's rules, so the GDPR check is a close guide for now."))}</p>`);
  if (planned.includes("us")) lines.push(`<p class="check-note">${esc(t("US: a notice check for US state privacy laws is planned for Haq 2.0. Until then, check against the GDPR or the DPDP Act if you have users in the EU or India."))}</p>`);
  box.innerHTML = lines.join("");
  box.hidden = !lines.length;
}

// "Only my region" and the regions exclude each other; "All of these" ticks every region.
function pickClients(box) {
  const boxes = [...document.querySelectorAll('input[name="m-cli"]')];
  const by = (v) => boxes.find((b) => b.value === v);
  if (box.value === "same" && box.checked) boxes.forEach((b) => (b.checked = b.value === "same"));
  else if (box.value === "all") boxes.forEach((b) => (b.checked = b.value !== "same" && box.checked));
  else if (box.checked) by("same").checked = false;
  syncClients();
}
// The company's own region is always covered, so its client chip is ticked and locked.
function syncClients() {
  const boxes = [...document.querySelectorAll('input[name="m-cli"]')];
  const regs = boxes.filter((b) => !["same", "all"].includes(b.value));
  const hs = homes();
  regs.forEach((b) => { const own = hs.includes(b.value); b.disabled = own; if (own) b.checked = !boxes.find((x) => x.value === "same").checked; b.closest("label").classList.toggle("own", own); });
  const away = regs.filter((b) => !hs.includes(b.value));
  boxes.find((b) => b.value === "all").checked = away.every((b) => b.checked);
  if (!away.some((b) => b.checked)) { boxes.find((b) => b.value === "same").checked = true; regs.forEach((b) => (b.checked = false)); }
  scope();
}
function changed() {
  syncClients();
  if (!$("m-results").hidden) run(false);
}
// One plain line saying what the map covers now.
function scope() {
  const name = (id) => t((pack.regions.find((r) => r.id === id) || { label: id }).label, pack.i18n);
  const away = clients(), hs = homes();
  if (!hs.length) { $("m-scope").textContent = ""; return; }
  $("m-scope").textContent = away.length
    ? `${t("Laws for", pack.i18n)} ${hs.map(name).join(", ")} + ${away.map(name).join(", ")}`
    : `${t("Laws for", pack.i18n)} ${hs.map(name).join(", ")}`;
}

// Links such as compliance.html#map&industry=tech&home=in&clients=eu,uk open a ready map.
// Older links with region=eu,in still work: India (or the first region) is the company's.
function fromLink() {
  const h = new URLSearchParams(location.hash.slice(1));
  if (!h.has("map")) return;
  const ind = (h.get("industry") || "").split(",");
  let hm = (h.get("home") || "").split(",").filter(Boolean), cl = (h.get("clients") || "").split(",").filter(Boolean);
  if (!hm.length && h.get("region")) { const r = h.get("region").split(","); hm = [r.includes("in") ? "in" : r[0]]; cl = r.filter((x) => x !== hm[0]); }
  if (cl.includes("all")) cl = pack.regions.map((r) => r.id);
  // A link names regions (home=in,eu); it shows as a sample business for this
  // visit and leaves the person's own registration as it was.
  const BY = { in: "IN", eu: "EU", uk: "GB", us: "US" };
  const linked = hm.map((x) => BY[x]).filter(Boolean);
  if (linked.length) { sample = linked; open = false; }
  document.querySelectorAll('input[name="m-ind"]').forEach((i) => (i.checked = ind.includes(i.value)));
  document.querySelectorAll('input[name="m-cli"]').forEach((i) => (i.checked = i.value === "same" ? !cl.some((c) => !homes().includes(c)) : cl.includes(i.value)));
  regRender();
  syncClients();
  if (chosen("m-ind").length) run(true);
  else $("map").scrollIntoView({ block: "start" });
}

// One job at a time: breach clock, notice check or map. The links under the title switch between them.
const VIEW = { clock: "breach", reg: "", step1: "notice", step2: "notice", results: "notice", step3: "notice", map: "map", "m-results": "map" };
function setView(v, scroll) {
  const main = document.querySelector("main"); if (!main || !v) return;
  main.dataset.view = v;
  document.querySelectorAll("#views [data-view]").forEach((a) => (a.dataset.view === v ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
  if (scroll) { const top = { breach: "clock", notice: "step1", map: "map" }[v]; $(top)?.scrollIntoView({ block: "start" }); }
}
function views() {
  const fromHash = () => { const h = location.hash.slice(1).split("&")[0]; if (h === "reg") document.querySelector("main").classList.add("reg-open"); return VIEW[h]; };
  const first = fromHash(); setView(first || "breach", !!first); // a link like compliance.html#step1 opens that view and scrolls to it
  if (location.hash === "#reg") $("reg").scrollIntoView({ block: "start" }); // #reg was hidden in the breach view until now
  $("views")?.addEventListener("click", (e) => {
    const a = e.target.closest("[data-view]"); if (!a) return;
    e.preventDefault(); setView(a.dataset.view, true);
    try { history.replaceState(null, "", a.getAttribute("href")); } catch { /* fine */ }
  });
  addEventListener("hashchange", () => setView(fromHash()));
}

function run(scroll) {
  const err = $("m-error"), ind = chosen("m-ind"), hm = homes(), away = clients(), reg = regionsFor(hm, away);
  err.hidden = true;
  if (!hm.length) { err.textContent = t("Choose where your business is registered first."); err.hidden = false; return; }
  if (!ind.length) { err.textContent = t("Choose at least one industry.", pack.i18n); err.hidden = false; return; }
  const r = mapFor(pack, ind, reg);
  const notes = notesFor(pack, hm, away);
  const rlabel = (id) => (pack.regions.find((r) => r.id === id) || { label: id }).label;
  const card = (it) => `<article class="map-item">
    <h4>${esc(it.name)}${it.status !== "in-force" ? ` <span class="status-badge">${esc(STATUS[it.status])}</span>` : ""}${it.kind === "law" ? ` <span class="why-badge ${whyFor(it, hm)}">${esc(whyFor(it, hm) === "home" ? "Where your company is" : "Where your clients are")}</span>` : ""}${hm.length + away.length > 1 ? it.regions.filter((r) => reg.includes(r)).map((r) => ` <span class="reg-tag">${esc(rlabel(r))}</span>`).join("") : ""}</h4>

    <p>${esc(it.what)}</p>
    ${notes.filter((n) => n.item === it.id).map((n) => `<p class="check-note rule-note small">${esc(n.text)} <a href="${esc(n.source)}" target="_blank" rel="noopener noreferrer">${esc("Read the law")}</a></p>`).join("")}
    <p class="muted"><strong>May apply if:</strong> <span>${esc(it.applies)}</span></p>
    ${it.dates ? `<p class="small"><strong>Dates:</strong> <span>${esc(it.dates)}</span></p>` : ""}
    ${it.evidence ? `<p class="needs"><b>${esc("An auditor will ask for:")}</b> <span>${esc(it.evidence)}</span></p>` : ""}
    <p class="meta"><a href="${esc(it.source)}" target="_blank" rel="noopener noreferrer">Official source</a></p>
  </article>`;
  const group = (title, hint, list, id) => `<div class="map-group" id="${id}"><h3>${esc(title)} <span class="pill">${list.length}</span></h3><p class="muted">${esc(hint)}</p>${list.length ? list.map(card).join("") : `<p class="muted">${esc("Nothing listed for this choice yet.")}</p>`}</div>`;
  $("m-list").innerHTML =
    (notes.some((n) => !n.item) ? `<div class="map-notes"><h3>${esc("Why other countries' laws can apply to you")}</h3>${notes.filter((n) => !n.item).map((n) => `<p class="check-note">${esc(n.text)}${n.source ? ` <a href="${esc(n.source)}" target="_blank" rel="noopener noreferrer">${esc("Read the law")}</a>` : ""}</p>`).join("")}</div>` : "") +
    group("Laws that may apply", "Rules you may have to follow. Each depends on your size, data and activities.", r.laws, "m-g-laws") +
    group("Standards customers often ask for", "Voluntary, but often needed to win deals or tenders.", r.standards, "m-g-std");
  $("m-jump").innerHTML = [["m-g-laws", "Laws that may apply"], ["m-g-std", "Standards customers often ask for"], ["m-check-h", "Security checklist for every business"]].map(([id, l]) => `<a class="btn ghost small" href="#${id}">${esc(t(l, pack.i18n))}</a>`).join(" ");
  const ticks = new Set(store.get());
  $("m-check").innerHTML = checklistFor(pack, reg).map((g) => `<fieldset class="map-check"><legend>${esc(g.title)}</legend>${g.items.map(({ x, xi }) => `<label class="check"><input type="checkbox" data-tick="${g.gi}.${xi}"${ticks.has(`${g.gi}.${xi}`) ? " checked" : ""}> <span>${esc(x)}</span></label>`).join("")}</fieldset>`).join("") +
    `<p class="small">Where to watch for vulnerabilities: ${pack.checklist_sources.map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" class="notranslate">${esc(new URL(u).hostname.replace(/^www\./, ""))}</a>`).join(" · ")}</p>`;
  count();
  clock();
  $("m-results").hidden = false;
  if (scroll) { $("m-res-h").scrollIntoView({ behavior: "smooth", block: "start" }); $("m-res-h").focus({ preventScroll: true }); }
}

function clock() {
  const box = $("m-clock-list"), v = $("m-aware").value, ind = chosen("m-ind"), hm = homes(), away = clients();
  if (!hm.length) {
    // In a hurry: one tap here sets where the business is registered, no scrolling.
    const quick = [["IN", country("IN")], ["EU", t("European Union", pack.i18n)], ["GB", country("GB")], ["US", country("US")]];
    $("m-clock-for").innerHTML = `<span class="ck-q">${esc(t("Where is your business registered? Tap one to see your deadlines now:"))}</span>
      <span class="ck-quick">${quick.map(([c, l]) => `<button type="button" class="btn ghost small" data-quick="${esc(c)}"><span class="notranslate">${esc(l)}</span></button>`).join("")}</span>
      <a href="#reg" data-reg>${esc(t("Several, or another EU state"))}</a>`;
    box.innerHTML = ""; return;
  }
  const shown = clockItems(pack, ind, regionsFor(hm, away));
  const name = (id) => t((pack.regions.find((r) => r.id === id) || { label: id }).label, pack.i18n);
  $("m-clock-for").innerHTML = `${esc(t("For a company in {home}", pack.i18n).replace("{home}", hm.map(name).join(", ")))}${away.length ? esc(t(", with clients in {list}", pack.i18n).replace("{list}", away.map(name).join(", "))) : ""}${ind.length ? "" : esc(t(", any industry", pack.i18n))}${(UNIT[document.documentElement.lang] || {})["."] || "."} <a href="#reg" data-reg>${esc(t("Change", pack.i18n))}</a>`;
  if (!v) { box.innerHTML = ""; return; }
  const aware = new Date(v), now = Date.now();
  if (isNaN(aware)) { box.innerHTML = ""; return; }
  // A time in the future can only be a slip: say so instead of counting from it.
  if (aware - now > 60e3) { box.innerHTML = `<p class="callout red" role="status">${esc(t(FUTURE, FUTURE_T))}</p>`; return; }
  const { timed, later } = clockFor(shown, aware);
  const done = new Set(filed.get(v));
  for (const r of timed) r.filed = done.has(rowKey(r));
  const only = (x) => (x.onlyIf ? ` <span class="ck-only">${esc(t("Only if you are in: {list}", pack.i18n).replace("{list}", x.onlyIf.map((l) => t(l, pack.i18n)).join(", ")))}</span>` : "");
  const src = (r) => `<span class="ck-law">${esc(r.law)}</span> · <a href="${esc(r.source)}" target="_blank" rel="noopener noreferrer">${esc(t("Official source", pack.i18n))}</a>`;
  // One stop on the timeline per deadline; every body due then sits under it.
  const tone = (st) => (st.rows.every((x) => x.filed) ? "filed" : st.first.now ? "now" : st.first.due - now < 0 ? "late" : st.first.due - now < 6 * 3600e3 ? "soon" : "ok");
  const stops = [];
  for (const r of timed.filter((x) => !x.notYet)) {
    const key = r.now ? "now" : String(+r.due), last = stops[stops.length - 1];
    if (last && last.key === key) last.rows.push(r); else stops.push({ key, rows: [r], first: r });
  }
  const notYet = timed.filter((x) => x.notYet);
  const tick = (x) => `<label class="ck-filed"><input type="checkbox" data-filed="${esc(rowKey(x))}"${x.filed ? " checked" : ""}> ${esc(t("I've filed this", pack.i18n))}</label>`;
  const stop = (st) => {
    const r = st.first, ms = r.due - now, all = st.rows.every((x) => x.filed);
    const chip = all ? t("Filed", pack.i18n) : r.now ? t("Without delay", pack.i18n) : left(ms);
    return `<li class="ck-row ${tone(st)}">
      <div class="ck-time"><b>${esc(r.now ? t("Now", pack.i18n) : unit(r.span))}</b><span>${esc(when(r.due))}</span><span class="ck-left">${esc(chip)}</span></div>
      <div class="ck-body">${st.rows.map((x) => `<div class="ck-item${x.filed ? " is-filed" : ""}"><p class="ck-to"><b>${esc(t(x.to, pack.i18n))}</b>${only(x)}</p><p>${esc(t(x.do, pack.i18n))}</p><p class="small muted">${src(x)}</p>${tick(x)}${draft(x, aware)}</div>`).join("")}</div></li>`;
  };
  const open = timed.filter((r) => !r.notYet && !r.filed);
  const late = open.filter((r) => !r.now && r.due < now).length;
  const day = open.filter((r) => r.now || (r.due >= now && r.due - now <= 24 * 3600e3)).length;
  const total = timed.filter((r) => !r.notYet).length, nDone = total - open.length;
  const sum = open.length
    ? [late ? t("{n} overdue", pack.i18n).replace("{n}", late) : "", day ? t("{n} due", pack.i18n).replace("{n}", day) : t("nothing else due", pack.i18n), t("{n} of {m} filed", pack.i18n).replace("{n}", nDone).replace("{m}", total)].filter(Boolean).join(" · ")
    : t("All {m} reports filed. Keep the receipts and reference numbers.", pack.i18n).replace("{m}", total);
  const openDrafts = [...box.querySelectorAll(".ck-draft[open]")].map((d) => d.closest(".ck-item")?.querySelector("[data-filed]")?.dataset.filed);
  box.innerHTML = `<p class="ck-sum${open.length ? "" : " all-done"}" role="status">${open.length ? `<b>${esc(t("Next 24 hours", pack.i18n))}:</b> ` : ""}${esc(sum)}</p>
    ${late ? `<p class="callout red"><b>${esc(t("Some deadlines have passed.", pack.i18n))}</b> ${esc(t("Report as soon as you can and say why it is late. Late is better than never.", pack.i18n))}</p>` : ""}
    <ol class="ck-list">${stops.map(stop).join("")}</ol>
    ${notYet.length ? `<p class="ck-notyet small"><b>${esc(t("Starts {d}", pack.i18n).replace("{d}", new Date(notYet[0].notYet).toLocaleDateString(document.documentElement.lang || undefined, { day: "numeric", month: "long", year: "numeric", numberingSystem: "latn" })))}:</b> ${notYet.map((x) => `${esc(t(x.to, pack.i18n))}: ${esc(t(x.do, pack.i18n))}`).join(" ")} <span class="muted">${src(notYet[0])}</span></p>` : ""}
    ${later.length ? `<h4 class="ck-then">${esc(t("Then, when the next clock starts", pack.i18n))}</h4><ul class="ck-later">${later.map((r) => `<li><b>${esc(t(r.after, pack.i18n))}:</b> ${esc(t(r.to, pack.i18n))}.${only(r)} ${esc(t(r.do, pack.i18n))} <span class="small muted">${src(r)}</span></li>`).join("")}</ul>` : ""}
    <div class="row ck-act"><button type="button" class="btn ghost small" id="m-ics">${esc(t("Add to my calendar", pack.i18n))}</button>
    <span class="small muted">${esc(t("Times are in this phone's time zone. Some clocks start at a later step, such as deciding the incident is major; check each law.", pack.i18n))} ${esc(t("Ticks are kept for this visit only.", pack.i18n))}</span></div>`;
  for (const k of openDrafts) { const b = k && box.querySelector(`input[data-filed="${CSS.escape(k)}"]`); b?.closest(".ck-item")?.querySelector(".ck-draft")?.setAttribute("open", ""); }
}

// A notice to fill in, for each authority on the clock. English, because most
// authorities take it; the official form or portal comes first where there is one.
function draftText(x, aware) {
  const at = aware.toISOString().replace("T", " ").slice(0, 16) + " UTC";
  return [`Subject: Notice of a security incident / personal data breach: [your organisation]`, "",
    `To: ${x.to}`, `Under: ${x.law}`, `Official source: ${x.source}`, "",
    `1. Who we are: [organisation name, registration number, address]. Contact: [name, role, email, phone]${/GDPR|DPDP|Data Protection/i.test(x.law) ? "; data protection officer: [name, email]" : ""}.`,
    `2. When: we became aware on ${at}. The incident started on [date and time, if known] and is [ongoing / contained].`,
    "3. What happened: [type of incident, such as ransomware, phishing, unauthorised access or data sent to the wrong person; how it was found].",
    "4. Who and what is affected: [categories and approximate number of people; categories and approximate number of records; systems and services affected; countries].",
    "5. Likely consequences: [for the people affected and for our services].",
    "6. What we have done and will do: [containment, recovery, how and when affected people are told].",
    "7. This is our [first / follow-up / final] report. We will send more details as we learn them.", "",
    `What this step asks: ${x.do}`].join("\n");
}
function draft(x, aware) {
  return `<details class="ck-draft"><summary>${esc(t("Draft the notice"))}</summary>
    <p class="small muted">${esc(t("A starting point in English to fill in and adapt. If the authority has its own form or portal, use that. Not legal advice."))}</p>
    <textarea class="notranslate" rows="12" readonly data-nodraft aria-label="${esc(t("Draft the notice"))}">${esc(draftText(x, aware))}</textarea>
    <button type="button" class="btn ghost small" data-copy>${esc(t("Copy"))}</button></details>`;
}

function ics() {
  const v = $("m-aware").value; if (!v) return;
  const done = new Set(filed.get(v));
  const timed = clockFor(clockItems(pack, chosen("m-ind"), regionsFor(homes(), clients())), new Date(v)).timed.filter((r) => !done.has(rowKey(r)));
  const url = URL.createObjectURL(new Blob([clockIcs(timed)], { type: "text/calendar" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: "haq-reporting-deadlines.ics" });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Step 2 of the notice check: every law and standard in the map, so people
// see the whole set. Only the GDPR and the DPDP Act have notice rules; the
// others open in the map. Privacy laws planned for a notice check say so.
const CHECKED = { "eu-gdpr": "gdpr", "in-dpdp": "dpdp" };
const PLANNED = new Set(["uk-gdpr", "us-state-privacy"]);
function laws() {
  const box = $("law-list"); if (!box) return;
  const q = ($("law-q").value || "").trim().toLowerCase();
  const tr = (x) => t(x, pack.i18n);
  const hit = (it) => !q || [it.name, tr(it.name), it.what, tr(it.what)].join(" ").toLowerCase().includes(q);
  const link = (it) => `#map&industry=${encodeURIComponent(it.industries.includes("all") ? "tech" : it.industries[0])}&home=${encodeURIComponent(it.regions[0])}&clients=`;
  const tag = (it) => CHECKED[it.id] ? `<span class="la-tag ok">${esc(tr("Checked here"))}</span>`
    : PLANNED.has(it.id) ? `<span class="la-tag soon">${esc(tr("Notice check planned for Haq 2.0"))}</span>`
    : `<a class="la-tag map" href="${link(it)}">${esc(tr("See what it needs in the map"))}</a>`;
  const shown = pack.items.filter(hit);
  $("law-n").textContent = String(pack.items.length);
  box.innerHTML = shown.length ? pack.regions.map((r) => {
    const list = shown.filter((it) => it.regions[0] === r.id);
    return list.length ? `<div class="la-g"><h4>${esc(tr(r.label))} <span class="muted">${list.length}</span></h4><ul>${list.map((it) => `<li><span class="la-name">${esc(tr(it.name))}${it.kind === "standard" ? ` <span class="la-kind">${esc(tr("Standard"))}</span>` : ""}</span>${tag(it)}</li>`).join("")}</ul></div>` : "";
  }).join("") : `<p class="muted">${esc(tr("No law matches. Try another word."))}</p>`;
}

function count() {
  const all = document.querySelectorAll("#m-check input[data-tick]"), done = [...all].filter((i) => i.checked).length;
  $("m-count").textContent = `${done} of ${all.length} done`;
}

function download() {
  const md = mapMarkdown(pack, { industries: chosen("m-ind"), home: homes(), clients: clients(), registered: countryNames(), ticks: store.get(), tr: (x) => t(x, pack.i18n), today: new Date().toISOString().slice(0, 10) });
  const url = URL.createObjectURL(new Blob([md], { type: "text/markdown" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: "haq-compliance-checklist.md" });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

init().catch((e) => { const err = $("m-error"); if (err) { err.textContent = e.message; err.hidden = false; } });
