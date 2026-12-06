// Check tab: compliance map. Pick industries and regions; Haq lists laws and
// standards that may apply, each with its official source, and a security
// checklist to tick and download. Runs on the device; ticks stay on this phone.
import { mapFor, mapMarkdown } from "./map-engine.js";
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
  $("m-reg").innerHTML = pack.regions.map((r) => `<label class="chip"><input type="checkbox" name="m-reg" value="${esc(r.id)}"> ${esc(r.label)}</label>`).join("");
  $("m-run").addEventListener("click", () => run(true));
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
  addEventListener("haq:lang", () => !$("m-results").hidden && run(false));
  fromLink();
  addEventListener("hashchange", fromLink);
}

// Links such as compliance.html#map&industry=automotive&region=eu,in open a ready map.
function fromLink() {
  const h = new URLSearchParams(location.hash.slice(1));
  if (!h.has("map")) return;
  const ind = (h.get("industry") || "").split(","), reg = (h.get("region") || "").split(",");
  document.querySelectorAll('input[name="m-ind"]').forEach((i) => (i.checked = ind.includes(i.value)));
  document.querySelectorAll('input[name="m-reg"]').forEach((i) => (i.checked = reg.includes(i.value)));
  if (chosen("m-ind").length && chosen("m-reg").length) run(true);
  else $("map").scrollIntoView({ block: "start" });
}

function run(scroll) {
  const err = $("m-error"), ind = chosen("m-ind"), reg = chosen("m-reg");
  err.hidden = true;
  if (!ind.length || !reg.length) { err.textContent = t("Choose at least one industry and one region."); err.hidden = false; return; }
  const r = mapFor(pack, ind, reg);
  const card = (it) => `<article class="map-item">
    <h4>${esc(it.name)}${it.status !== "in-force" ? ` <span class="status-badge">${esc(STATUS[it.status])}</span>` : ""}</h4>
    <p>${esc(it.what)}</p>
    <p class="muted"><strong>May apply if:</strong> <span>${esc(it.applies)}</span></p>
    ${it.dates ? `<p class="small"><strong>Dates:</strong> <span>${esc(it.dates)}</span></p>` : ""}
    <p class="meta"><a href="${esc(it.source)}" target="_blank" rel="noopener noreferrer">Official source</a></p>
  </article>`;
  const group = (title, hint, list) => `<div class="map-group"><h3>${esc(title)} <span class="pill">${list.length}</span></h3><p class="muted">${esc(hint)}</p>${list.length ? list.map(card).join("") : `<p class="muted">${esc("Nothing listed for this choice yet.")}</p>`}</div>`;
  $("m-list").innerHTML =
    (reg.includes("other") ? `<p class="check-note">${esc(pack.other_note)}</p>` : "") +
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
  const md = mapMarkdown(pack, { industries: chosen("m-ind"), regions: chosen("m-reg"), ticks: store.get(), tr: (x) => t(x, pack.i18n), today: new Date().toISOString().slice(0, 10) });
  const url = URL.createObjectURL(new Blob([md], { type: "text/markdown" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: "haq-compliance-checklist.md" });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

init().catch((e) => { const err = $("m-error"); if (err) { err.textContent = e.message; err.hidden = false; } });
