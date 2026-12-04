// "See how Haq works": an interactive walk-through on the home page.
// It runs the real report engine on real sample cases, so what it shows is
// exactly what the Report page would show. Nothing is sent anywhere.
import { buildReport, tokensFor, EXAMPLES } from "./report-engine.js";
import { loadPack } from "./common.js";

const CASES = ["uber-driver", "instagram-teen", "street-assault", "couple-attacked"];
const STEPS = [
  { title: "You answer a few questions", lead: "Where it happened, what happened and who was affected. Every answer stays in your browser." },
  { title: "Haq reads its rule pack", lead: "Your answers become simple tags. Haq compares them with plain, published rules, after checking the pack's fingerprint." },
  { title: "You see the laws and the route", lead: "The laws that may apply, and where to go first, then next, with official deadlines." },
  { title: "You check it and file it yourself", lead: "Haq prepares the complaints. You read them, change anything, and send them from your own email, app or portal." },
];

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const chips = (list) => list.map((t) => `<li>${esc(t)}</li>`).join("");

let pack, platforms = {}, current = null, step = 0, timer = null;

async function init() {
  const box = $("how");
  if (!box) return;
  try {
    pack = await loadPack("packs/report/india.json");
    const ids = [...new Set(CASES.map((id) => EXAMPLES.find((e) => e.id === id).platform).filter(Boolean))];
    for (const id of ids) platforms[id] = await loadPack(`packs/platforms/${id}.json`);
  } catch {
    box.hidden = true;
    return;
  }
  $("how-cases").innerHTML = CASES.map((id, i) => {
    const x = EXAMPLES.find((e) => e.id === id);
    return `<button type="button" class="how-case" data-case="${id}" aria-pressed="${i === 0}">${esc(x.label)}</button>`;
  }).join("");
  $("how-steps").innerHTML = STEPS.map((s, i) => `<li><button type="button" data-step="${i}"><span class="dot">${i + 1}</span><span class="lbl">${esc(s.title)}</span></button></li>`).join("");

  $("how-cases").addEventListener("click", (e) => { const b = e.target.closest("[data-case]"); if (b) { stop(); pick(b.dataset.case); } });
  $("how-steps").addEventListener("click", (e) => { const b = e.target.closest("[data-step]"); if (b) { stop(); show(Number(b.dataset.step)); } });
  $("how-next").addEventListener("click", () => { stop(); show(Math.min(step + 1, STEPS.length - 1)); });
  $("how-back").addEventListener("click", () => { stop(); show(Math.max(step - 1, 0)); });
  $("how-play").addEventListener("click", () => (timer ? stop() : play()));
  pick(CASES[0]);
  box.hidden = false;
}

function pick(id) {
  const x = EXAMPLES.find((e) => e.id === id);
  const platform = x.platform ? platforms[x.platform] : null;
  current = { x, platform, report: buildReport({ pack, platform, place: x.place, types: x.types, victims: x.victims, answers: x.answers, service: x.service }) };
  document.querySelectorAll(".how-case").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.case === id)));
  $("how-try").href = `report.html#example=${encodeURIComponent(id)}`;
  show(0);
}

function play() {
  $("how-play").textContent = "⏸ Pause";
  show(0);
  timer = setInterval(() => (step >= STEPS.length - 1 ? stop() : show(step + 1)), 3500);
}
function stop() {
  clearInterval(timer);
  timer = null;
  $("how-play").textContent = "▶ Play";
}

function show(i) {
  step = i;
  document.querySelectorAll("#how-steps li").forEach((li, n) => li.classList.toggle("on", n === i));
  document.querySelectorAll("#how-steps li").forEach((li, n) => li.classList.toggle("done", n < i));
  $("how-back").disabled = i === 0;
  $("how-next").disabled = i === STEPS.length - 1;
  const { x, platform, report } = current;
  const label = (list, id) => (list.find((v) => v.id === id) || { label: id }).label;
  let body = "";

  if (i === 0) {
    const where = x.place === "app" ? `On an app: ${platform ? platform.short_name || platform.name : "an app"}` : "In person";
    const yes = pack.questions.filter((q) => x.answers[q.id]).map((q) => q.text.replace(/\?$/, ": yes"));
    body = `<dl class="how-dl">
      <dt>Where</dt><dd>${esc(where)}</dd>
      <dt>What</dt><dd><ul class="how-tags">${chips(x.types.map((t) => label(pack.types, t)))}</ul></dd>
      <dt>Who</dt><dd><ul class="how-tags">${chips(x.victims.map((v) => label(pack.victims, v)))}</ul></dd>
      ${yes.length ? `<dt>Quick questions</dt><dd><ul class="how-tags">${chips(yes)}</ul></dd>` : ""}
    </dl>`;
  } else if (i === 1) {
    const tokens = [...tokensFor({ place: x.place, types: x.types, victims: x.victims, answers: x.answers, platform })];
    body = `<p>Your answers as tags:</p><ul class="how-tags code">${chips(tokens)}</ul>
      <p>Rule pack <b>${esc(pack.name)}</b>, version ${esc(pack.version)}: <b>${report.laws.length}</b> of ${pack.laws.length} laws and <b>${report.routes.length}</b> routes match these tags.</p>`;
  } else if (i === 2) {
    const dl = report.routes.find((r) => r.deadline);
    body = `<div class="how-cols"><div><h4>Laws that may apply</h4><ul class="how-list">${report.laws.slice(0, 6).map((l) => `<li><b>${esc(l.ref)}</b> ${esc(l.title)}</li>`).join("")}</ul>${report.laws.length > 6 ? `<p class="muted small">and ${report.laws.length - 6} more</p>` : ""}</div>
      <div><h4>Your route, in order</h4><ol class="how-list">${report.routes.slice(0, 6).map((r) => `<li>${esc(r.title)}</li>`).join("")}</ol></div></div>
      ${dl ? `<p class="muted small">Haq shows official deadlines too, for example: ${esc(dl.deadline)}</p>` : ""}`;
  } else {
    body = `<ul class="how-list">
      <li>Ready complaints for ${esc(report.platformName ? `${report.platformName}, its grievance officer, ` : "")}the police and free legal aid.</li>
      <li>You choose which laws to include, and whether you or a lawyer reviews it.</li>
      <li>Email complaints open in your own email app; portals open for you to paste into. Or save everything as a PDF.</li>
    </ul>
    <p class="how-meter"><span aria-hidden="true">🔒</span> Sent to Haq while you did all this: <b>0 bytes</b>.</p>`;
  }
  $("how-panel").innerHTML = `<h3>${i + 1}. ${esc(STEPS[i].title)}</h3><p class="muted">${esc(STEPS[i].lead)}</p>${body}`;
}

init();
