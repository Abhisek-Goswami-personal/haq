// Haq Scam page. Answers stay on this device for this visit only; nothing is sent.
import { countryFor, routesFor, firstSteps, reportFields, reportText, fromLink } from "./scam-engine.js";
import { icon } from "./icons.js";
import { keepDraft } from "./draft.js";
import { loadPack } from "./common.js";
import { reviewLabel } from "./engine.js";
import { t, addDictionary, currentLang, refreshPage } from "./i18n.js";
import { SCAM_TEXT } from "./scam-i18n.js";

addDictionary(SCAM_TEXT);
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
  try {
    pack = await loadPack("packs/scam/world.json");
  } catch (e) {
    $("error").textContent = `${e.message} If you opened this file directly, run it from a local server (see the README).`;
    $("error").hidden = false;
    return;
  }
  const lang = currentLang();
  const names = new Intl.DisplayNames([lang, "en"], { type: "region" });
  const local = (c) => { try { return names.of(c.code) || c.name; } catch { return c.name; } };
  const countries = [...pack.countries].sort((a, b) => local(a).localeCompare(local(b), lang));
  $("country").insertAdjacentHTML("beforeend", countries.map((c) => `<option value="${c.code}">${esc(local(c))}</option>`).join("") + `<option value="other">${esc(tr(pack.general.name))}</option>`);
  $("type").insertAdjacentHTML("beforeend", pack.types.map((x) => `<option value="${x.id}">${esc(tr(x.name))}</option>`).join(""));
  $("paid_by").insertAdjacentHTML("beforeend", pack.payments.map((x) => `<option value="${x.id}">${esc(tr(x.name))}</option>`).join(""));
  $("contacts").innerHTML = pack.contacts.map((x) => checkbox("contact", x)).join("");
  $("shared").innerHTML = pack.shared.map((x) => checkbox("shared", x)).join("");
  $("evidence").innerHTML = `<ul class="proof-list">${pack.evidence.map((x) => `<li><label class="chk"><input type="checkbox" name="evidence" value="${esc(x.id)}"> <span><b>${esc(tr(x.name))}</b><small>${esc(tr(x.how))}</small></span></label></li>`).join("")}</ul>`;
  $("example").insertAdjacentHTML("beforeend", pack.examples.map((x) => `<option value="${esc(x.id)}">${esc(tr(x.label))}</option>`).join(""));
  $("pack-review").textContent = reviewLabel(pack);

  draft = keepDraft(main, "haq.scam");
  const linked = fromLink(pack, new URLSearchParams(location.hash.slice(1)));
  if (Object.keys(linked).length) fill(linked);
  else draft.restore();
  if (!$("country").value) guessCountry();
  sync();
  main.addEventListener("input", () => { sync(); draft.save(); });
  main.addEventListener("change", () => { sync(); draft.save(); });
}

// A first guess from the phone's language region (en-IN, de-DE…); the person can change it.
function guessCountry() {
  const region = (navigator.language || "").split("-")[1]?.toUpperCase();
  if (region && pack.countries.some((c) => c.code === region)) $("country").value = region;
}

function sync() {
  const lost = document.querySelector('input[name="lost"]:checked')?.value;
  $("money").hidden = lost !== "yes";
  const type = pack.types.find((x) => x.id === $("type").value);
  $("type-hint").textContent = type ? tr(type.hint) : "";
  const c = $("country").value && $("country").value !== "other" ? countryFor(pack, $("country").value) : null;
  if (c && !$("currency").value && c.currency) $("currency").placeholder = c.currency;
  const strip = $("em-strip");
  strip.hidden = !c;
  if (c) strip.innerHTML = `<strong>${esc(tr("In danger or being threatened right now?"))}</strong> ${esc(tr("Call"))} <a href="${telHref(c.emergency)}">${esc(c.emergency)}</a>.`;
}

const picked = (name) => [...document.querySelectorAll(`input[name="${name}"]:checked`)].map((el) => el.value);

function read() {
  const v = (id) => $(id).value.trim();
  return {
    country: v("country"), type: v("type"), when: v("when"), contact: picked("contact"),
    lost: document.querySelector('input[name="lost"]:checked')?.value || "",
    amount: v("amount"), currency: v("currency") || (v("country") && v("country") !== "other" ? countryFor(pack, v("country")).currency : "") || "", paid_by: v("paid_by"), paid_when: v("paid_when"), reference: v("reference"), account: v("account"),
    countryLabel: $("country").value ? $("country").selectedOptions[0]?.textContent || "" : "",
    shared: picked("shared"), name: v("name"), phone: v("phone"), email: v("email"), link: v("link"), profile: v("profile"),
    message: v("message"), story: v("story"), me: v("me"), evidence: picked("evidence"),
  };
}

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

function routeHtml(r) {
  const note = r.noteText ? `<p class="muted">${esc(tr(r.noteText))}</p>` : "";
  let action = "";
  if (r.kind === "online" || r.kind === "app") action = `${ext(r.url, r.kind === "app" ? tr("Open") : tr("Open the official site"))} <button type="button" class="btn ghost small" data-copyopen="${esc(r.url)}">${icon("copy")} ${esc(tr("Copy my report and open"))}</button>`;
  else if (r.kind === "call") action = `<a class="btn primary small" href="${telHref(r.tel)}">${icon("call")} ${esc(tr("Call"))} ${esc(r.display || r.tel)}</a>`;
  else if (r.kind === "sms") action = `<p>${esc(tr("Forward the scam text to"))} <b>${esc(r.display || r.tel)}</b>.</p>`;
  else if (r.kind === "email") action = `<p>${esc(tr("Forward the scam email to"))} <a href="mailto:${esc(r.email)}">${esc(r.email)}</a>.</p>`;
  else if (r.kind === "in-person") action = r.url ? `<p><a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(tr("Official page"))}</a></p>` : "";
  return `<li class="route${r.urgent ? " urgent" : ""}"><h4>${esc(tr(r.label))}</h4>${note}<div class="row">${action}</div></li>`;
}

function render() {
  const a = read();
  if (!a.country) { $("error").textContent = tr("Choose your country first, or “Another country”."); $("error").hidden = false; $("country").focus(); return; }
  $("error").hidden = true;
  const c = countryFor(pack, a.country);
  const where = c.general ? tr("Where to report") : `${tr("Where to report in")} ${new Intl.DisplayNames([currentLang(), "en"], { type: "region" }).of(c.code) || c.name}`;
  const steps = firstSteps(pack, a).map((s) => `<li>${esc(tr(s.text))}</li>`).join("");
  const routes = routesFor(pack, a.country, a).map(routeHtml).join("");
  const fields = reportFields(pack, a, tr);
  const rows = fields.map((f, i) => `<div class="kv"><dt>${esc(f.label)}</dt><dd><span class="kv-v">${esc(f.value)}</span><button type="button" class="btn ghost small" data-copy="${i}">${icon("copy")} ${esc(tr("Copy"))}</button></dd></div>`).join("");
  const sources = (c.sources || []).map((u) => `<li><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(new URL(u).hostname)}</a></li>`).join("");
  $("out").innerHTML = `
    <section class="card"><h3>${esc(tr("Do this first"))}</h3><ol class="steps">${steps}</ol></section>
    <section class="card"><h3>${esc(where)}</h3><ul class="routes">${routes}</ul>
      <p class="muted">${esc(tr("Also report the account or ad on the app or website where it happened. Most apps have a Report button on the profile, message or post."))}</p>
      ${c.general ? "" : `<p class="muted">${esc(tr("Scammer in another country? You can also report at"))} <a href="https://www.econsumer.gov/" target="_blank" rel="noopener noreferrer">econsumer.gov</a>.</p>`}
    </section>
    <section class="card" id="report-card"><h3>${esc(tr("Your report, ready to copy"))}</h3>
      <p class="muted">${esc(tr("Official sites don't let other sites fill in their forms. Copy each answer into the matching box, or copy it all into the description."))}</p>
      ${rows ? `<dl class="kvs">${rows}</dl>` : `<p>${esc(tr("Add a few answers above to build your report."))}</p>`}
      <div class="row"><button type="button" class="btn primary small" id="copy-all">${icon("copy")} ${esc(tr("Copy the whole report"))}</button><button type="button" class="btn ghost small" id="dl-txt">${icon("download")} ${esc(tr("Download as text"))}</button><button type="button" class="btn ghost small" id="print">${icon("file")} ${esc(tr("Print or save as PDF"))}</button></div>
      <p class="muted small" id="copied" aria-live="polite"></p>
    </section>
    ${sources ? `<details class="card sources"><summary>${esc(tr("Official sources for this country"))}</summary><ul>${sources}</ul><p class="muted">${esc(tr(pack.note))}</p></details>` : ""}`;
  $("result").hidden = false;
  $("r-title").focus();
  $("result").scrollIntoView({ behavior: "smooth", block: "start" });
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

function wire(fields, a) {
  const text = () => reportText(pack, a, tr);
  $("out").querySelectorAll("[data-copy]").forEach((b) => b.addEventListener("click", () => copy(fields[Number(b.dataset.copy)].value)));
  $("out").querySelectorAll("[data-copyopen]").forEach((b) => b.addEventListener("click", async () => { await copy(text()); window.open(b.dataset.copyopen, "_blank", "noopener,noreferrer"); }));
  $("copy-all").addEventListener("click", () => copy(text()));
  $("dl-txt").addEventListener("click", () => {
    const url = URL.createObjectURL(new Blob([text()], { type: "text/plain;charset=utf-8" }));
    const link = Object.assign(document.createElement("a"), { href: url, download: "scam-report.txt" });
    document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  $("print").addEventListener("click", () => {
    document.body.classList.add("printing");
    window.print();
    setTimeout(() => document.body.classList.remove("printing"), 500);
  });
}

$("go").addEventListener("click", render);
$("edit-answers").addEventListener("click", () => { $("result").hidden = true; $("s1").scrollIntoView({ behavior: "smooth" }); });
$("example").addEventListener("change", () => {
  const ex = pack?.examples.find((x) => x.id === $("example").value);
  if (!ex) return;
  fill(ex.answers);
  draft.save();
  render();
});
$("clear-all").addEventListener("click", () => {
  fill({});
  draft.clear();
  $("example").value = "";
  $("result").hidden = true;
  guessCountry();
  sync();
});
document.addEventListener("haq:lang", () => {
  if (!pack) return;
  const names = new Intl.DisplayNames([currentLang(), "en"], { type: "region" });
  for (const o of $("country").options) { const c = pack.countries.find((x) => x.code === o.value); if (c) { try { o.textContent = names.of(c.code) || c.name; } catch { /* keep */ } } }
  if (!$("result").hidden) render();
});
addEventListener("hashchange", () => { if (pack) { const l = fromLink(pack, new URLSearchParams(location.hash.slice(1))); if (Object.keys(l).length) fill(l); } });

init();
