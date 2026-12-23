// Haq Benefits page. Answers are not stored or sent anywhere.
import { matchSchemes } from "./benefits-engine.js";
import { icon } from "./icons.js";
import { keepDraft } from "./draft.js";
import { loadPack } from "./common.js";
import { reviewLabel } from "./engine.js";
import { t, addDictionary } from "./i18n.js";
import { readPerson, answersFor } from "./describe.js";
import { schemeFor, loadMeaning } from "./search-intent.js";
import { describePanel, tx } from "./describe-ui.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const link = (url, label) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;

let pack;
// Text in the chosen language: the pack's own translations first, then the app's.
const tr = (s) => (s ? t(s, pack?.i18n) : s);

// The words first; when they say nothing Haq knows, what the sentence means.
const understand = (text) => { const f = readPerson(text); return Object.keys(f).length ? f : answersFor(schemeFor(text)); };

async function init() {
  try {
    pack = await loadPack("packs/benefits/india.json");
    addDictionary(pack.i18n);
  } catch (e) {
    $("error").textContent = "No internet right now. In danger, tap SOS. Lost money, tap Cyber fraud.";
    $("error").hidden = false;
    return;
  }
  $("profile").innerHTML = pack.profile.map(field).join("");
  $("total").textContent = pack.profile.length;
  // "Describe yourself in a sentence": Haq suggests answers from the words; nothing changes until "Use these answers".
  describePanel($("describe-me"), {
    title: "Describe yourself in a sentence",
    hint: "Optional. For example: “I'm a 45-year-old farmer with a bank account.” Haq fills in the answers below for you to check.",
    empty: "Nothing recognised yet. Try your age, your work or “bank account”.",
    button: "Use these answers", done: "Answers filled in. Check them below.",
    read: understand,
    render: (f) => {
      const chips = [];
      for (const fd of pack.profile) {
        const v = f[fd.id];
        if (v === undefined) continue;
        if (fd.id === "age") chips.push(`${tx("Age")}: ${v}`);
        else if (fd.id === "income") chips.push(`${tx("Income")}: ₹${Number(v).toLocaleString("en-IN")}`);
        else if (fd.type === "yesno") chips.push(`${tx(CHIP[fd.id] || fd.label)}: ${tr(v ? "Yes" : "No")}`);
        else if (fd.id === "work" && WORK_CHIP[v]) chips.push(`${tx("Work")}: ${tx(WORK_CHIP[v])}`);
        else chips.push(tr(fd.options.find((o) => o.id === v)?.label || v).split(/[:：(]/)[0].trim());
      }
      const n = matchSchemes(pack, { ...readProfile(), ...f }).likely.length;
      return { chips, note: chips.length ? tx("With these answers, {n} schemes may fit").replace("{n}", n) : "" };
    },
    apply: (f) => { setProfile({ ...readProfile(), ...f }); live(); $("profile").dispatchEvent(new Event("change", { bubbles: true })); },
  });
  $("example").insertAdjacentHTML("beforeend", (pack.examples || []).map((x) => `<option value="${esc(x.id)}">${esc(tr(x.label))}</option>`).join(""));
  drawAbout();
  document.addEventListener("haq:lang", redraw);
  $("example").addEventListener("change", () => loadExample($("example").value));
  // Links such as benefits.html#example=farmer open a sample person (used by the home page demo).
  // Portals can also fill in the answers: benefits.html#age=45&work=farmer&bank=yes, or #describe=<a sentence>.
  // Every value is checked against the questions in the pack; anything else is ignored.
  const fromLink = async () => {
    const h = new URLSearchParams(location.hash.slice(1));
    const id = h.get("example");
    if (id && (pack.examples || []).some((e) => e.id === id)) { $("example").value = id; loadExample(id); return; }
    const got = {};
    const said = (h.get("describe") || "").slice(0, 300);
    if (said) { if (!Object.keys(readPerson(said)).length) await loadMeaning(); Object.assign(got, understand(said)); }
    for (const f of pack.profile) {
      const v = (h.get(f.id) || "").trim().toLowerCase();
      if (!v) continue;
      if (f.type === "number") { const n = Number(v); if (Number.isFinite(n) && n >= 0 && n <= (f.id === "age" ? 120 : 1e9)) got[f.id] = Math.round(n); }
      else if (f.type === "yesno") { if (v === "yes" || v === "no") got[f.id] = v === "yes"; }
      else if ((f.options || []).some((o) => o.id === v)) got[f.id] = v;
    }
    if (Object.keys(got).length) { setProfile({ ...readProfile(), ...got }); live(); $("profile").dispatchEvent(new Event("change", { bubbles: true })); }
  };
  addEventListener("hashchange", fromLink);
  setTimeout(() => {
    fromLink();
    // Words that came from search are read once and do not stay in the address or the browser history.
    if (new URLSearchParams(location.hash.slice(1)).has("describe")) history.replaceState(null, "", location.pathname + location.search);
  });
  const draft = keepDraft($("profile"), "haq.draft.schemes");
  $("clear-all").addEventListener("click", () => { draft.clear(); try { sessionStorage.removeItem(DOCS_KEY); } catch { /* ignore */ } history.replaceState(null, "", location.pathname); location.reload(); });
  const linked = [...new URLSearchParams(location.hash.slice(1)).keys()].some((k) => k === "example" || k === "describe" || pack.profile.some((f) => f.id === k));
  // "describe" (from search) adds to the answers already given; it never clears them.
  if (new URLSearchParams(location.hash.slice(1)).has("describe")) draft.restore();
  if (!linked) {
    const d = draft.restore();
    if (d) { live(); if (d.shown) showResults(false); }
  }
  const saveNow = () => draft.save({ shown: !$("result").hidden });
  $("profile").addEventListener("input", saveNow);
  $("profile").addEventListener("change", saveNow);
  $("go").addEventListener("click", () => setTimeout(saveNow));
  $("out").addEventListener("change", (e) => {
    const c = e.target.closest("[data-doc]");
    if (!c) return;
    c.checked ? docTicks.add(c.dataset.doc) : docTicks.delete(c.dataset.doc);
    try { sessionStorage.setItem(DOCS_KEY, JSON.stringify([...docTicks])); } catch { /* private mode */ }
    markDocs();
  });
  $("profile").addEventListener("input", live);
  $("profile").addEventListener("change", live);
  live();
  $("pack-review").textContent = `Rules: ${pack.name}, version ${pack.version}${pack.status === "verified" ? ", verified" : ""}. ${reviewLabel(pack)}.`;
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

// Short chip names, so a chip says only what the person typed, not the whole question.
const WORK_CHIP = { farmer: "Farmer", govt: "Government job", unorganised: "Daily wage or gig work", self_employed: "Own business or shop", student: "Student", retired: "Retired", home: "Homemaker", none: "No job right now", salaried: "Salaried job" };
const CHIP = { bank: "Bank account", mother: "Pregnant or new mother", formal_cover: "PF, ESI or NPS", taxpayer: "Pays income tax" };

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
    g.phone ? `${tr("Call")} <a href="tel:${esc(g.phone)}"><bdi dir="ltr">${esc(g.phone)}</bdi></a>` : "",
    g.email ? `${tr("Email")} <a href="mailto:${esc(g.email)}">${esc(g.email)}</a>` : "",
  ].filter(Boolean).join(" · ");
  return `<div class="sc-block sc-griev"><h4>${icon("megaphone")} ${tr("If something goes wrong")}</h4>
    <p>${esc(tr(g.first))}</p>${bits ? `<p class="links">${bits}</p>` : ""}
    ${pack.escalation ? `<p class="muted small">${esc(tr(pack.escalation.text))} ${link(pack.escalation.url, tr("Open CPGRAMS"))}</p>` : ""}
    <p class="src">${tr("Source:")} ${link(g.source, host(g.source))}</p></div>`;
}
function host(u) { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return "official page"; } }

// Documents to keep ready: tick what you have; the count turns green when all are ready.
// Kept for this visit only, on this device.
const DOCS_KEY = "haq.draft.docs";
const docTicks = new Set((() => { try { return JSON.parse(sessionStorage.getItem(DOCS_KEY) || "[]"); } catch { return []; } })());
function markDocs() {
  document.querySelectorAll("[data-doc]").forEach((c) => { c.checked = docTicks.has(c.dataset.doc); c.closest("li").classList.toggle("done", c.checked); });
  document.querySelectorAll("[data-ready]").forEach((el) => {
    const boxes = [...document.querySelectorAll(`[data-doc^="${CSS.escape(el.dataset.ready)}:"]`)];
    const n = boxes.filter((b) => b.checked).length;
    el.textContent = `${n} / ${boxes.length} ${tr("ready")}`;
    el.classList.toggle("all", n === boxes.length && n > 0);
  });
}
function card(s, extra = "") {
  return `<article class="pack scheme">
    <h3>${esc(tr(s.name))}</h3>
    <p class="meta">${esc(tr(s.ministry))}</p>
    <p>${esc(tr(s.benefit))}</p>
    <p><strong>${tr("Cost:")}</strong> ${esc(tr(s.cost))}</p>
    ${extra}
    <div class="sc-block"><h4>${icon("doc")} ${tr("The office will ask for:")} <span class="ready" data-ready="${esc(s.id)}"></span></h4>
      <ul class="sc-docs proof">${s.documents.map((d, i) => `<li><label><input type="checkbox" data-doc="${esc(s.id)}:${i}"> <span>${esc(tr(d))}</span></label></li>`).join("")}</ul></div>
    <div class="sc-block"><h4>${icon("pin")} ${tr("How to apply")}</h4>
      <p>${esc(tr(s.how))}</p>
      <p class="links">${link(s.url, tr("Official page"))}${s.phone ? ` · ${tr("Helpline")} <a href="tel:${esc(s.phone)}"><bdi dir="ltr">${esc(s.phone)}</bdi></a>` : ""}</p></div>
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

// Every answer is optional. Only impossible values are pointed out; with no age
// or work status, results still show, with a tip that those two sharpen the list.
function validateProfile() {
  const pr = readProfile();
  const box = (id) => $(id)?.closest(".field,fieldset,label,div") || $(id);
  const fail = (m, el) => {
    $("error").textContent = m; $("error").hidden = false;
    if (el) {
      el.classList.add("ask-here");
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.querySelector("input,select")?.focus({ preventScroll: true });
      const clear = () => { el.classList.remove("ask-here"); $("error").hidden = true; };
      el.addEventListener("change", clear, { once: true });
      el.addEventListener("input", clear, { once: true });
    }
    return false;
  };
  if (pr.age !== undefined && (pr.age < 0 || pr.age > 120)) return fail("Enter an age between 0 and 120.", box("p-age"));
  if (pr.income !== undefined && pr.income < 0) return fail("Income can't be negative.", box("p-income"));
  $("error").hidden = true;
  return true;
}
$("go").addEventListener("click", () => { $("describe-me")?.applyPending?.(); if (validateProfile()) showResults(true); });
$("edit-answers")?.addEventListener("click", () => { const f = $("p-age"); f?.scrollIntoView({ behavior: "smooth", block: "center" }); f?.focus({ preventScroll: true }); });

function showResults(scroll = true) {
  if (!pack) return;
  const r = matchSchemes(pack, readProfile());
  const checkExtra = (c) => `${c.missing.length ? `<p class="check-note"><strong>${tr("Check:")}</strong> ${c.missing.map((m) => esc(tr(m))).join(" ")}</p>` : ""}${c.note ? `<p class="check-note">${esc(tr(c.note))}</p>` : ""}`;
  const pr = readProfile();
  const sharpen = pr.age === undefined || !pr.work;
  $("out").innerHTML = `
    ${sharpen ? `<p class="tip">${icon("bulb")}${esc(tr("Tip: add your age and work status for a sharper list. Most schemes depend on them."))}</p>` : ""}
    ${r.likely.length ? `<h3 class="group"><span class="pill covered">${tr("You may be eligible")}</span></h3>${r.likely.map((x) => card(x.scheme)).join("")}` : ""}
    ${r.check.length ? `<h3 class="group"><span class="pill partly">${tr("Worth checking")}</span></h3>${r.check.map((x) => card(x.scheme, checkExtra(x))).join("")}` : ""}
    ${!r.likely.length && !r.check.length ? `<p>${tr("No central scheme in Haq's list matched your answers. State schemes may still fit.")}</p>` : ""}
    <p class="pack"><strong>${link(pack.catalogue.url, tr(pack.catalogue.title))}</strong>. ${esc(tr(pack.intro))}</p>
    ${r.no.length ? `<details class="pack"><summary>${tr("Not a match")} (${r.no.length})</summary><ul>${r.no.map((x) => `<li><strong>${esc(tr(x.scheme.name))}:</strong> ${esc(tr(x.why))}</li>`).join("")}</ul></details>` : ""}`;
  $("result").hidden = false;
  markDocs();
  if (scroll) { $("r-title").scrollIntoView({ behavior: "smooth", block: "start" }); $("r-title").focus({ preventScroll: true }); }
}

init();
