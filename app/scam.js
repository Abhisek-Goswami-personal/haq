// Haq Scam page. Answers stay on this device for this visit only; nothing is sent.
import { countryFor, routesFor, firstSteps, reportFields, reportText, fromLink, lawsFor, nowIn, isFuture, zoneOffset, typesFromText, useMeaning } from "./scam-engine.js";
import { load as loadIntent, scamKind } from "./search-intent.js";
import { icon } from "./icons.js";
import { keepDraft } from "./draft.js";
import { loadPack, savePdf } from "./common.js";
import { reviewLabel } from "./engine.js";
import { t, addDictionary, currentLang, refreshPage } from "./i18n.js";
// The Hindi, Bengali, Spanish, French and German text (about 240 KB) loads only when one of them is chosen,
// so English and the other languages open faster on a slow phone (team check F9).
const SCAM_TEXT = {};
const OWN = ["hi", "bn", "es", "fr", "de"];
const loadText = async (l) => { if (OWN.includes(l) && !SCAM_TEXT[l]) { Object.assign(SCAM_TEXT, (await import("./scam-i18n.js")).SCAM_TEXT); addDictionary(SCAM_TEXT); refreshPage(); } };
await loadText(currentLang());
refreshPage();

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const tr = (s) => (s ? t(s, SCAM_TEXT) : s);
const ext = (url, label) => `<a class="btn primary small" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${icon("external")} ${esc(label)}</a>`;
const telHref = (n) => `tel:${encodeURIComponent(String(n).replace(/[^\d+#*]/g, ""))}`;

let pack;
let draft;
const main = $("scam-main");

const checkbox = (name, it) => `<label class="chip"><input type="checkbox" name="${name}" value="${esc(it.id)}"> <span>${esc(tr(it.name))}</span></label>`;

async function init() {
  useMeaning(scamKind); loadIntent(); // so the free-text boxes understand sentences too
  try {
    pack = await loadPack("packs/scam/world.json");
  } catch (e) {
    $("error").textContent = tr("No internet right now. In danger, tap SOS. Lost money, tap Cyber fraud.");
    $("error").hidden = false;
    return;
  }
  const lang = currentLang();
  const names = new Intl.DisplayNames([lang, "en"], { type: "region" });
  const local = (c) => { try { return names.of(c.code) || c.name; } catch { return c.name; } };
  const countries = [...pack.countries].sort((a, b) => local(a).localeCompare(local(b), lang));
  $("country").insertAdjacentHTML("beforeend", countries.map((c) => `<option value="${esc(c.code)}">${esc(local(c))}</option>`).join("") + `<option value="other">${esc(tr(pack.general.name))}</option>`);
  $("type").insertAdjacentHTML("beforeend", pack.types.map((x) => `<option value="${esc(x.id)}">${esc(tr(x.name))}</option>`).join(""));
  $("paid_by").insertAdjacentHTML("beforeend", pack.payments.map((x) => `<option value="${esc(x.id)}">${esc(tr(x.name))}</option>`).join(""));
  $("contacts").innerHTML = pack.contacts.map((x) => checkbox("contact", x)).join("");
  $("platform").insertAdjacentHTML("beforeend", (pack.platforms || []).map((x) => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join(""));
  $("shared").innerHTML = pack.shared.map((x) => checkbox("shared", x)).join("");
  $("evidence").innerHTML = `<ul class="proof-list">${pack.evidence.map((x) => `<li><label class="chk"><input type="checkbox" name="evidence" value="${esc(x.id)}"> <span><b>${esc(tr(x.name))}</b><small>${esc(tr(x.how))}</small></span></label></li>`).join("")}</ul>`;
  $("phone_cc").innerHTML = countries.map((c) => `<option value="${esc(c.code)}">${esc(c.dial)} ${esc(local(c))}</option>`).join("") + `<option value="">${esc(tr("Another code"))}</option>`;
  fillExamples();
  $("pack-review").textContent = reviewLabel(pack);

  draft = keepDraft(main, "haq.scam");
  const linked = fromLink(pack, new URLSearchParams(location.hash.slice(1)));
  // A link (from search or another site) sets only what it names, on top of what was already typed; then it is kept as the draft, so a reload or update keeps what was typed.
  if (Object.keys(linked).length) { draft.restore(); setLinked(linked); draft.save(); history.replaceState(null, "", location.pathname + location.search); }
  else { const d = draft.restore(); if (d?.view === "result") setTimeout(render, 0); } // an update or reload brings the result back, not just the form
  if (!$("country").value) guessCountry();
  countryChanged(true);
  sync();
  main.addEventListener("input", () => { sync(); draft.save(); });
  main.addEventListener("change", (e) => {
    if (e.target.id === "country") { countryChanged(false); rememberCountry(); }
    if (e.target.id === "phone_cc") $("phone_cc").dataset.touched = "1";
    if (e.target.name === "law") updateReport();
    sync(); draft.save();
  });
}

// Every sample is offered; the chosen country's samples come first.
function fillExamples() {
  const code = $("country").value;
  const list = [...pack.examples].sort((a, b) => (b.answers.country === code) - (a.answers.country === code));
  const sel = $("example"), keep = sel.value;
  // A sample's title ends in its country; show the country in the chosen language too.
  const names = new Intl.DisplayNames([currentLang(), "en"], { type: "region" });
  const title = (l) => {
    const whole = tr(l); if (whole !== l) return whole;
    const m = l.match(/^(.*) \(([^)]+)\)$/), c = m && pack.countries.find((x) => x.name === m[2]);
    if (!c) return l;
    let n = m[2]; try { n = names.of(c.code) || n; } catch { /* keep English */ }
    return `${tr(m[1])} (${n})`;
  };
  sel.innerHTML = `<option value="">${esc(tr("Choose a sample…"))}</option>` + list.map((x) => `<option value="${esc(x.id)}">${esc(title(x.label))}</option>`).join("");
  sel.value = keep;
}

// The device's own time zone, if the browser tells us.
const deviceZone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch { return ""; } };

// A new country: its time zones and its calling code (unless the person picked a code).
function countryChanged(first) {
  const v = $("country").value;
  const c = v && v !== "other" ? countryFor(pack, v) : null;
  const dz = deviceZone();
  const zones = c ? c.zones : [...new Set([dz, "UTC"].filter(Boolean))];
  const keep = $("tz").value;
  $("tz").innerHTML = zones.map((z) => `<option value="${esc(z)}">${esc(z.replace(/_/g, " "))} (${esc(zoneOffset(z))})</option>`).join("");
  $("tz").value = zones.includes(keep) && first ? keep : zones.includes(dz) ? dz : zones[0];
  if (c && (!$("phone_cc").dataset.touched || !first)) { $("phone_cc").value = c.code; delete $("phone_cc").dataset.touched; }
  fillExamples();
}

// The red strip that used this is gone (the emergency bar shows no numbers), so the country is no longer kept.
// An older visit may have stored one: remove it.
function rememberCountry() {
  try { localStorage.removeItem("haq.country"); } catch { /* storage blocked */ }
}

// A first guess from the phone's language region (en-IN, de-DE…); the person can change it.
function guessCountry() {
  // The phone's time zone first (an en-US phone in India is still in India), then its language region.
  let zone = ""; try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone.replace("Asia/Calcutta", "Asia/Kolkata"); } catch { /* none */ }
  const region = pack.countries.find((c) => c.zones?.includes(zone))?.code || (navigator.language || "").split("-")[1]?.toUpperCase();
  const byLang = { hi: "IN", bn: "IN", mr: "IN", ta: "IN", te: "IN", kn: "IN", ml: "IN", ur: "IN" }[document.documentElement.lang];
  const pick = region && pack.countries.some((c) => c.code === region) ? region : byLang;
  if (pick) $("country").value = pick;
}

function sync() {
  const lost = document.querySelector('input[name="lost"]:checked')?.value;
  $("money").hidden = lost !== "yes";
  const type = pack.types.find((x) => x.id === $("type").value);
  $("type-hint").textContent = type ? tr(type.hint) : "";
  const c = $("country").value && $("country").value !== "other" ? countryFor(pack, $("country").value) : null;
  if (c && !$("currency").value && c.currency) $("currency").placeholder = c.currency;
  const other = $("type").value === "other" || picked("contact").includes("other");
  $("other-wrap").hidden = !other;
  const seen = other ? typesFromText(pack, $("other_text").value).filter((x) => x !== "other").map((id) => tr(pack.types.find((t) => t.id === id)?.name || "")).filter(Boolean) : [];
  $("other-hint").textContent = seen.length ? `${tr("From what you wrote, this sounds like:")} ${seen.join(", ")}` : "";
  const now = nowIn($("tz").value);
  for (const id of ["when", "paid_when"]) if (now) $(id).max = now;
  $("when-err").hidden = !(isFuture($("when").value, $("tz").value) || isFuture($("paid_when").value, $("tz").value));
  $("type-hint").textContent = type ? tr(type.id === "other" ? "Describe what happened in your own words below, and Haq suggests laws that may fit." : type.hint) : "";
}

const picked = (name) => [...document.querySelectorAll(`input[name="${name}"]:checked`)].map((el) => el.value);

function read() {
  const v = (id) => $(id).value.trim();
  return {
    country: v("country"), type: v("type"), other_text: v("other_text"), when: v("when"), tz: v("tz"), contact: picked("contact"), platform: v("platform"), phone_cc: $("phone_cc").value ? countryFor(pack, $("phone_cc").value).dial || "" : "", laws: picked("law"),
    lost: document.querySelector('input[name="lost"]:checked')?.value || "",
    amount: v("amount"), currency: v("currency") || (v("country") && v("country") !== "other" ? countryFor(pack, v("country")).currency : "") || "", paid_by: v("paid_by"), paid_when: v("paid_when"), reference: v("reference"), account: v("account"),
    countryLabel: $("country").value ? $("country").selectedOptions[0]?.textContent || "" : "",
    shared: picked("shared"), name: v("name"), phone: v("phone"), email: v("email"), link: v("link"), profile: v("profile"),
    message: v("message"), story: v("story"), me: v("me"), evidence: picked("evidence"),
  };
}

const setLinked = (l) => { for (const [k, v] of Object.entries(l)) $(k).value = v; };
function fill(a) {
  for (const el of main.querySelectorAll("input[type=checkbox],input[type=radio]")) el.checked = false;
  for (const el of main.querySelectorAll("input:not([type=checkbox]):not([type=radio]),textarea,select")) el.value = "";
  for (const [k, val] of Object.entries(a)) {
    if (Array.isArray(val)) for (const id of val) { const el = document.querySelector(`input[name="${k === "contact" ? "contact" : k}"][value="${id}"]`); if (el) el.checked = true; }
    else if (k === "lost") { const el = document.querySelector(`input[name="lost"][value="${val}"]`); if (el) el.checked = true; }
    else if ($(k)) $(k).value = val;
  }
  sync();
}

function lawItem(l, ticked) {
  return `<li><label class="chk"><input type="checkbox" name="law" value="${esc(l.id)}"${ticked.has(l.id) ? " checked" : ""}> <span><b>${esc(l.ref)}</b><small>${esc(tr(l.kindText))}</small><a href="${esc(l.source)}" target="_blank" rel="noopener noreferrer">${esc(tr("Official source"))}</a></span></label></li>`;
}

// Laws that may apply: the ones that fit the answers, then the rest of the country's laws.
function lawsHtml(a) {
  const c = countryFor(pack, a.country);
  if (c.general || !(c.laws || []).length) return `<section class="card"><h3>${esc(tr("Laws that may apply"))}</h3><p class="muted">${esc(tr("Haq doesn’t list this country’s laws yet. Ask the police which laws apply."))}</p></section>`;
  const { suggested, others, inferred, note } = lawsFor(pack, a);
  const ticked = new Set(a.laws || []);
  const seen = inferred.map((id) => tr(pack.types.find((x) => x.id === id)?.name || "")).filter(Boolean);
  return `<section class="card" id="laws-card"><h3>${esc(tr("Laws that may apply"))}</h3>
    <p class="muted">${esc(tr("Read each law, then tick the ones that fit what happened. Your report lists the ones you tick."))}</p>
    ${seen.length ? `<p class="hint">${esc(tr("From what you wrote, this sounds like:"))} <b>${esc(seen.join(", "))}</b></p>` : ""}
    <ul class="law-list">${suggested.map((l) => lawItem(l, ticked)).join("")}</ul>
    ${others.length ? `<details class="laws-more"><summary>${esc(tr("More laws in this country"))}</summary><ul class="law-list">${others.map((l) => lawItem(l, ticked)).join("")}</ul></details>` : ""}
    ${note ? `<p class="muted small">${esc(tr(note))}</p>` : ""}
    <p class="muted small">${esc(tr("This is legal information, not legal advice. The police, the prosecutor or a lawyer decides which laws apply."))}</p>
  </section>`;
}

// Phone numbers, codes and addresses keep left-to-right order inside right-to-left text (Urdu), so a number never prints backwards.
const num = (v) => `<bdi dir="ltr">${esc(v)}</bdi>`;
const rowsHtml = (fields) => fields.map((f, i) => `<div class="kv"><dt>${esc(f.label)}</dt><dd><span class="kv-v" dir="auto">${esc(f.value)}</span><button type="button" class="btn ghost small" data-copy="${i}">${icon("copy")} ${esc(tr("Copy"))}</button></dd></div>`).join("");

// A law ticked or unticked: the report fields change, nothing else moves.
function updateReport() {
  if ($("result").hidden) return;
  const a = read();
  current = { a, fields: reportFields(pack, a, tr) };
  const dl = $("out").querySelector(".kvs");
  if (dl) dl.innerHTML = rowsHtml(current.fields);
}

// The same route as plain text, for the printed proof bundle (no buttons).
const plainRoute = (r) => `<li><b>${esc(tr(r.label))}</b>${r.noteText ? ` — ${esc(tr(r.noteText))}` : ""}<br>${num(r.display || r.tel || r.url || r.email || "")}</li>`;

function routeHtml(r) {
  const note = r.noteText ? `<p class="muted">${esc(tr(r.noteText))}</p>` : "";
  let action = "";
  if (r.kind === "online" || r.kind === "app") action = `${ext(r.url, r.kind === "app" ? tr("Open") : tr("Open the official site"))}${r.lost_only || r.type_only ? "" : ` <button type="button" class="btn ghost small" data-copyopen="${esc(r.url)}">${icon("copy")} ${esc(tr("Copy my report and open"))}</button>`}`;
  else if (r.kind === "call") action = `<a class="btn primary small" href="${telHref(r.tel)}">${icon("call")} ${esc(tr("Call"))} ${num(r.display || r.tel)}</a>`;
  else if (r.kind === "sms") action = `<p>${esc(tr("Forward the scam text to"))} <b>${num(r.display || r.tel)}</b>.</p>`;
  else if (r.kind === "email") action = `<p>${esc(tr("Forward the scam email to"))} <a href="mailto:${esc(r.email)}">${esc(r.email)}</a>.</p>`;
  else if (r.kind === "in-person") action = r.url ? `<p><a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(tr("Official page"))}</a></p>` : "";
  return `<li class="route${r.urgent ? " urgent" : ""}"><h4>${esc(tr(r.label))}</h4>${note}<div class="row">${action}</div></li>`;
}

function render() {
  const a = read();
  if (!a.country) { $("error").textContent = tr("Choose your country first, or “Another country”."); $("error").hidden = false; $("country").focus(); return; }
  if (isFuture(a.when, a.tz) || isFuture(a.paid_when, a.tz)) { $("error").textContent = tr("The date and time can’t be in the future."); $("error").hidden = false; $("when").focus(); return; }
  $("error").hidden = true;
  const c = countryFor(pack, a.country);
  const where = c.general ? tr("Where to report") : `${tr("Where to report in")} ${new Intl.DisplayNames([currentLang(), "en"], { type: "region" }).of(c.code) || c.name}`;
  const steps = firstSteps(pack, a).map((s) => `<li>${esc(tr(s.text))}</li>`).join("");
  const routes = routesFor(pack, a.country, a).map(routeHtml).join("");
  const fields = reportFields(pack, a, tr);
  const rows = rowsHtml(fields);
  const app = (pack.platforms || []).find((x) => x.id === a.platform);
  const sources = (c.sources || []).map((u) => `<li><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(new URL(u).hostname)}</a></li>`).join("");
  $("out").innerHTML = `
    <section class="card"><h3>${esc(tr("Do this first"))}</h3><ol class="steps">${steps}</ol></section>
    <section class="card"><h3>${esc(where)}</h3><ul class="routes">${routes}</ul>
      <p class="muted">${esc(tr("Also report the account or ad on the app or website where it happened. Most apps have a Report button on the profile, message or post."))}</p>
      ${app ? `<p><a href="${esc(app.url)}" target="_blank" rel="noopener noreferrer">${esc(tr("How to report it on"))} ${esc(app.name)}</a> <span class="muted small">${esc(tr("(the app's own help page)"))}</span></p>` : ""}
      ${c.general ? "" : `<p class="muted">${esc(tr("Scammer in another country? You can also report at"))} <a href="https://www.econsumer.gov/" target="_blank" rel="noopener noreferrer">econsumer.gov</a>.</p>`}
    </section>
    ${lawsHtml(a)}
    <section class="card" id="report-card"><h3>${esc(tr("Your report, ready to copy"))}</h3>
      <p class="muted">${esc(tr("Official sites don't let other sites fill in their forms. Copy each answer into the matching box, or copy it all into the description."))}</p>
      ${rows ? `<dl class="kvs">${rows}</dl>` : `<p>${esc(tr("Add a few answers above to build your report."))}</p>`}
      <div class="row"><button type="button" class="btn primary small" id="copy-all">${icon("copy")} ${esc(tr("Copy the whole report"))}</button><button type="button" class="btn ghost small" id="dl-txt">${icon("download")} ${esc(tr("Download as PDF"))}</button><button type="button" class="btn ghost small" id="print">${icon("file")} ${esc(tr("Print or save as PDF"))}</button><button type="button" class="btn ghost small" id="print-bundle">${icon("download")} ${esc(tr("Save proof bundle (PDF)"))}</button></div>
      <p class="muted small" id="copied" aria-live="polite"></p>
      <p class="muted small">${esc(tr("In the print window, choose “Save as PDF”."))}</p>
      <p class="muted small">${esc(tr("The proof bundle holds your report, the official places to report and your proof checklist."))}</p>
    </section>
    <div id="proof" aria-hidden="true"><h1>${esc(tr("Scam report"))}</h1><h2>${esc(where)}</h2><ul class="proof-routes">${routesFor(pack, a.country, a).map(plainRoute).join("")}</ul>
      ${app ? `<p>${esc(tr("How to report it on"))} ${esc(app.name)}: ${esc(app.url)}</p>` : ""}
      <h2>${esc(tr("Your report, ready to copy"))}</h2>${rows ? `<dl class="kvs">${rows}</dl>` : ""}
      <h2>${esc(tr("Proof to attach"))}</h2><ul class="proof-list">${(pack.evidence || []).map((e) => `<li><span class="tick">${(a.evidence || []).includes(e.id) ? icon("check") : ""}</span> <b>${esc(tr(e.name))}</b><br><small>${esc(tr(e.how))}</small></li>`).join("")}</ul>
      <p class="muted small">${esc(tr("Prepared with Haq on my own device. I checked every detail."))}</p></div>
    ${sources ? `<details class="card sources"><summary>${esc(tr("Official sources for this country"))}</summary><ul>${sources}</ul><p class="muted">${esc(tr(pack.note))}</p></details>` : ""}`;
  $("result").hidden = false;
  $("scam-main").classList.add("has-result"); // the answers give way to the result, like the next tab
  draft.save({ view: "result" });
  $("r-title").focus();
  scrollTo({ top: 0, behavior: "smooth" });
  wire(fields, a);
}

async function copy(text) {
  try { await navigator.clipboard.writeText(text); }
  catch {
    const ta = Object.assign(document.createElement("textarea"), { value: text });
    document.body.append(ta); ta.select(); document.execCommand("copy"); ta.remove();
  }
  $("copied").textContent = tr("Copied. Paste it into the official form.");
}

let current = { a: {}, fields: [] };
// One listener for the copy buttons, so rows rebuilt after a law tick still work.
$("out").addEventListener("click", (e) => { const b = e.target.closest("[data-copy]"); if (b) copy(current.fields[Number(b.dataset.copy)]?.value || ""); });

function wire(fields, a) {
  current = { a, fields };
  const text = () => reportText(pack, current.a, tr);
  $("out").querySelectorAll("[data-copyopen]").forEach((b) => b.addEventListener("click", async () => { await copy(text()); window.open(b.dataset.copyopen, "_blank", "noopener,noreferrer"); }));
  $("copy-all").addEventListener("click", () => copy(text()));
  $("dl-txt").addEventListener("click", () => savePdf("Scam report", text()));
  for (const [id, mode] of [["print", "printing"], ["print-bundle", "printing-bundle"]]) $(id).addEventListener("click", () => {
    document.body.classList.add("printing", mode);
    addEventListener("afterprint", () => document.body.classList.remove("printing", mode), { once: true }); // not a timer: on phones print() returns before the PDF is made
    window.print();
  });
}

$("go").addEventListener("click", render);
$("edit-answers").addEventListener("click", () => { $("result").hidden = true; $("scam-main").classList.remove("has-result"); draft.save(); $("s1").scrollIntoView({ behavior: "smooth" }); $("country").focus({ preventScroll: true }); });
$("example").addEventListener("change", () => {
  const ex = pack?.examples.find((x) => x.id === $("example").value);
  if (!ex) return;
  $("ex-note").hidden = document.documentElement.lang === "en"; // the scam message itself stays in English
  fill({ ...ex.answers, ...Object.fromEntries(["name", "account", "story"].filter((k) => ex.answers[k]).map((k) => [k, tr(ex.answers[k])])) }); // the story in your language
  countryChanged(false);
  draft.save();
  render();
});
$("clear-all").addEventListener("click", () => {
  fill({});
  draft.clear();
  $("example").value = "";
  $("result").hidden = true;
  guessCountry();
  countryChanged(false);
  sync();
});
document.addEventListener("haq:lang", async () => {
  await loadText(currentLang());
  if (!pack) return;
  const names = new Intl.DisplayNames([currentLang(), "en"], { type: "region" });
  for (const o of $("country").options) { const c = pack.countries.find((x) => x.code === o.value); if (c) { try { o.textContent = names.of(c.code) || c.name; } catch { /* keep */ } } }
  for (const o of $("phone_cc").options) { const c = pack.countries.find((x) => x.code === o.value); if (c) { try { o.textContent = `${c.dial} ${names.of(c.code) || c.name}`; } catch { /* keep */ } } else o.textContent = tr("Another code"); }
  fillExamples();
  sync(); // the hints follow the new language
  $("ex-note").hidden = document.documentElement.lang === "en" || !$("example").value;
  if (!$("result").hidden) render();
});
addEventListener("hashchange", () => { if (pack) { const l = fromLink(pack, new URLSearchParams(location.hash.slice(1))); if (Object.keys(l).length) { setLinked(l); sync(); draft.save(); } } });

init();

// Read a screenshot or a PDF on this device and put its words in "Their message". The reader (Tesseract, English plus the 11 Haq languages)
// lives in ./phone/ocr/ and loads only when someone picks a file. Nothing is uploaded or kept.
const ocrLangSync = () => { const l = document.documentElement.lang || "en"; if (!$("ocr_lang").dataset.touched && [...$("ocr_lang").options].some((o) => o.value === l)) $("ocr_lang").value = l; }; // follows the page language until the person picks one
$("ocr_lang").addEventListener("change", () => { $("ocr_lang").dataset.touched = "1"; });
ocrLangSync(); document.addEventListener("haq:lang", ocrLangSync);
$("ocr_file").addEventListener("change", async (e) => {
  const f = e.target.files[0]; if (!f) return;
  const note = $("ocr-note"), sug = $("ocr-types"); sug.textContent = ""; note.textContent = tr("Reading on this device…");
  try {
    let text = "", conf = null;
    if (f.type === "application/pdf" || /\.pdf$/i.test(f.name)) {
      const { pdfText } = await import("./phone/lib/pdftext.js");
      text = String(await pdfText(await f.arrayBuffer()) || "");
      if (!text.trim()) { note.textContent = tr("This PDF has no text Haq can read. Add a screenshot of it, or paste the text."); return; }
    } else {
      const { ocrImage, ocrClose } = await import("./phone/lib/ocr.js");
      try { const r = await ocrImage(f, { lang: $("ocr_lang").value }); text = r.text; conf = r.confidence; } finally { await ocrClose(); }
    }
    text = text.trim();
    if (!text) { note.textContent = tr("No words could be read. Paste the text instead."); return; }
    const box = $("message");
    box.value = ((box.value ? box.value.trim() + "\n\n" : "") + text.slice(0, 4000)).slice(0, 8000);
    box.dispatchEvent(new Event("input", { bubbles: true }));
    note.textContent = tr("Read on this device. OCR can misread letters, so check it yourself.") + (conf != null ? ` (${conf}%)` : "");
    const ids = typesFromText(pack, text).filter((x) => x !== "other");
    if (ids.length) {
      const name = (id) => tr(pack.types.find((x) => x.id === id)?.name || "");
      sug.textContent = `${tr("From what you wrote, this sounds like:")} ${ids.map(name).filter(Boolean).join(", ")} `;
      if (!$("type").value) {
        const b = document.createElement("button"); b.type = "button"; b.className = "btn alt"; b.textContent = `${tr("Use this type")}: ${name(ids[0])}`;
        b.addEventListener("click", () => { $("type").value = ids[0]; $("type").dispatchEvent(new Event("change", { bubbles: true })); b.remove(); });
        sug.append(document.createElement("br"), b);
      }
    }
  } catch (err) {
    note.textContent = tr(err && err.plain ? err.plain : "Could not read this file. Paste the text instead.");
  } finally { e.target.value = ""; }
});
