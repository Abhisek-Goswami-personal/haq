// Haq Report page. Nothing typed or added here is stored or sent anywhere.
import { buildReport, drafts } from "./report-engine.js";
import { loadPack, sha256 } from "./common.js";
import { reviewLabel } from "./engine.js";

const PLATFORM_LABEL = { uber: "Uber", linkedin: "LinkedIn", other: "Another platform or app", none: "No platform (in person)" };
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const tel = (n) => `<a href="tel:${esc(n)}">${esc(n)}</a>`;
const link = (url, label) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label || url)}</a>`;

let pack, platforms = {}, files = [], last = null;

async function init() {
  try {
    pack = await loadPack("packs/report/india.json");
    for (const id of ["uber", "linkedin"]) platforms[id] = await loadPack(`packs/platforms/${id}.json`);
  } catch (e) {
    return showError(`${e.message} If you opened this file directly, run it from a local server (see the README).`);
  }
  $("incidents").innerHTML = pack.incidents.map((inc, i) => `
    <label class="choice"><input type="radio" name="incident" value="${esc(inc.id)}"${i === 0 ? " checked" : ""}>
      <span><strong>${esc(inc.title)}</strong><br><span class="muted">${esc(inc.example)}</span></span></label>`).join("");
  $("questions").innerHTML += pack.questions.map((q) => `
    <label class="check"><input type="checkbox" name="q" value="${esc(q.id)}"> ${esc(q.text)}</label>`).join("");
  $("pack-review").textContent = `Rule pack: ${pack.name}, v${pack.version}, ${pack.status === "verified" ? "verified" : "community draft"}. ${reviewLabel(pack)}.`;
  document.querySelectorAll('input[name="incident"]').forEach((r) => r.addEventListener("change", renderPlatforms));
  renderPlatforms();
}

function renderPlatforms() {
  const inc = pack.incidents.find((i) => i.id === currentIncident());
  $("platforms").innerHTML = inc.platforms.map((p, i) => `
    <label class="chip"><input type="radio" name="platform" value="${p}"${i === 0 ? " checked" : ""}> ${esc(PLATFORM_LABEL[p])}</label>`).join("");
  document.querySelectorAll('input[name="platform"]').forEach((r) => r.addEventListener("change", renderServices));
  renderServices();
}

// Some platforms have several services (Uber: rides, Uber Eats) with different routes.
function renderServices() {
  const services = platforms[currentPlatform()]?.services;
  $("services-wrap").hidden = !services;
  $("services").innerHTML = services ? Object.entries(services).map(([id, s], i) => `
    <label class="chip"><input type="radio" name="service" value="${esc(id)}"${i === 0 ? " checked" : ""}> ${esc(s.label)}</label>`).join("") : "";
}
const currentService = () => document.querySelector('input[name="service"]:checked')?.value || null;

const currentIncident = () => document.querySelector('input[name="incident"]:checked').value;
const currentPlatform = () => document.querySelector('input[name="platform"]:checked').value;

// ----- Evidence files: fingerprint locally -----
$("files").addEventListener("change", async (e) => {
  for (const f of e.target.files) {
    const hash = await sha256(await f.arrayBuffer());
    files.push({ file: f, name: f.name, type: f.type || "unknown", size: f.size, modified: new Date(f.lastModified), added: new Date(), sha256: hash, url: f.type.startsWith("image/") ? URL.createObjectURL(f) : null });
  }
  e.target.value = "";
  renderFiles();
});

function renderFiles() {
  $("file-count").textContent = files.length ? `${files.length} file${files.length > 1 ? "s" : ""} added` : "";
  $("file-list").innerHTML = files.map((f, i) => `
    <li>${f.url ? `<img src="${f.url}" alt="">` : '<span class="ficon" aria-hidden="true">📄</span>'}
      <div><strong>${esc(f.name)}</strong> <span class="muted">${(f.size / 1024).toFixed(0)} KB · modified ${f.modified.toLocaleString()}</span>
      <br><code title="SHA-256 fingerprint">${f.sha256}</code></div>
      <button type="button" class="btn ghost small" data-remove="${i}" aria-label="Remove ${esc(f.name)}">Remove</button></li>`).join("");
  $("file-list").querySelectorAll("[data-remove]").forEach((b) => b.addEventListener("click", () => {
    const f = files.splice(Number(b.dataset.remove), 1)[0];
    if (f.url) URL.revokeObjectURL(f.url);
    renderFiles();
  }));
}

// ----- Build the route -----
function details() {
  const v = (id) => $(id).value.trim();
  return { date: v("d-date"), time: v("d-time"), place: v("d-place"), reference: v("d-reference"), otherPerson: v("d-other"), whatHappened: v("d-what"), witnesses: v("d-witnesses"), ticket: v("d-ticket"), yourName: v("d-name"), contact: v("d-contact"), lawyer: v("d-lawyer") };
}

$("go").addEventListener("click", () => {
  $("error").hidden = true;
  const answers = Object.fromEntries([...document.querySelectorAll('input[name="q"]')].map((c) => [c.value, c.checked]));
  const choice = currentPlatform();
  const report = buildReport({ pack, platform: platforms[choice] || null, platformChoice: choice, incidentId: currentIncident(), answers, service: currentService() });
  const d = details();
  last = { report, answers, details: d, drafts: drafts(report, d), choice };
  render(last);
  $("result").hidden = false;
  $("r-title").scrollIntoView({ behavior: "smooth", block: "start" });
});

function render({ report, drafts: dr }) {
  const lawItems = report.laws.map((l) => `<li><strong>${esc(l.ref)}</strong>${l.old ? ` <span class="muted">(earlier ${esc(l.old)})</span>` : ""}: ${esc(l.title)}${l.note ? `<br><span class="muted">${esc(l.note)}</span>` : ""}</li>`).join("");
  const draftFor = { platform_report: "platform", platform_grievance: "grievance", police: "police" };
  const routeItems = report.routes.map((r, i) => `
    <li class="route${r.id === "emergency" ? " urgent" : ""}">
      <h4>${i + 1}. ${esc(r.title)}</h4>
      <p>${esc(r.text)}</p>
      ${r.steps.length ? `<ol class="steps">${r.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>` : ""}
      ${r.email ? `<p class="email">Email: <a href="mailto:${esc(r.email)}?subject=${encodeURIComponent("Grievance: " + report.incident.title)}">${esc(r.email)}</a>${r.emailNote ? `<br><span class="muted">${esc(r.emailNote)}</span>` : ""}</p>` : ""}
      ${r.deadline ? `<p class="deadline"><strong>Deadline:</strong> ${esc(r.deadline)}</p>` : ""}
      <p class="links">${r.phone ? `Call ${tel(r.phone)}` : ""}${r.phone && r.url ? " · " : ""}${r.url ? link(r.url, "Open the official page") : ""}${r.extraUrl ? ` · ${link(r.extraUrl.url, r.extraUrl.label)}` : ""}</p>
      ${draftFor[r.id] ? `<details class="draft"><summary>Draft to copy</summary><pre id="draft-${r.id}">${esc(dr[draftFor[r.id]])}</pre><button type="button" class="btn ghost small" data-copy="draft-${r.id}">Copy draft</button></details>` : ""}
    </li>`).join("");
  const rules = report.platformRules.length ? `
    <article class="pack"><h3>${esc(report.platformName)}'s own rules</h3>
      <ul>${report.platformRules.map((r) => `<li><strong>${esc(r.title)}:</strong> ${esc(r.text)} ${link(r.source, "Source")}</li>`).join("")}</ul></article>` : "";
  const aid = report.legalAid;

  $("out").innerHTML = `
    ${report.service && !report.service.available ? `<p class="notice svc"><strong>${esc(report.service.label)}:</strong> ${esc(report.service.note)}</p>` : ""}
    ${report.emergency ? '<p class="emergency inline"><strong>Someone is in danger: call 112 first.</strong> Everything below can wait.</p>' : ""}
    <article class="pack"><h3>What the law may say</h3>
      ${lawItems ? `<ul>${lawItems}</ul>` : "<p>No specific section matched your answers. The routes below still apply.</p>"}
      <p class="muted">These sections <em>may</em> apply. Only the police and courts decide what an offence is. Old IPC numbers are shown because many people still use them.</p></article>
    ${rules}
    <article class="pack"><h3>Your route, step by step</h3><ol class="routes">${routeItems}</ol></article>
    <article class="pack aid"><h3>Free legal help</h3>
      <p>${esc(aid.name)}: call ${tel(aid.phone)} or ${link(aid.apply_url, "apply online")}. You may be eligible if you are one of:</p>
      <ul>${aid.eligible.map((e) => `<li>${esc(e)}</li>`).join("")}</ul></article>
    <article class="pack"><h3>Keep your evidence safe</h3>
      <p>${esc(report.evidence.law)}</p><ul>${report.evidence.tips.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></article>`;

  $("out").querySelectorAll("[data-copy]").forEach((b) => b.addEventListener("click", async () => {
    await navigator.clipboard.writeText($(b.dataset.copy).textContent);
    b.textContent = "Copied";
    setTimeout(() => (b.textContent = "Copy draft"), 1500);
  }));
}

// ----- Evidence pack: print to PDF, or download one self-contained file -----
function packHtml(data, imgSrc) {
  const { report, answers, details: d } = data;
  const yes = pack.questions.filter((q) => answers[q.id]).map((q) => `<li>${esc(q.text)} <strong>Yes</strong></li>`).join("");
  const row = (k, v) => (v ? `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>` : "");
  return `
  <h1>Evidence pack</h1>
  <p class="small">Made with Haq on ${esc(new Date().toLocaleString())}. Haq shows legal information as per law; it is not legal advice.</p>
  <h2>Incident</h2>
  <table>${row("Type", report.incident.title)}${row("Platform", PLATFORM_LABEL[data.choice] + (report.service ? ` (${report.service.label})` : ""))}${row("Date and time", [d.date, d.time].filter(Boolean).join(" "))}${row("Place or platform", d.place)}${row("Reference", d.reference)}${row("Person involved", d.otherPerson)}${row("Witnesses", d.witnesses)}${row("Platform ticket", d.ticket)}${row("Reported by", d.yourName)}${row("Reviewed by lawyer", d.lawyer)}</table>
  ${d.whatHappened ? `<h2>What happened</h2><p class="pre">${esc(d.whatHappened)}</p>` : ""}
  ${yes ? `<h2>Facts confirmed</h2><ul>${yes}</ul>` : ""}
  <h2>Laws that may apply</h2>
  <ul>${report.laws.map((l) => `<li>${esc(l.ref)}${l.old ? ` (earlier ${esc(l.old)})` : ""}: ${esc(l.title)}</li>`).join("") || "<li>None matched the answers given.</li>"}</ul>
  <h2>Files and fingerprints</h2>
  <p class="small">A SHA-256 fingerprint changes if even one byte of a file changes. Recompute it on the original file to show it is unchanged. In court, electronic records need a certificate under Section 63 of the Bharatiya Sakshya Adhiniyam.</p>
  <table><tr><th>File</th><th>Added</th><th>SHA-256</th></tr>${data.files.map((f) => `<tr><td>${esc(f.name)}<br><span class="small">${esc(f.type)}, ${f.size} bytes, modified ${esc(f.modified.toLocaleString())}</span></td><td>${esc(f.added.toLocaleString())}</td><td class="hash">${f.sha256}</td></tr>`).join("") || '<tr><td colspan="3">No files added.</td></tr>'}</table>
  ${data.files.filter((f) => imgSrc(f)).map((f) => `<figure><img src="${imgSrc(f)}" alt="${esc(f.name)}"><figcaption>${esc(f.name)}</figcaption></figure>`).join("")}`;
}

$("print").addEventListener("click", () => {
  if (!last) return;
  $("pack-print").innerHTML = packHtml({ ...last, files }, (f) => f.url);
  window.print();
});

const dataUrl = (file) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(file); });

$("dl-html").addEventListener("click", async () => {
  if (!last) return;
  const urls = new Map();
  for (const f of files) if (f.url && f.size < 8 * 1024 * 1024) urls.set(f, await dataUrl(f.file));
  const body = packHtml({ ...last, files }, (f) => urls.get(f));
  const css = "body{font:15px/1.5 system-ui,sans-serif;max-width:820px;margin:24px auto;padding:0 16px;color:#06222e}h1{margin-bottom:4px}table{border-collapse:collapse;width:100%;margin:8px 0}th,td{border:1px solid #b9dbe6;padding:6px 8px;text-align:left;vertical-align:top}.hash{font:12px monospace;word-break:break-all}.small{color:#3d5864;font-size:13px}.pre{white-space:pre-wrap}figure{margin:16px 0}img{max-width:100%;border:1px solid #b9dbe6}";
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Evidence pack</title><style>${css}</style></head><body>${body}</body></html>`;
  const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: `haq-evidence-pack-${new Date().toISOString().slice(0, 10)}.html` });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
});

function showError(msg) { $("error").textContent = msg; $("error").hidden = false; }

init();
