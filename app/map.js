// Check tab: compliance map. Pick industries and regions; Haq lists laws and
// standards that may apply, each with its official source, and a security
// checklist to tick and download. Runs on the device; ticks stay on this phone.
import { guessHome, mapFor, mapMarkdown, notesFor, regionsFor, whyFor } from "./map-engine.js";
import { loadPack } from "./common.js";
import { addDictionary, t } from "./i18n.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const KEY = "haq.map.ticks";
let pack;

const store = {
  get() { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } },
  set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode: ticks last for this visit */ } },
};
const chosen = (name) => [...document.querySelectorAll(`input[name="${name}"]:checked`)].map((i) => i.value);
const STATUS = { "in-force": "In force", phased: "Coming in stages", proposed: "Proposed, not final" };

async function init() {
  if (!$("map")) return;
  pack = await loadPack("packs/map/world.json");
  addDictionary(pack.i18n);
  $("m-ind").innerHTML = pack.industries.map((i) => `<label class="chip"><input type="checkbox" name="m-ind" value="${esc(i.id)}"> ${esc(i.label)}</label>`).join("");
  $("m-home").innerHTML = pack.regions.map((r) => `<label class="chip"><input type="radio" name="m-home" value="${esc(r.id)}"${r.id === guessHome() ? " checked" : ""}> ${esc(r.label)}</label>`).join("");
  $("m-cli").innerHTML = `<label class="chip"><input type="checkbox" name="m-cli" value="same" checked> <span>Only my region</span></label>` +
    pack.regions.map((r) => `<label class="chip"><input type="checkbox" name="m-cli" value="${esc(r.id)}"> ${esc(r.label)}</label>`).join("") +
    `<label class="chip"><input type="checkbox" name="m-cli" value="all"> <span>All of these</span></label>`;
  $("m-home").addEventListener("change", changed);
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
  $("m-print").addEventListener("click", () => { document.body.classList.add("print-map"); print(); });
  addEventListener("afterprint", () => document.body.classList.remove("print-map"));
  $("m-check").addEventListener("change", (e) => {
    if (!e.target.matches("input[data-tick]")) return;
    const ticks = new Set(store.get());
    e.target.checked ? ticks.add(e.target.dataset.tick) : ticks.delete(e.target.dataset.tick);
    store.set([...ticks]);
    count();
  });
  addEventListener("haq:lang", () => { scope(); if (!$("m-results").hidden) run(false); });
  fromLink();
  addEventListener("hashchange", fromLink);
}

const home = () => (document.querySelector('input[name="m-home"]:checked') || {}).value || "in";
// Client regions other than the company's own; an empty list means "only my region".
const clients = () => chosen("m-cli").filter((c) => !["same", "all", home()].includes(c));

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
  regs.forEach((b) => { const own = b.value === home(); b.disabled = own; if (own) b.checked = !boxes.find((x) => x.value === "same").checked; b.closest("label").classList.toggle("own", own); });
  const away = regs.filter((b) => b.value !== home());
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
  const away = clients();
  $("m-scope").textContent = away.length
    ? `${t("Laws for", pack.i18n)} ${name(home())} + ${away.map(name).join(", ")}`
    : `${t("Laws for", pack.i18n)} ${name(home())}`;
}

// Links such as compliance.html#map&industry=tech&home=in&clients=eu,uk open a ready map.
// Older links with region=eu,in still work: India (or the first region) is the company's.
function fromLink() {
  const h = new URLSearchParams(location.hash.slice(1));
  if (!h.has("map")) return;
  const ind = (h.get("industry") || "").split(",");
  let hm = h.get("home"), cl = (h.get("clients") || "").split(",").filter(Boolean);
  if (!hm && h.get("region")) { const reg = h.get("region").split(","); hm = reg.includes("in") ? "in" : reg[0]; cl = reg.filter((r) => r !== hm); }
  if (cl.includes("all")) cl = pack.regions.map((r) => r.id);
  document.querySelectorAll('input[name="m-ind"]').forEach((i) => (i.checked = ind.includes(i.value)));
  if (hm) document.querySelectorAll('input[name="m-home"]').forEach((i) => (i.checked = i.value === hm));
  document.querySelectorAll('input[name="m-cli"]').forEach((i) => (i.checked = i.value === "same" ? !cl.some((c) => c !== hm) : cl.includes(i.value)));
  syncClients();
  if (chosen("m-ind").length) run(true);
  else $("map").scrollIntoView({ block: "start" });
}

function run(scroll) {
  const err = $("m-error"), ind = chosen("m-ind"), hm = home(), away = clients(), reg = regionsFor(hm, away);
  err.hidden = true;
  if (!ind.length) { err.textContent = t("Choose at least one industry.", pack.i18n); err.hidden = false; return; }
  const r = mapFor(pack, ind, reg);
  const notes = notesFor(pack, hm, away);
  const card = (it) => `<article class="map-item">
    <h4>${esc(it.name)}${it.status !== "in-force" ? ` <span class="status-badge">${esc(STATUS[it.status])}</span>` : ""}${it.kind === "law" ? ` <span class="why-badge ${whyFor(it, hm)}">${esc(whyFor(it, hm) === "home" ? "Where your company is" : "Where your clients are")}</span>` : ""}</h4>

    <p>${esc(it.what)}</p>
    ${notes.filter((n) => n.item === it.id).map((n) => `<p class="check-note rule-note small">${esc(n.text)} <a href="${esc(n.source)}" target="_blank" rel="noopener noreferrer">${esc("Read the law")}</a></p>`).join("")}
    <p class="muted"><strong>May apply if:</strong> <span>${esc(it.applies)}</span></p>
    ${it.dates ? `<p class="small"><strong>Dates:</strong> <span>${esc(it.dates)}</span></p>` : ""}
    ${it.evidence ? `<p class="needs"><b>${esc("An auditor will ask for:")}</b> <span>${esc(it.evidence)}</span></p>` : ""}
    <p class="meta"><a href="${esc(it.source)}" target="_blank" rel="noopener noreferrer">Official source</a></p>
  </article>`;
  const group = (title, hint, list) => `<div class="map-group"><h3>${esc(title)} <span class="pill">${list.length}</span></h3><p class="muted">${esc(hint)}</p>${list.length ? list.map(card).join("") : `<p class="muted">${esc("Nothing listed for this choice yet.")}</p>`}</div>`;
  $("m-list").innerHTML =
    (notes.some((n) => !n.item) ? `<div class="map-notes"><h3>${esc("Why other countries' laws can apply to you")}</h3>${notes.filter((n) => !n.item).map((n) => `<p class="check-note">${esc(n.text)}${n.source ? ` <a href="${esc(n.source)}" target="_blank" rel="noopener noreferrer">${esc("Read the law")}</a>` : ""}</p>`).join("")}</div>` : "") +
    group("Laws that may apply", "Rules you may have to follow. Each depends on your size, data and activities.", r.laws) +
    group("Standards customers often ask for", "Voluntary, but often needed to win deals or tenders.", r.standards);
  const ticks = new Set(store.get());
  $("m-check").innerHTML = pack.checklist.map((g, gi) => `<fieldset class="map-check"><legend>${esc(g.title)}</legend>${g.items.map((x, xi) => `<label class="check"><input type="checkbox" data-tick="${gi}.${xi}"${ticks.has(`${gi}.${xi}`) ? " checked" : ""}> <span>${esc(x)}</span></label>`).join("")}</fieldset>`).join("") +
    `<p class="small">Where to watch for vulnerabilities: ${pack.checklist_sources.map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" class="notranslate">${esc(new URL(u).hostname.replace(/^www\./, ""))}</a>`).join(" · ")}</p>`;
  count();
  $("m-results").hidden = false;
  if (scroll) $("m-res-h").scrollIntoView({ behavior: "smooth", block: "start" });
}

function count() {
  const all = document.querySelectorAll("#m-check input[data-tick]"), done = [...all].filter((i) => i.checked).length;
  $("m-count").textContent = `${done} of ${all.length} done`;
}

function download() {
  const md = mapMarkdown(pack, { industries: chosen("m-ind"), home: home(), clients: clients(), ticks: store.get(), tr: (x) => t(x, pack.i18n), today: new Date().toISOString().slice(0, 10) });
  const url = URL.createObjectURL(new Blob([md], { type: "text/markdown" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: "haq-compliance-checklist.md" });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

init().catch((e) => { const err = $("m-error"); if (err) { err.textContent = e.message; err.hidden = false; } });
