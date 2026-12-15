// "See how Haq works": an interactive walk-through on the home page, for all
// three modules. It runs the real engines on real sample cases, so what it
// shows is exactly what the module would show. Nothing is sent anywhere.
import { icon } from "./icons.js";
import { buildReport, tokensFor, whoText, matches, EXAMPLES } from "./report-engine.js";
import { mapFor, regionsFor, clockItems, clockFor } from "./map-engine.js";
import { matchSchemes } from "./benefits-engine.js";
import { checkText } from "./engine.js";
import { loadPack } from "./common.js";
import { addDictionary, t } from "./i18n.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const chips = (list, cls = "") => `<ul class="how-tags ${cls}">${list.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>`;
const meter = `<p class="how-meter">${icon("lock")} Sent to Haq while you did all this: <b>0 bytes</b>.</p>`;

// Two short sample notices for the privacy check demo.
const NOTICES = [
  { id: "shop", label: "A small online shop", text: "Privacy policy. We collect your name, phone number and address when you place an order. We use them to deliver your order. Contact us at help@example-shop.in." },
  { id: "app", label: "A fuller app notice", text: "Privacy notice. We collect your name, email address and phone number to create your account and send order updates, with your consent. You can withdraw consent at any time in Settings, as easily as you gave it. We keep your data for 3 years after your last order, then delete it. You can access, correct and erase your data, and nominate another person to use these rights. To raise a grievance, write to our grievance officer at privacy@example.app; we respond within 30 days. You may also complain to the Data Protection Board of India." },
];

const data = { report: null, platforms: {}, benefits: null, dpdp: null, map: null };

const MODULES = {
  report: {
    steps: [
      ["You answer a few questions", "Where it happened, what happened and who was affected. Every answer stays in your browser."],
      ["Haq reads its rule pack", "Your answers become simple tags. Haq compares them with published rules, after checking the pack's fingerprint."],
      ["You see the laws and the route", "The laws that may apply, what the police will want for each, and where to go first, then next."],
      ["You build proof and send it yourself", "A checklist and a shield show what makes your case stronger. Complaints, the FIR form and e-FIR steps are ready, and you send them."],
    ],
    cases: () => ["uber-driver", "instagram-teen", "street-assault", "couple-attacked"].map((id) => ({ id, label: EXAMPLES.find((e) => e.id === id).label })),
    try: (id) => `report.html#example=${encodeURIComponent(id)}`,
    tryLabel: "Try this case in Report",
  },
  benefits: {
    steps: [
      ["You answer a few questions", "Age, work, income and a few yes or no questions. Skip anything you'd rather not say."],
      ["Haq checks every scheme's rules", "Each scheme has published rules. Haq checks each one: it fits, it doesn't, or Haq needs more information."],
      ["You see your schemes", "Sorted by how likely you are to qualify, with the reason when one doesn't fit."],
      ["You apply yourself", "Haq lists the documents to keep ready and the official page. Nobody may charge you for a free scheme."],
    ],
    cases: () => (data.benefits.examples || []).slice(0, 4).map((x) => ({ id: x.id, label: x.label })),
    try: (id) => `benefits.html#example=${encodeURIComponent(id)}`,
    tryLabel: "Try this person in Schemes",
  },
  compliance: {
    steps: [
      ["You paste a privacy notice", "From your website or app. It's checked in your browser and never uploaded."],
      ["Haq checks it rule by rule", "Each rule shows as covered, partly covered or missing, with the sentence that matched and a fix tip."],
      ["You map the laws for your business", "Pick where your company and clients are. Haq lists the laws and standards that may apply, and what an auditor will ask for."],
      ["Had a breach? The clock starts", "Enter when you found out. Haq shows who to tell and by when, soonest first, and adds every deadline to your calendar."],
    ],
    cases: () => NOTICES.map(({ id, label }) => ({ id, label })),
    try: () => "compliance.html",
    tryLabel: "Open Check",
  },
};

let mod = "report", step = 0, timer = null, current = null;

async function init() {
  const box = $("how");
  if (!box) return;
  try {
    // All at once, not one after another.
    [data.report, data.platforms.uber, data.platforms.instagram, data.benefits, data.dpdp, data.map] = await Promise.all(
      ["packs/report/india.json", "packs/platforms/uber.json", "packs/platforms/instagram.json", "packs/benefits/india.json", "packs/compliance/dpdp.json", "packs/map/world.json"].map((p) => loadPack(p)));
    addDictionary(data.benefits.i18n);
    addDictionary(data.map.i18n);
  } catch {
    box.hidden = true;
    return;
  }
  const tabs = [...box.querySelectorAll("[data-mod]")];
  tabs.forEach((b) => b.addEventListener("click", () => { stop(); pickModule(b.dataset.mod); }));
  $("how-tabs").addEventListener("keydown", (e) => {
    const i = tabs.findIndex((t) => t.dataset.mod === mod);
    const next = e.key === "ArrowRight" ? tabs[(i + 1) % tabs.length] : e.key === "ArrowLeft" ? tabs[(i - 1 + tabs.length) % tabs.length] : null;
    if (next) { e.preventDefault(); next.focus(); stop(); pickModule(next.dataset.mod); }
  });
  $("how-cases").addEventListener("click", (e) => { const b = e.target.closest("[data-case]"); if (b) { stop(); pickCase(b.dataset.case); } });
  $("how-steps").addEventListener("click", (e) => { const b = e.target.closest("[data-step]"); if (b) { stop(); show(Number(b.dataset.step)); } });
  $("how-next").addEventListener("click", () => { stop(); show(Math.min(step + 1, 3)); });
  $("how-back").addEventListener("click", () => { stop(); show(Math.max(step - 1, 0)); });
  $("how-play").addEventListener("click", () => (timer ? stop() : play()));
  $("how-watch").addEventListener("click", enterTheater);
  $("how-full").addEventListener("click", () => (box.classList.contains("theater") ? exitTheater() : enterTheater()));
  $("how-exit").addEventListener("click", exitTheater);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && box.classList.contains("theater")) exitTheater(); });
  document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && box.classList.contains("theater")) exitTheater(); });
  pickModule("report");
  box.hidden = false;
  autoplay(box);
}

// Plays on its own, like a muted video, while the demo is on screen. It pauses when you
// scroll away and stops for good once you touch any control. Skipped for reduced motion.
let auto = false, touched = false;
function autoplay(box) {
  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  box.addEventListener("pointerdown", () => { touched = true; auto = false; }, { capture: true });
  box.addEventListener("keydown", () => { touched = true; auto = false; }, { capture: true });
  new IntersectionObserver(([e]) => {
    if (touched || box.classList.contains("theater")) return;
    if (e.isIntersecting && !timer) { auto = true; play(); }
    else if (!e.isIntersecting && auto && timer) stop();
  }, { threshold: 0.45 }).observe(box);
}

function pickModule(m) {
  mod = m;
  document.querySelectorAll("[data-mod]").forEach((b) => {
    const on = b.dataset.mod === m;
    b.setAttribute("aria-selected", String(on));
    b.tabIndex = on ? 0 : -1;
  });
  $("how-steps").innerHTML = MODULES[m].steps.map((s, i) => `<li><button type="button" data-step="${i}"><span class="dot">${i + 1}</span><span class="lbl">${esc(s[0])}</span></button></li>`).join("");
  const cases = MODULES[m].cases();
  $("how-cases").innerHTML = cases.map((c) => `<button type="button" class="how-case" data-case="${esc(c.id)}">${esc(c.label)}</button>`).join("");
  $("how-try").textContent = MODULES[m].tryLabel;
  pickCase(cases[0].id);
}

function pickCase(id) {
  document.querySelectorAll(".how-case").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.case === id)));
  $("how-try").href = MODULES[mod].try(id);
  if (mod === "report") {
    const x = EXAMPLES.find((e) => e.id === id);
    const platform = x.platform ? data.platforms[x.platform] : null;
    current = { x, platform, report: buildReport({ pack: data.report, platform, place: x.place, types: x.types, victims: x.victims, answers: x.answers, service: x.service }) };
  } else if (mod === "benefits") {
    const x = data.benefits.examples.find((e) => e.id === id);
    current = { x, result: matchSchemes(data.benefits, x.profile) };
  } else {
    const x = NOTICES.find((n) => n.id === id);
    current = { x, result: checkText(x.text, data.dpdp) };
  }
  show(0);
}

// Full screen: on phones it fills the screen in portrait or landscape,
// on laptops it fills the window. Uses the browser's full screen mode where
// allowed, and a full-window view everywhere else (for example on iPhone).
function enterTheater() {
  const box = $("how");
  box.classList.add("theater");
  document.documentElement.classList.add("no-scroll");
  if (box.requestFullscreen && !document.fullscreenElement) box.requestFullscreen({ navigationUI: "hide" }).catch(() => {});
  $("how-exit").focus();
  play();
}
function exitTheater() {
  const box = $("how");
  box.classList.remove("theater");
  document.documentElement.classList.remove("no-scroll");
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  stop();
  $("how-watch").focus();
}

function nextCase() {
  const cases = [...document.querySelectorAll(".how-case")];
  const i = cases.findIndex((b) => b.getAttribute("aria-pressed") === "true");
  pickCase(cases[(i + 1) % cases.length].dataset.case);
}

function play() {
  $("how-play").innerHTML = `${icon("pause")}<span>${esc(t("Pause"))}</span>`;
  if (!auto || step === 3) show(0);
  clearInterval(timer);
  timer = setInterval(() => {
    if (step < 3) return show(step + 1);
    if ($("how").classList.contains("theater") || auto) return nextCase(); // keep playing, like a video
    stop();
  }, 3800);
}
function stop() {
  clearInterval(timer);
  timer = null;
  $("how-play").innerHTML = `${icon("play")}<span>${esc(t("Play"))}</span>`;
}

function show(i) {
  step = i;
  document.querySelectorAll("#how-steps li").forEach((li, n) => { li.classList.toggle("on", n === i); li.classList.toggle("done", n < i); });
  $("how-back").disabled = i === 0;
  $("how-next").disabled = i === 3;
  $("how-bar").style.width = `${((i + 1) / 4) * 100}%`;
  const [title, lead] = MODULES[mod].steps[i];
  const body = mod === "report" ? reportBody(i) : mod === "benefits" ? benefitsBody(i) : complianceBody(i);
  const panel = $("how-panel");
  panel.innerHTML = `<div class="fit"><p class="how-kicker">Step ${i + 1} of 4</p><h3>${esc(title)}</h3><p class="muted">${esc(lead)}</p>${body}</div>`;
  fitPanel();
  panel.classList.remove("swap");
  void panel.offsetWidth; // restart the entry animation
  panel.classList.add("swap");
}

function reportBody(i) {
  const { x, platform, report } = current;
  const pack = data.report;
  const label = (list, id) => (list.find((v) => v.id === id) || { label: id }).label;
  if (i === 0) {
    const where = x.place === "app" ? `On an app: ${platform ? platform.short_name || platform.name : "an app"}` : "In person";
    const yes = pack.questions.filter((q) => x.answers[q.id]).map((q) => q.text.replace(/\?$/, ": yes"));
    return `<dl class="how-dl"><dt>Where</dt><dd>${esc(where)}</dd><dt>What</dt><dd>${chips(x.types.map((t) => label(pack.types, t)))}</dd>${x.victims.length ? `<dt>Who</dt><dd>${chips([whoText(pack, x.victims, "", t) || label(pack.victims, x.victims[0])])}</dd>` : ""}${yes.length ? `<dt>Quick questions</dt><dd>${chips(yes)}</dd>` : ""}</dl>`;
  }
  if (i === 1) {
    const tokens = [...tokensFor({ place: x.place, types: x.types, victims: x.victims, answers: x.answers, platform })];
    return `<p>Your answers as tags:</p>${chips(tokens, "code")}<p class="how-stat">${report.laws.length} of ${pack.laws.length} laws and ${report.routes.length} routes match.</p>`;
  }
  if (i === 2) {
    const dl = report.routes.find((r) => r.deadline);
    return `<div class="how-cols"><div><h4>Laws that may apply</h4><ul class="how-list">${report.laws.slice(0, 4).map((l) => `<li><b>${esc(l.ref)}</b> ${esc(l.title)}</li>`).join("")}</ul>${report.laws.length > 4 ? `<p class="muted small">and ${report.laws.length - 4} more</p>` : ""}${report.laws[0]?.needs ? `<p class="how-needs"><b>${esc(t("The police will want:"))}</b> ${esc(t(report.laws[0].needs))}</p>` : ""}</div><div><h4>Your route, in order</h4><ol class="how-list">${report.routes.slice(0, 5).map((r) => `<li>${esc(r.title)}</li>`).join("")}</ol></div></div>${dl ? `<p class="muted small">Haq shows official deadlines too, for example: ${esc(dl.deadline)}</p>` : ""}`;
  }
  const tokens = tokensFor({ place: x.place, types: x.types, victims: x.victims, answers: x.answers, platform });
  const proof = (pack.proof || []).filter((p) => !p.when || matches(p.when, tokens)).slice(0, 3);
  return `<div class="how-cols"><div><h4 class="how-shield-h"><svg class="how-shield" viewBox="0 0 48 60" width="26" height="32" aria-hidden="true"><defs><clipPath id="hs-c"><path d="M24 2 44 9v18c0 14-9 25-20 31C13 52 4 41 4 27V9z"/></clipPath></defs><path d="M24 2 44 9v18c0 14-9 25-20 31C13 52 4 41 4 27V9z" class="s-bg"/><rect x="0" y="32" width="48" height="60" class="s-fill" clip-path="url(#hs-c)"/><path d="M24 2 44 9v18c0 14-9 25-20 31C13 52 4 41 4 27V9z" class="s-edge"/></svg> ${esc(t("Add this to make it stronger:"))}</h4><ul class="how-checks">${proof.map((p) => `<li>${esc(t(p.text))}</li>`).join("")}</ul></div>
  <div><h4>${esc(t("Ready for you to send"))}</h4><ul class="how-list"><li>${esc(t("Complaints for the app, the police and free legal aid"))}</li><li><b>${esc(t("Digital FIR:"))}</b> ${esc(t("a Zero FIR or FIR form to print, or report online and sign within 3 days"))}</li></ul></div></div>`;
}

function benefitsBody(i) {
  const { x, result } = current;
  const pack = data.benefits;
  if (i === 0) {
    const rows = pack.profile.filter((f) => x.profile[f.id] !== undefined).map((f) => {
      let v = x.profile[f.id];
      if (f.options) v = (f.options.find((o) => o.id === v || o.value === v) || { label: v }).label;
      if (typeof v === "boolean") v = v ? "Yes" : "No";
      if (f.id === "income") v = `₹${Number(v).toLocaleString("en-IN")} a month`;
      return `<dt>${esc(f.label.replace(/\?$/, ""))}</dt><dd>${esc(v)}</dd>`;
    });
    return `<dl class="how-dl">${rows.join("")}</dl>`;
  }
  if (i === 1) {
    return `<p>Haq checked ${pack.schemes.length} central schemes against these answers.</p><div class="how-score"><span class="pill covered">${result.likely.length} may fit</span><span class="pill partly">${result.check.length} worth checking</span><span class="pill not-found">${result.no.length} don't fit</span></div>${result.no[0] ? `<p class="muted small">Example of a reason: ${esc(result.no[0].scheme.name)}: ${esc(result.no[0].why)}</p>` : ""}`;
  }
  if (i === 2) {
    const likely = result.likely.slice(0, 4).map((r) => `<li><b>${esc(r.scheme.name)}</b> ${esc(r.scheme.benefit)}</li>`).join("");
    const check = result.check.slice(0, 3).map((r) => `<li><b>${esc(r.scheme.name)}</b> ${esc(r.note || r.missing[0] || "")}</li>`).join("");
    return `${likely ? `<h4>You may be eligible</h4><ul class="how-list">${likely}</ul>` : ""}${check ? `<h4>Worth checking</h4><ul class="how-list">${check}</ul>` : ""}`;
  }
  const first = result.likely[0] || result.check[0];
  const docs = first ? (first.scheme.documents || []).slice(0, 4) : [];
  return `${first ? `<p><b>${esc(t("The office will ask for:"))}</b> ${esc(first.scheme.name)} <span class="ready">${docs.length ? `1 / ${docs.length} ${esc(t("ready"))}` : ""}</span></p><ul class="how-checks">${docs.map((d, k) => `<li class="${k === 0 ? "done" : ""}">${esc(t(typeof d === "string" ? d : d.text || d.name || ""))}</li>`).join("")}</ul>` : ""}<ul class="how-list"><li>Apply on the official page that Haq links to.</li><li>Never pay an agent to register you for a free scheme.</li></ul>${meter}`;
}

function complianceBody(i) {
  const { x, result } = current;
  const s = result.summary;
  if (i === 0) return `<blockquote class="how-quote">${esc(x.text)}</blockquote>`;
  if (i === 1) {
    const hit = result.rules.flatMap((r) => r.checks || []).find((c) => c.found && c.evidence);
    return `<div class="how-score"><span class="pill covered">${s.covered} covered</span><span class="pill partly">${s.partly} partly</span><span class="pill missing">${s.missing} missing</span></div><ul class="how-rules">${result.rules.slice(0, 5).map((r) => `<li><span class="pill ${esc(r.status)}">${esc(r.status === "not-found" ? "not found" : r.status)}</span> ${esc(r.title)}</li>`).join("")}</ul>${hit ? `<p class="muted small">Matched sentence, as evidence: “${esc(hit.evidence)}”</p>` : ""}`;
  }
  const mp = data.map, reg = regionsFor("in", ["eu", "uk", "us"]);
  if (i === 2) {
    const laws = mapFor(mp, ["tech"], reg).laws;
    const ev = laws.find((l) => l.evidence);
    return `<p class="muted small">${esc(t("An Indian SaaS company with clients in the EU, UK and US"))}</p><ul class="how-list">${laws.slice(0, 5).map((l) => `<li>${esc(t(l.name, mp.i18n))}</li>`).join("")}</ul><p class="muted small">${esc(t("and {n} more").replace("{n}", laws.length - 5))}</p>${ev ? `<p class="how-needs"><b>${esc(t("An auditor will ask for:", mp.i18n))}</b> ${esc(t(ev.evidence, mp.i18n))}</p>` : ""}`;
  }
  const aware = new Date(Date.now() - 2 * 3600e3);
  const { timed } = clockFor(clockItems(mp, ["tech"], reg), aware);
  const stops = [];
  for (const r of timed.filter((x) => !x.notYet)) { const k = r.now ? "now" : String(+r.due); const l = stops[stops.length - 1]; if (l && l.k === k) l.to.push(r.to); else stops.push({ k, r, to: [r.to] }); }
  const left = (ms) => { const m = Math.round(ms / 60e3), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60); return d ? `${d} d ${h} h` : `${h} h ${m % 60} min`; };
  return `<ol class="how-clock">${stops.slice(0, 4).map(({ r, to }) => `<li class="${r.now ? "now" : r.due - Date.now() < 6 * 3600e3 ? "soon" : "ok"}"><b>${esc(r.now ? t("Now", mp.i18n) : r.span)}</b><span>${esc([...new Set(to)].slice(0, 3).map((x) => t(x, mp.i18n)).join(", "))}${new Set(to).size > 3 ? ` +${new Set(to).size - 3}` : ""}</span><em>${esc(r.now ? t("Without delay", mp.i18n) : t("{t} left", mp.i18n).replace("{t}", left(r.due - Date.now())))}</em></li>`).join("")}</ol><p class="muted small">${esc(t("Found out 2 hours ago. Add every deadline to your calendar in one tap."))}</p>${meter}`;
}

// The six packs behind "How it works" are large. They load only when the page scrolls near this
// section (the section is hidden until it has loaded, so the element before it is watched).
// Browsers without IntersectionObserver load it straight away, as before.
{
  const anchor = document.getElementById("how")?.previousElementSibling || document.getElementById("how")?.parentElement;
  if (anchor && "IntersectionObserver" in window) {
    const watch = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) { watch.disconnect(); init(); } }, { rootMargin: "600px" });
    watch.observe(anchor);
  } else init();
}

// "What's new" banner: closing it is remembered on this device only.
{
  const KEY = "haq.launch.1.2.1";
  const box = document.getElementById("launch");
  let closed = false;
  try { closed = localStorage.getItem(KEY) === "closed"; } catch { /* storage blocked */ }
  if (box && closed) box.hidden = true;
  document.getElementById("launch-x")?.addEventListener("click", () => {
    box.hidden = true;
    try { localStorage.setItem(KEY, "closed"); } catch { /* storage blocked */ }
  });
}

// The demo is shown like a video: each step is scaled to fit the frame,
// so the whole step is visible at a glance, with no scrolling inside.
function fitPanel() {
  const panel = document.getElementById("how-panel");
  const box = panel?.querySelector(".fit");
  if (!box) return;
  const cs = getComputedStyle(panel);
  const w = panel.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const h = panel.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  if (w <= 0 || h <= 0) return;
  let s = 1;
  for (let k = 0; k < 4; k++) {
    box.style.width = `${w / s}px`;
    box.style.transform = "none";
    const need = box.scrollHeight;
    const next = Math.min(1, h / need);
    if (Math.abs(next - s) < 0.01) { s = next; break; }
    s = Math.max(0.5, next);
  }
  box.style.width = `${w / s}px`;
  box.style.transform = `scale(${s})`;
  panel.classList.toggle("overflow", s <= 0.5 && box.scrollHeight * s > h + 4);
}
{
  const panel = document.getElementById("how-panel");
  if (panel && "ResizeObserver" in window) new ResizeObserver(() => fitPanel()).observe(panel);
  window.addEventListener("orientationchange", () => setTimeout(fitPanel, 300));
  document.addEventListener("fullscreenchange", () => setTimeout(fitPanel, 100));
}
