// Haq browser app. Everything runs locally; the only requests are for the
// rule packs and the sample notice, from this same site.
import { checkText, cleanText } from "./engine.js";
import { loadPack as loadChecked, savePdf } from "./common.js";
import { t } from "./i18n.js";

const PACKS = { gdpr: "packs/compliance/gdpr.json", dpdp: "packs/compliance/dpdp.json" };
const LABEL = { covered: "Covered", partly: "Partly covered", missing: "Missing", "not-found": "Not found (may not apply)" };
const DISCLAIMER = "Haq shows legal information as per law. It is not legal advice. Check every result and act at your own discretion; for serious or sensitive matters, consult a lawyer or free legal aid.";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
let lastReports = [], sourceName = "pasted text", cache = {};

async function loadPack(key) {
  if (!cache[key]) cache[key] = await loadChecked(PACKS[key]);
  return cache[key];
}

$("file").addEventListener("change", async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  // A PDF or a screenshot of a notice is read on this device (the same reader as Scam and Report); other files are read as text.
  const pdf = f.type === "application/pdf" || /\.pdf$/i.test(f.name), img = /^image\//.test(f.type), say = (m) => { $("filename").textContent = m; };
  let raw = "";
  try {
    if (pdf || img) say(t("Reading on this device…"));
    if (pdf) { const { pdfText } = await import("./phone/lib/pdftext.js"); raw = String((await pdfText(await f.arrayBuffer())) || ""); }
    else if (img) { const { ocrImage, ocrClose } = await import("./phone/lib/ocr.js"); try { raw = (await ocrImage(f, { lang: document.documentElement.lang || "en" })).text; } finally { await ocrClose(); } }
    else raw = await f.text();
  } catch (err) { e.target.value = ""; return say(err.plain ? t(err.plain) : pdf || img ? t("No words could be read. Paste the text instead.") : String(err.message || err)); } // too big, too slow or unreadable: say so plainly
  e.target.value = ""; // the same file can be chosen again
  if ((pdf || img) && !raw.trim()) return say(t(pdf ? "This PDF has no text Haq can read. Add a screenshot of it, or paste the text." : "No words could be read. Paste the text instead."));
  const text = cleanText(raw, /\.html?$/i.test(f.name)).trim();
  $("notice").value = img && $("notice").value.trim() ? `${$("notice").value.trim()}\n\n${text}` : text; // a long notice can be added one screenshot at a time
  sourceName = f.name;
  say(`Loaded ${f.name}` + (pdf || img ? `. ${t("Read on this device. OCR can misread letters, so check it yourself.")}` : ""));
});

$("sample").addEventListener("click", async () => {
  let text = "";
  try {
    const res = await fetch("../examples/sample-privacy-notice.md");
    if (res.ok) text = await res.text();
  } catch { /* offline and not cached yet */ }
  if (!text || /^\s*<!doctype/i.test(text)) return showError("The sample notice isn't available offline yet. Connect once and try again.");
  $("notice").value = text;
  sourceName = "sample-privacy-notice.md";
  $("filename").textContent = "Loaded the sample notice for a fictional app";
});

$("notice").addEventListener("input", () => { sourceName = "pasted text"; });

$("run").addEventListener("click", async () => {
  const err = $("error");
  err.hidden = true;
  const text = $("notice").value.trim();
  const chosen = [...document.querySelectorAll('input[name="pack"]:checked')].map((i) => i.value);
  if (!text) return showError("Paste a privacy notice or open a file first.");
  if (!chosen.length) return showError("Choose at least one law.");
  try {
    const packs = await Promise.all(chosen.map(loadPack));
    lastReports = packs.map((p) => checkText(text, p));
    render();
    $("results").hidden = false;
    $("step3").scrollIntoView({ behavior: "smooth", block: "start" });
    $("step3").focus({ preventScroll: true });
  } catch (e) {
    showError("No internet right now. In danger, tap SOS. Lost money, tap Cyber fraud.");
  }
  function showError(msg) { err.textContent = msg; err.hidden = false; }
});

$("onlyfix").addEventListener("change", render);

function render() {
  const onlyFix = $("onlyfix").checked;
  $("report").innerHTML = lastReports.map((rep) => {
    const p = rep.pack, s = rep.summary;
    const rules = rep.rules.filter((r) => !onlyFix || r.status === "missing" || r.status === "partly");
    return `<article class="pack">
      <h3>${esc(p.name)}${p.status === "community-draft" ? '<span class="status-badge" title="Written from official sources and checked against them every week; not yet reviewed by a lawyer.">Checked against official sources</span>' : ""}</h3>
      <p class="meta">Rules version ${esc(p.version)} · ${esc(p.review_label)} · <a href="${esc(p.source)}" target="_blank" rel="noopener noreferrer">official text</a>${p.note ? `<br>${esc(p.note)}` : ""}</p>
      <div class="score">
        <span class="pill covered">${s.covered} of ${s.total} covered</span>
        <span class="pill partly">${s.partly} partly</span>
        <span class="pill missing">${s.missing} missing</span>
        ${s["not-found"] ? `<span class="pill not-found">${s["not-found"]} may not apply</span>` : ""}
      </div>
      ${rules.length ? rules.map(ruleHtml).join("") : '<p class="muted">Nothing to fix in this pack.</p>'}
    </article>`;
  }).join("");
}

function ruleHtml(r) {
  const open = r.status === "missing" || r.status === "partly" ? " open" : "";
  const checks = r.checks.map((c) => c.found
    ? `<p class="ev"><strong>${esc(c.name)}:</strong> found. <q class="notranslate">${esc(c.evidence)}</q></p>`
    : `<p class="ev"><strong>${esc(c.name)}:</strong> not found.</p>`).join("");
  return `<details class="rule"${open}>
    <summary><span class="pill ${r.status}">${LABEL[r.status]}</span><span class="rid">${esc(r.id)}</span> ${esc(r.title)} <span class="ref">${esc(r.reference)}</span></summary>
    <div class="body"><p>${esc(r.explain)}</p>${checks}${r.status === "covered" ? "" : `<p class="fix"><strong>Fix tip:</strong> ${esc(r.fix)}</p>`}</div>
  </details>`;
}

function toMarkdown(reports) {
  const out = ["# Haq compliance report", "", `Checked: **${sourceName}**`, "", `> ${DISCLAIMER}`, ""];
  for (const rep of reports) {
    const p = rep.pack, s = rep.summary;
    out.push(`## ${p.name}`, "", `**${s.covered} of ${s.total} covered, ${s.partly} partly, ${s.missing} missing.** Rules version ${p.version}. ${p.review_label}. Source: ${p.source}`, "");
    if (p.note) out.push(`*${p.note}*`, "");
    out.push("| Status | Rule | Reference |", "| --- | --- | --- |");
    rep.rules.forEach((r) => out.push(`| ${LABEL[r.status]} | ${r.id}: ${r.title} | ${r.reference} |`));
    out.push("");
    for (const r of rep.rules) {
      out.push(`### ${r.id}: ${r.title} (${r.reference})`, "", `Status: **${LABEL[r.status]}**. ${r.explain}`, "");
      r.checks.forEach((c) => out.push(c.found ? `- **${c.name}:** found. *"${c.evidence}"*` : `- **${c.name}:** not found.`));
      if (r.status !== "covered") out.push("", `**Fix tip:** ${r.fix}`);
      out.push("");
    }
  }
  return out.join("\n");
}

function download(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
$("dl-md").addEventListener("click", () => savePdf("Haq privacy notice report", toMarkdown(lastReports)));
$("dl-json").addEventListener("click", () => download("haq-report.json", JSON.stringify(lastReports, null, 2), "application/json"));
