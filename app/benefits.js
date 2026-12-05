// Haq Benefits page. Answers are not stored or sent anywhere.
import { matchSchemes } from "./benefits-engine.js";
import { icon } from "./icons.js";
import { loadPack } from "./common.js";
import { reviewLabel } from "./engine.js";
import { t, addDictionary } from "./i18n.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const link = (url, label) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;

let pack;
// Text in the chosen language: the pack's own translations first, then the app's.
const tr = (s) => (s ? t(s, pack?.i18n) : s);

async function init() {
  try {
    pack = await loadPack("packs/benefits/india.json");
    addDictionary(pack.i18n);
  } catch (e) {
    $("error").textContent = `${e.message} If you opened this file directly, run it from a local server (see the README).`;
    $("error").hidden = false;
    return;
  }
  $("profile").innerHTML = pack.profile.map(field).join("");
  $("total").textContent = pack.profile.length;
  $("example").insertAdjacentHTML("beforeend", (pack.examples || []).map((x) => `<option value="${esc(x.id)}">${esc(tr(x.label))}</option>`).join(""));
  drawAbout();
  document.addEventListener("haq:lang", redraw);
  $("example").addEventListener("change", () => loadExample($("example").value));
  // Links such as benefits.html#example=farmer open a sample person (used by the home page demo).
  const fromLink = () => {
    const id = new URLSearchParams(location.hash.slice(1)).get("example");
    if (id && (pack.examples || []).some((e) => e.id === id)) { $("example").value = id; loadExample(id); }
  };
  addEventListener("hashchange", fromLink);
  setTimeout(fromLink);
  $("clear-all").addEventListener("click", () => { history.replaceState(null, "", location.pathname); location.reload(); });
  $("profile").addEventListener("input", live);
  $("profile").addEventListener("change", live);
  live();
  $("pack-review").textContent = `Rule pack: ${pack.name}, v${pack.version}, ${pack.status === "verified" ? "verified" : "community draft"}. ${reviewLabel(pack)}.`;
}

function drawAbout() {
  $("eb-about").innerHTML = `${pack.examples_note ? `<p>${esc(tr(pack.examples_note))}</p>` : ""}<ul>${(pack.examples || []).map((x) => `<li><b>${esc(tr(x.label))}:</b> ${esc(tr(x.why || ""))}</li>`).join("")}</ul>`;
}

// Language changed: draw the questions again in the new language, keeping the answers.
function redraw() {
  const keep = readProfile();
  $("profile").innerHTML = pack.profile.map(field).join("");
  setProfile(keep);
  [...$("example").options].forEach((o) => { const x = (pack.examples || []).find((e) => e.id === o.value); if (x) o.textContent = tr(x.label); });
  drawAbout();
  const x = (pack.examples || []).find((e) => e.id === $("example").value);
  if (x && !$("eb-why").hidden) $("eb-why").textContent = `${tr("Why this person:")} ${tr(x.why)}`;
  live();
  if (!$("result").hidden) showResults(false);
}

function setProfile(v) {
  for (const f of pack.profile) {
    const val = v[f.id];
    if (f.type === "number") $(`p-${f.id}`).value = val ?? "";
    else if (val !== undefined) {
      const id = f.type === "yesno" ? (val ? "yes" : "no") : val;
      const el = document.querySelector(`input[name="p-${f.id}"][value="${id}"]`);
      if (el) el.checked = true;
    }
  }
}

function field(f) {
  const id = `p-${f.id}`;
  if (f.type === "number") {
    return `<label>${esc(tr(f.label))}${f.optional ? ` <span class="opt">${esc(tr("optional"))}</span>` : ""}<input id="${id}" type="number" inputmode="numeric" min="0"${f.placeholder ? ` placeholder="${esc(tr(f.placeholder))}"` : ""}></label>`;
  }
  const opts = f.type === "yesno" ? [{ id: "yes", label: "Yes" }, { id: "no", label: "No" }] : f.options;
  return `<fieldset class="wide"><legend>${esc(tr(f.label))}</legend><div class="chips">${opts.map((o) =>
    `<label class="chip"><input type="radio" name="${id}" value="${esc(o.id)}"> <span>${esc(tr(o.label))}</span></label>`).join("")}</div></fieldset>`;
}

function readProfile() {
  const p = {};
  for (const f of pack.profile) {
    const id = `p-${f.id}`;
    if (f.type === "number") {
      const v = $(id).value.trim();
      p[f.id] = v === "" ? undefined : Number(v);
    } else {
      const v = document.querySelector(`input[name="${id}"]:checked`)?.value;
      p[f.id] = v === undefined ? undefined : f.type === "yesno" ? v === "yes" : v;
    }
  }
  return p;
}

function grievance(g) {
  if (!g) return "";
  const bits = [
    g.portal ? link(g.portal, tr("Complaint portal")) : "",
    g.phone ? `${tr("Call")} <a href="tel:${esc(g.phone)}">${esc(g.phone)}</a>` : "",
    g.email ? `${tr("Email")} <a href="mailto:${esc(g.email)}">${esc(g.email)}</a>` : "",
  ].filter(Boolean).join(" · ");
  return `<div class="sc-block sc-griev"><h4>${icon("megaphone")} ${tr("If something goes wrong")}</h4>
    <p>${esc(tr(g.first))}</p>${bits ? `<p class="links">${bits}</p>` : ""}
    ${pack.escalation ? `<p class="muted small">${esc(tr(pack.escalation.text))} ${link(pack.escalation.url, tr("Open CPGRAMS"))}</p>` : ""}
    <p class="src">${tr("Source:")} ${link(g.source, host(g.source))}</p></div>`;
}
function host(u) { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return "official page"; } }

function card(s, extra = "") {
  return `<article class="pack scheme">
    <h3>${esc(tr(s.name))}</h3>
    <p class="meta">${esc(tr(s.ministry))}</p>
    <p>${esc(tr(s.benefit))}</p>
    <p><strong>${tr("Cost:")}</strong> ${esc(tr(s.cost))}</p>
    ${extra}
    <div class="sc-block"><h4>${icon("doc")} ${tr("Documents needed")}</h4>
      <ul class="sc-docs">${s.documents.map((d) => `<li>${esc(tr(d))}</li>`).join("")}</ul></div>
    <div class="sc-block"><h4>${icon("pin")} ${tr("How to apply")}</h4>
      <p>${esc(tr(s.how))}</p>
      <p class="links">${link(s.url, tr("Official page"))}${s.phone ? ` · ${tr("Helpline")} <a href="tel:${esc(s.phone)}">${esc(s.phone)}</a>` : ""}</p></div>
    ${grievance(s.grievance)}
    <p class="src">${tr("Scheme details from:")} ${link(s.source, host(s.source))}</p>
  </article>`;
}

// Live counter: how many questions are answered and how many schemes fit so far.
function live() {
  const p = readProfile();
  const answered = Object.values(p).filter((v) => v !== undefined && !Number.isNaN(v)).length;
  const r = matchSchemes(pack, p);
  $("answered").textContent = answered;
  $("progress-bar").style.width = `${(answered / pack.profile.length) * 100}%`;
  for (const [id, n] of [["likely-count", r.likely.length], ["check-count", r.check.length]]) {
    if ($(id).textContent !== String(n)) { $(id).textContent = n; $(id).classList.remove("bump"); void $(id).offsetWidth; $(id).classList.add("bump"); }
  }
}

function loadExample(id) {
  const x = (pack.examples || []).find((e) => e.id === id);
  if (!x) return;
  $("eb-why").textContent = x.why ? `${tr("Why this person:")} ${tr(x.why)}` : "";
  $("eb-why").hidden = !x.why;
  document.querySelectorAll("#profile input[type=radio]").forEach((i) => (i.checked = false));
  for (const f of pack.profile) {
    const v = x.profile[f.id];
    if (f.type === "number") $(`p-${f.id}`).value = v ?? "";
    else if (v !== undefined) {
      const val = f.type === "yesno" ? (v ? "yes" : "no") : v;
      const el = document.querySelector(`input[name="p-${f.id}"][value="${val}"]`);
      if (el) el.checked = true;
    }
  }
  live();
  $("go").click();
}

$("go").addEventListener("click", () => showResults(true));

function showResults(scroll = true) {
  if (!pack) return;
  const r = matchSchemes(pack, readProfile());
  const checkExtra = (c) => `${c.missing.length ? `<p class="check-note"><strong>${tr("Check:")}</strong> ${c.missing.map((m) => esc(tr(m))).join(" ")}</p>` : ""}${c.note ? `<p class="check-note">${esc(tr(c.note))}</p>` : ""}`;
  $("out").innerHTML = `
    ${r.likely.length ? `<h3 class="group"><span class="pill covered">${tr("You may be eligible")}</span></h3>${r.likely.map((x) => card(x.scheme)).join("")}` : ""}
    ${r.check.length ? `<h3 class="group"><span class="pill partly">${tr("Worth checking")}</span></h3>${r.check.map((x) => card(x.scheme, checkExtra(x))).join("")}` : ""}
    ${!r.likely.length && !r.check.length ? `<p>${tr("No central scheme in Haq's list matched your answers. State schemes may still fit.")}</p>` : ""}
    <p class="pack"><strong>${link(pack.catalogue.url, tr(pack.catalogue.title))}</strong>. ${esc(tr(pack.intro))}</p>
    ${r.no.length ? `<details class="pack"><summary>${tr("Not a match")} (${r.no.length})</summary><ul>${r.no.map((x) => `<li><strong>${esc(tr(x.scheme.name))}:</strong> ${esc(tr(x.why))}</li>`).join("")}</ul></details>` : ""}`;
  $("result").hidden = false;
  if (scroll) $("r-title").scrollIntoView({ behavior: "smooth", block: "start" });
}

init();
