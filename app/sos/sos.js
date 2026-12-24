// Haq SOS (R&D part 1). One press-and-hold does everything: location starts, the message
// to trusted contacts is prepared, and the big Call 112 button comes up.
// Nothing is collected: no analytics, no network calls. Sensor readings stay in memory
// (the last 40 s only). The only things that leave the phone are the person's own taps on
// tel: or sms:.

import { t, LANGS, pickLang } from "./lib/i18n.js";
import { classify } from "./lib/classify.js";
import { running, collapsed, slidDown, runLine } from "./lib/combine.js";
import { decide, sent, stateOf, metres } from "./lib/decide.js";
import { buildMessage, hhmm } from "./lib/message.js";
import { currentGuess, openAlert, stepAlert, secondsLeft, answerOk, floorChange, FLOOR, stillAsks } from "./lib/situation.js";
import { walking } from "./lib/science.js";
import { sunElevation, dayPhase, timeOfDay } from "./lib/sun.js";
import { isQuiet, suggestRecord } from "./lib/usecase.js";
import { initSenses } from "./senses.js";
import { newLink, seal, due as liveDue } from "./lib/live.js";
import { COUNTRIES, here, helpFor, callFor, dialOf, fixNumber, showNumber } from "./lib/help.js";
import { startTrip, stepTrip, imSafe, minutesLeft } from "./lib/trip.js";

const $ = (id) => document.getElementById(id);
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
if (store.get("haq.theme") === "dark") document.documentElement.setAttribute("data-theme", "dark"); // follows Haq's own theme switch
const isAndroid = /Android/i.test(navigator.userAgent);

let lang = pickLang(store.get("haq.lang"), store.get("haq-sos-lang"), navigator.language); // Haq's language first, so SOS opens in the language the person chose in Haq
const S = { loc: ["loc.wait"], on: false, fix: null, state: "still", last: null, opened: 0, lastOpenedAt: null, guess: null, battery: null, reason: "first", watch: null, wake: null };
const motion = { hz: 60, acc: [], rot: [], t: [], touches: [], gps: [] }; // in memory only, trimmed to 40 s

// ---------- words ----------
function paint() {
  document.documentElement.lang = lang;
  for (const el of document.querySelectorAll("[data-t]")) el.textContent = t(lang, el.dataset.t);
  $("lang").value = lang;
  document.documentElement.dir = lang === "ur" ? "rtl" : "ltr";
  $("contacts").setAttribute("aria-label", t(lang, "contacts"));
  for (const o of document.querySelectorAll("#tripmin option, #tripmin2 option")) o.textContent = `${o.value} ${t(lang, "min")}`;
  document.title = t(lang, "title");
  render();
}
for (const [c, l] of Object.entries(LANGS)) $("lang").add(new Option(l.name, c));
$("lang").onchange = (e) => { lang = e.target.value; store.set("haq.lang", lang); store.set("haq-sos-lang", lang); paint(); render(); };

$("style").value = store.get("haq-sos-style") || "b";
$("style").onchange = (e) => { store.set("haq-sos-style", e.target.value); render(); };
$("contacts").value = store.get("haq-sos-contacts") || "";
// Numbers typed in a hurry: a local number gets the code of the country SOS works out, the number is shown back big, and a test text is offered.
function checkNumber() {
  const list = $("contacts").value.split(/[,;]/).map((x) => fixNumber(x.trim(), country())).filter(Boolean);
  $("contacts").value = list.join(", "); store.set("haq-sos-contacts", list.join(","));
  const ok = list.length && list.every((n) => /^\+?\d{8,15}$/.test(n));
  $("contactsok").hidden = !list.length;
  $("contactsok").textContent = ok ? t(lang, "contacts.ok", { n: list.map(showNumber).join(", ") }) : t(lang, "contacts.bad");
  $("contactsok").classList.toggle("bad", !ok);
  $("testtext").hidden = !ok; $("testtext").href = `sms:${list.join(",")}?&body=${encodeURIComponent(t(lang, "contacts.testmsg"))}`;
}
$("contacts").onchange = checkNumber;
// Country for the help numbers: the phone's time zone decides, unless the person picks one. Nothing is sent anywhere.
const country = () => store.get("haq-sos-country") || here();
const countryName = (c) => { try { return new Intl.DisplayNames([lang], { type: "region" }).of(c); } catch { return c; } };
{ const sel = $("country"), names = COUNTRIES.map((c) => [countryName(c), c]).sort((a, b) => a[0].localeCompare(b[0]));
  for (const [n, c] of names) sel.add(new Option(n, c));
  sel.value = store.get("haq-sos-country") || "";
  const ph = () => { $("contacts").placeholder = `+${dialOf(country())} …`; }; ph();
  sel.onchange = () => { store.set("haq-sos-country", sel.value); ph(); render(); }; }
if ($("contacts").value) checkNumber();
$("setup").open = !$("contacts").value;
// first visit: open, so the number is set before it is needed

// ---------- press and hold ----------
const HOLD_MS = 1000;
let holdTimer = null, holdStart = 0, raf = 0, needMotionPermission = false;
function holdBegin(e) {
  if (holdTimer || S.on) return;
  e.preventDefault();
  holdStart = performance.now();
  const tick = () => { $("sos").style.setProperty("--p", `${Math.min(100, ((performance.now() - holdStart) / HOLD_MS) * 100)}%`); raf = requestAnimationFrame(tick); };
  tick();
  holdTimer = setTimeout(() => { holdEnd(); start(); }, HOLD_MS);
}
function holdEnd() {
  clearTimeout(holdTimer); holdTimer = null; cancelAnimationFrame(raf);
  $("sos").style.setProperty("--p", "0%");
}
$("sos").addEventListener("pointerdown", holdBegin);
for (const ev of ["pointerup", "pointerleave", "pointercancel"]) $("sos").addEventListener(ev, holdEnd);
$("sos").addEventListener("keydown", (e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) holdBegin(e); });
$("sos").addEventListener("keyup", holdEnd);
$("sos").addEventListener("contextmenu", (e) => e.preventDefault());
// iPhone asks for motion access only inside a tap. It can refuse the finger lifting after a long hold, so the next tap asks again.
document.addEventListener("pointerup", askMotion);
document.addEventListener("click", askMotion);
document.addEventListener("keyup", askMotion);
function askMotion() {
  if (!needMotionPermission) return;
  needMotionPermission = false;
  DeviceMotionEvent.requestPermission().then((r) => r === "granted" && S.on && listenMotion()).catch(() => { needMotionPermission = S.on; });
}

// ---------- SOS on ----------
function start() {
  S.on = true; S.life = performance.now() / 1000; S.base = null; S.alts = []; // height reference for the floor guess, new each session
  $("start").hidden = true; $("active").hidden = false;
  $("call").focus();
  if (navigator.geolocation) {
    S.watch = navigator.geolocation.watchPosition(onFix, () => { S.loc = ["loc.denied"]; render(); }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 });
  } else S.loc = ["loc.denied"];
  if (typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function") needMotionPermission = true;
  else listenMotion();
  navigator.getBattery?.().then((b) => { const up = () => { S.battery = b.level; }; up(); b.addEventListener("levelchange", up); }).catch(() => {});
  wake();
  S.loop = setInterval(loop, 1000);
  render();
}

function stop() {
  stopLive();
  S.on = false;
  if (S.watch != null) navigator.geolocation.clearWatch(S.watch);
  clearInterval(S.loop);
  window.removeEventListener("devicemotion", onMotion);
  S.wake?.release?.().catch(() => {}); S.wake = null;
  Object.assign(S, { trip: null, tripMinutes: 0, note: null, loc: ["loc.wait"], fix: null, last: null, opened: 0, lastOpenedAt: null, guess: null, guessAt: null, ranAt: null, ranFrom: null, ranSaid: false, runDue: false, alert: null, alertDue: false, life: null, movedAt: null, okAt: null, stillAt: null, noAnswer: null, due: false, kind: null, use: null, phase: null, elev: null, reason: "first", state: "still" });
  Object.assign(motion, { acc: [], rot: [], t: [], touches: [], gps: [] });
  $("active").hidden = true; $("start").hidden = false;
  $("guess").hidden = true; $("ask").hidden = true; $("why").textContent = "";
  render();
}
$("tripgo").onclick = () => { S.tripMinutes = Number($("tripmin").value) || 30; S.note = null; if (!S.on) start(); beginTrip(); };
$("tripgo2").onclick = () => { S.tripMinutes = Number($("tripmin2").value) || 30; S.note = null; beginTrip(); };
// The check-in timer starts at once; the starting place is filled in when the location is found.
function beginTrip() { S.trip = startTrip({ t: performance.now() / 1000, lat: S.fix?.lat, lon: S.fix?.lon, minutes: S.tripMinutes }); voiceReady(); render(); }
// Trip time is up and nobody tapped I'm safe: ask "Are you OK?", then ring. If someone is following or hurting you, or the silent screen is open, only the text on the screen changes.
const hush = () => isQuiet(S.use) || !$("silentScreen").hidden;
const tripAsks = (now) => !!S.trip && !S.trip.safe && !S.trip.rang && now >= S.trip.deadline && !hush();
$("tripsafe").onclick = () => { S.trip = imSafe(S.trip); S.note = null; S.due = S.runDue = false; render(); };
$("stop").onclick = stop;
for (const b of document.querySelectorAll("[data-use]")) b.onclick = () => {
  S.use = S.use === b.dataset.use ? null : b.dataset.use;
  for (const x of document.querySelectorAll("[data-use]")) x.setAttribute("aria-pressed", String(x.dataset.use === S.use)); // shows what was tapped
  if (S.use === "followed" && $("senseMode").value !== "front" && !$("senseMode").disabled) { $("senseMode").value = "front"; $("senseMode").dispatchEvent(new Event("change")); } // followed: the front camera sees who is behind you
  if (S.use && suggestRecord(S.use)) { $("senses").open = true; senses.start(); $("senses").scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); } // this tap is the consent; recording still needs its own tap
  else { $("senses").open = false; senses.pause(); }
  render();
};
for (const b of document.querySelectorAll("[data-kind]")) b.onclick = () => { S.kind = S.kind === b.dataset.kind ? null : b.dataset.kind; render(); };
// Evidence bundle: the message, the evidence note and, if ticked, the FIR information form (Report page's own
// builder, Section 173 BNSS, with the Zero FIR request). Printed on the phone as a PDF; nothing is sent or kept.
$("bundleGo").onclick = async () => {
  const { firInformation } = await import("../report-engine.js");
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const now = new Date(), p = (n) => String(n).padStart(2, "0"), f = S.fix, zero = $("bZero").checked, fir = $("bFir").checked || zero;
  const coords = f ? { lat: f.lat, lng: f.lon, accuracy: f.acc, capturedAt: f.time, method: "gps" } : null;
  const what = [S.use && `What was happening (tapped on the phone): ${S.use}.`, S.note && `${S.note}.`, S.guess && `The phone guessed ${S.guess.toLowerCase()} (not confirmed).`, senses.recCount() && "Recordings are kept on the phone; their fingerprints are in the evidence note."].filter(Boolean).join(" ");
  // Headings are in English for the police, with the person's own language beside them (like the FIR form).
  const two = (key) => esc(t("en", key)) + (lang === "en" ? "" : ` <span class="loc">/ ${esc(t(lang, key))}</span>`);
  let html = `<h1>${two("pack.title")}</h1>
  <p class="small">Made on this phone with Haq on ${esc(now.toLocaleString("en-IN"))}. Legal information as per law, not legal advice. Everything the phone guessed is marked "not confirmed".</p>
  <h2>${two("pack.msg")}</h2><p class="pre">${esc(message())}</p>
  <h2>${two("pack.note")}</h2><p class="pre">${esc(senses.noteText())}</p>`;
  if (fir) html += firInformation({ occurrence: { date: `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`, time: `${p(now.getHours())}:${p(now.getMinutes())} (when this was prepared)`, coords }, what, outsidePs: zero ? "May be outside this police station's limits: please register it as a Zero FIR and transfer it." : "", womanSexual: false }, now, lang);
  $("pack-print").innerHTML = html;
  window.print();
};
// A new "Are you OK?": buzz and a short beep, unless the person chose a quiet case.
let voice = null; // iPhone allows sound later only if it was switched on inside a tap: any tap while SOS is on does that
for (const ev of ["pointerup", "click"]) document.addEventListener(ev, () => { if (S.on) { voiceReady(); if (!S.wake || S.wake.released) wake(); } }); // and keep the screen awake: a phone can refuse that at first
// iPhone's silent switch mutes a web page's sound unless the page says it is playing media. Said only while the alarm or beep sounds, and never while the microphone is on (it would cut the recording).
function overSilentSwitch(on) { try { if (navigator.audioSession && !(on && senses?.state.stream)) navigator.audioSession.type = on ? "playback" : "auto"; } catch {} }
function voiceReady() { try { voice ||= new (window.AudioContext || window.webkitAudioContext)(); voice.resume().catch(() => {}); } catch { voice = null; } }
function nudge() {
  if (hush()) return; // someone may be listening: only the text on the screen
  setTimeout(() => $("askq").focus({ preventScroll: true }), 0); // screen readers land on the question
  navigator.vibrate?.([400, 200, 400, 200, 400]);
  overSilentSwitch(true); setTimeout(() => { if ($("alarm").hidden) overSilentSwitch(false); }, 1200);
  try { const a = voice || new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(), g = a.createGain(); o.frequency.value = 1000; g.gain.value = 0.5; o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + 0.6); if (a !== voice) setTimeout(() => a.close().catch(() => {}), 1000); } catch {}
}
// The screen stays awake when the person comes back to the page (the phone drops the lock when it is hidden).
document.addEventListener("visibilitychange", () => { if (S.on && document.visibilityState === "visible") wake(); });
$("askok").onclick = () => { S.okAt = performance.now() / 1000; S.noAnswer = null; if (S.alert?.state !== "asking") { S.trip = imSafe(S.trip); S.note = null; } S.alert = answerOk(S.alert); S.guess = null; S.alertDue = false; S.due = S.runDue = false; render(); };

async function wake() {
  try { S.wake = await navigator.wakeLock?.request("screen"); } catch {}
}
document.addEventListener("visibilitychange", () => { if (S.on && document.visibilityState === "visible") wake(); });

// ---------- sensors (memory only) ----------
function listenMotion() { window.addEventListener("devicemotion", onMotion); }
function onMotion(e) {
  const a = e.accelerationIncludingGravity;
  if (!a || a.x == null) return;
  const now = performance.now() / 1000;
  motion.acc.push([a.x / 9.81, a.y / 9.81, a.z / 9.81]);
  motion.t.push(now);
  const w = e.rotationRate; // degrees per second; missing on phones without a gyroscope
  motion.rot.push(w && w.alpha != null ? [w.alpha, w.beta || 0, w.gamma || 0] : null);
  if (e.interval) motion.hz = Math.round(1000 / (e.interval > 1 ? e.interval : e.interval * 1000));
  while (motion.t.length && now - motion.t[0] > 40) { motion.t.shift(); motion.acc.shift(); motion.rot.shift(); }
}
document.addEventListener("pointerdown", () => {
  if (!S.on) return;
  const now = performance.now() / 1000; motion.touches.push(now); S.life = now;
  if (S.alert?.label === "STILL" && S.alert.state === "asking" && hush()) S.alert = answerOk(S.alert); // no question on the screen in a quiet case: any touch is the answer
}, { capture: true });
document.addEventListener("keydown", () => { if (S.on) S.life = performance.now() / 1000; }, { capture: true });

function onFix(p) {
  const c = p.coords, now = performance.now() / 1000;
  let speed = c.speed;
  if (speed == null && S.fix) { const dt = now - S.fix.mono, d = metres(S.fix, { lat: c.latitude, lon: c.longitude }); speed = dt > 0 && d > Math.max(c.accuracy || 0, S.fix.acc || 0) ? d / dt : 0; } // a jump smaller than the GPS error is not movement
  S.fix = { lat: c.latitude, lon: c.longitude, alt: c.altitude, altAcc: Number.isFinite(c.altitudeAccuracy) ? c.altitudeAccuracy : Number.isFinite(c.altitude) && Number.isFinite(c.accuracy) ? c.accuracy * 2 : null, acc: c.accuracy, speed: speed || 0, heading: c.heading, mono: now, time: hhmm(new Date(p.timestamp)) };
  if (Number.isFinite(c.altitude) && Number.isFinite(S.fix.altAcc) && S.fix.altAcc <= FLOOR.maxAcc) { // one GPS height jumps by metres: use the middle of the last five
    S.alts = [...S.alts, c.altitude].slice(-5); S.fix.alt = [...S.alts].sort((a, b) => a - b)[S.alts.length >> 1];
    if (!S.base && S.alts.length >= 3) S.base = { alt: S.fix.alt };
  }
  motion.gps.push({ mono: now, kmh: (speed || 0) * 3.6 });
  while (motion.gps.length && now - motion.gps[0].mono > 40) motion.gps.shift();
  S.loc = ["loc.got", { m: Math.round(c.accuracy) }];
  if (S.trip && S.trip.lat == null) S.trip = { ...S.trip, lat: c.latitude, lon: c.longitude };
  shareLive();
}

// ---------- live location: one explicit tap, then encrypted updates while this screen is open ----------
// The key is made here and goes only into the link (after #). Haq's relay gets scrambled points it cannot read.
async function shareLive(force) {
  const L = S.live, f = S.fix, now = performance.now() / 1000;
  if (!L || !f || L.busy) return;
  if (!force && !liveDue(L.at, now, L.from ? metres(L.from, f) : Infinity) && !(L.state !== S.state && now - L.at >= 5)) return; // a few metres, or starting / stopping to walk, shares at once
  L.busy = true;
  try {
    const box = await seal(L.key, { lat: f.lat, lon: f.lon, acc: f.acc, use: S.use, guess: S.guess === "COLLAPSE" ? "FALL" : S.guess || (S.noAnswer?.still ? "STILL" : null), people: senses?.peopleMost() || 0, battery: isAndroid && Number.isFinite(S.battery) ? Math.round(S.battery * 100) : null, state: S.state }); // percent
    const r = await fetch(`/live/api/${L.id}`, { method: "PUT", headers: { "Content-Type": "application/json", "X-Live-Token": L.token }, body: JSON.stringify(box) });
    if (r.ok) { L.at = now; L.from = { lat: f.lat, lon: f.lon }; L.state = S.state; L.fail = 0; } else L.fail = (L.fail || 0) + 1;
  } catch { L.fail = (L.fail || 0) + 1; } // no signal: the next fix tries again
  finally { L.busy = false; render(); }
}
async function stopLive() {
  const L = S.live; S.live = null;
  if (L) fetch(`/live/api/${L.id}`, { method: "DELETE", headers: { "X-Live-Token": L.token } }).catch(() => {});
}
$("liveGo").onclick = async () => {
  if (S.live) { await stopLive(); render(); return; }
  S.live = await newLink(location.origin); shareLive(true); render();
};

function moving() { // motion sensor agrees: |a| varies over the last 2 s
  const n = Math.min(motion.acc.length, motion.hz * 2);
  if (n < 10) return false;
  const m = motion.acc.slice(-n).map((v) => Math.hypot(...v));
  const mean = m.reduce((s, x) => s + x, 0) / n;
  return Math.sqrt(m.reduce((s, x) => s + (x - mean) ** 2, 0) / n) > 0.05 || walking(motion.acc, motion.hz);
}

// ---------- the loop, once a second ----------
function loop() {
  if (!S.on) return;
  shareLive(); // retries too: a phone standing still sends no new GPS fixes
  if (motion.acc.length > motion.hz * 12) {
    const t0 = motion.t[0];
    const trace = { hz: motion.hz, acc: motion.acc, rot: motion.rot, gps: motion.gps.map((g) => ({ t: g.mono - t0, kmh: g.kmh })), touches: motion.touches.map((x) => x - t0) };
    const r = classify(trace), nowS = performance.now() / 1000;
    if (running(trace)) { if (S.ranAt == null || nowS - S.ranAt > 90) S.ranFrom = hhmm(new Date()); S.ranAt = nowS; if (runLine(S.use, S.ranAt) && !S.ranSaid) { S.ranSaid = S.runDue = true; S.reason = "run"; } }
    if (!r.label) r.label = slidDown(trace) ? "ACCIDENT" : collapsed(trace, S.ranAt, nowS) ? "COLLAPSE" : null;
    if (r.label) { if (S.guess !== r.label) S.guessAt = performance.now() / 1000; S.guess = r.label; const was = S.alert; S.alert = openAlert(S.alert, r.label, performance.now() / 1000); if (S.alert !== was && S.alert?.state === "asking") nudge(); }
  }
  { const now = performance.now() / 1000; // still, and no answer to anything: ask, in every case
    if (moving() || (S.fix && S.fix.speed > 1 && now - S.fix.mono < 15)) S.life = S.movedAt = now;
    const busy = S.alert?.state === "asking" || !$("alarm").hidden || tripAsks(now);
    if (!busy && stillAsks({ now, life: S.life, movedAt: S.movedAt, okAt: S.okAt, askedAt: S.stillAt, slow: !motion.t.length || (S.trip && !S.trip.safe) })) { S.stillAt = now; S.alert = { label: "STILL", start: now, state: "asking" }; nudge(); }
    if (S.noAnswer && now - S.noAnswer.at > 300) S.noAnswer = null; }
  if (S.alert) {
    const sa = stepAlert(S.alert, performance.now() / 1000);
    S.alert = sa.alert;
    if (sa.due) { S.reason = `g.${S.alert.label}`; S.due = true; S.alertDue = true; S.noAnswer = { at: performance.now() / 1000, still: S.alert.label === "STILL" }; if (!hush() && $("alarm").hidden) loud(); } // no answer: maybe unconscious, so light, flash and siren (with Cancel)
  }
  if (S.fix) {
    const m = moving();
    S.state = stateOf(S.fix.speed, m, S.state);
    const d = decide(S.last, { t: performance.now() / 1000, lat: S.fix.lat, lon: S.fix.lon, acc: S.fix.acc, speed: S.fix.speed, state: S.state, motion: m, battery: isAndroid ? S.battery : null });
    if (d.send && !S.alertDue) S.reason = d.reason;
    S.due = d.send || S.alertDue || S.runDue;
  }
  if (S.trip) {
    const tn = performance.now() / 1000, r = stepTrip(S.trip, { t: tn, state: S.state, metresFromStart: S.fix && S.trip.lat != null ? metres(S.trip, S.fix) : null });
    S.trip = r.trip;
    if (tripAsks(tn) && r.trigger?.reason !== "checkin" && !(tn - S.trip.askedAt < 30)) { S.trip.askedAt = tn; nudge(); } // every half minute until answered
    if (r.trigger?.reason === "checkin" && !S.trip.rang) { S.trip.rang = true; if (!hush() && $("alarm").hidden) loud(); }
    if (r.trigger) { S.note = r.trigger.note; S.reason = `t.${r.trigger.reason}`; S.due = true; }
  }
  render();
}

// ---------- screen ----------
function message() {
  const f = S.fix, g = currentGuess(S.guess, S.guessAt, performance.now() / 1000);
  return buildMessage({ ran: runLine(S.use, S.ranAt) ? S.ranFrom : null, lat: f?.lat, lon: f?.lon, acc: f?.acc, time: f?.time, kmh: f ? f.speed * 3.6 : null, heading: f?.heading, state: S.state, kind: S.kind, use: S.use, phase: S.phase, tod: S.tod, clock: S.clock, guess: g && g.label, guessAge: g && g.ageS, floors: f ? floorChange(S.base, f.alt, f.altAcc) : null, people: senses?.peopleMost(), rec: senses?.recCount() > 0, live: S.live?.url, floor: $("floor").value.trim(), note: S.noAnswer ? (S.noAnswer.still ? "Not moving or answering" : "Not answering") : S.note, battery: isAndroid ? S.battery : null }, lang, $("style").value);
}
function sendHref(msg) {
  const to = (store.get("haq-sos-contacts") || "").split(/[,;\s]+/).filter(Boolean).join(",");
  return `sms:${to}?&body=${encodeURIComponent(msg)}`;
}
const ago = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

function render() {
  const call = $("call");
  const cc = country(), h = helpFor(cc), num = callFor(cc, S.use), cn = cc ? countryName(cc) : ""; // help numbers follow the country the phone is in
  $("helpline").textContent = !cc || !h.known ? t(lang, "help.unknown") : h.police === h.ambulance && h.police === h.fire ? t(lang, "help.one", { c: cn, n: h.police }) : t(lang, "help.three", { c: cn, p: h.police, a: h.ambulance, f: h.fire });
  if (S.use === "self" && h.mind !== h.ambulance) $("helpline").textContent += " " + t(lang, "help.mind", { n: h.mind });
  for (const c of [call, $("askcall"), $("call0")]) { c.href = `tel:${num}`; c.textContent = t(lang, "call", { n: num }); } // the emergency number
  const mine = (store.get("haq-sos-contacts") || "").split(",")[0], cc1 = $("callc"); // your first saved contact: dials in real mode and in Test (it is your own number there)
  cc1.hidden = !mine;
  if (!cc1.hidden) { cc1.href = `tel:${mine}`; cc1.textContent = t(lang, "call", { n: showNumber(mine) }); }
  document.body.classList.toggle("quiet", isQuiet(S.use));
  $("senses").hidden = !S.on; // camera and sound belong to a running SOS
  document.body.classList.toggle("on", S.on); // room for the Call/Send bar
  if (S.on) { const L = S.live, ago = L?.at ? Math.round(performance.now() / 1000 - L.at) : null;
    $("liveGo").textContent = t(lang, L ? "live.stop" : "live.go");
    $("liveLine").textContent = !L ? t(lang, "live.hint") : L.fail > 1 ? t(lang, "live.wait") : ago == null ? t(lang, "live.starting") : t(lang, "live.on", { s: ago }); }
  document.querySelector("#sos .sos-sub").textContent = t(lang, "hold");
  if (!S.on) return;
  const now = new Date(), p2 = (n) => String(n).padStart(2, "0"); S.clock = `${p2(now.getHours())}:${p2(now.getMinutes())}`; // the phone clock: exact
  if (S.fix) { S.elev = sunElevation(S.fix.lat, S.fix.lon, now); S.phase = dayPhase(S.elev); S.rising = sunElevation(S.fix.lat, S.fix.lon, new Date(+now + 600000)) > S.elev; } else { S.elev = null; S.phase = null; S.rising = null; } // the sun only from a real location
  S.tod = timeOfDay(now, S.elev, S.rising);
  $("sky").hidden = false; $("sky").textContent = `${t(lang, `tod.${S.tod}`)}, ${S.clock}.${S.phase === "day" ? " " + t(lang, "sun.up") : S.phase === "night" ? " " + t(lang, "sun.down") : ""}`;
  for (const b of document.querySelectorAll("[data-use]")) b.setAttribute("aria-pressed", String(S.use === b.dataset.use));
  $("usenote").hidden = !S.use || !(isQuiet(S.use) || suggestRecord(S.use));
  $("usenote").textContent = [isQuiet(S.use) ? t(lang, "use.quiet") : "", suggestRecord(S.use) ? t(lang, "use.rec") : ""].filter(Boolean).join(" ");
  const msg = message();
  $("preview").textContent = msg;
  $("loc").textContent = t(lang, ...S.loc);
  const href = sendHref(msg);
  $("send").href = href; $("send2").href = href;
  $("sendlabel").textContent = t(lang, S.last ? "send.update" : "send");
  $("send").classList.toggle("due", !!S.due);
  $("last").textContent = S.lastOpenedAt ? t(lang, "last", { t: ago(performance.now() / 1000 - S.lastOpenedAt) }) : t(lang, "never");
  const noOne = !S.opened && !store.get("haq-sos-contacts");
  $("log").textContent = S.opened ? t(lang, "opened", { n: S.opened, time: S.lastClock }) : noOne ? t(lang, "contacts.none", { n: num }) : "";
  if (S.on && !navigator.onLine) $("log").textContent += " " + t(lang, "net.off");
  $("why").textContent = S.due && !(noOne && S.reason === "first") ? t(lang, `r.${S.reason}`) : ""; // never "Ready to send" next to "No one to send to"
  const left = S.trip ? minutesLeft(S.trip, performance.now() / 1000) : null;
  $("tripline").hidden = $("tripsafe").hidden = !S.trip || S.trip.safe;
  if (S.trip && !S.trip.safe) $("tripline").textContent = S.note ? t(lang, "trip.over") : left === 0 ? t(lang, "trip.zero") : t(lang, "trip.left", { n: left });
  $("tripnow").hidden = !!S.trip && !S.trip.safe;
  const f = S.fix;
  if (S.state !== "vehicle" && S.state !== "stopped") S.kind = null;
  $("kinds").hidden = !(S.state === "vehicle" || S.state === "stopped");
  for (const b of document.querySelectorAll("[data-kind]")) b.setAttribute("aria-pressed", String(S.kind === b.dataset.kind));
  const now2 = performance.now() / 1000, asking = S.alert && S.alert.state === "asking", tripAsk = !asking && tripAsks(now2);
  $("ask").hidden = !(asking && !(S.alert.label === "STILL" && hush())) && !tripAsk;
  if (tripAsk) { $("askq").textContent = t(lang, "alert.q"); $("askleft").textContent = t(lang, "trip.zero"); }
  if (asking) { $("askq").textContent = t(lang, "alert.q", { g: t(lang, `g.${S.alert.label}`) }); $("askleft").textContent = t(lang, "alert.left", { g: t(lang, `g.${S.alert.label}`), n: secondsLeft(S.alert, now2) }); }
  if (S.alertDue && S.due) $("why").textContent = t(lang, `r.${S.reason}`);
  $("guess").hidden = !S.guess;
  if (S.guess) $("guess").textContent = t(lang, "guess", { g: t(lang, `g.${S.guess}`) });
}

function opened() {
  const now = performance.now() / 1000;
  if (S.fix) S.last = sent(S.last, { t: now, lat: S.fix.lat, lon: S.fix.lon, state: S.state }, S.reason);
  S.opened++; S.lastOpenedAt = now; S.lastClock = hhmm(new Date()); S.due = S.runDue = false;
  setTimeout(render, 0);
}
$("send").addEventListener("click", opened);
$("send2").addEventListener("click", opened);
$("call").addEventListener("click", (e) => { if (!e.currentTarget.hasAttribute("href")) e.preventDefault(); });
$("askcall").addEventListener("click", (e) => { if (!e.currentTarget.hasAttribute("href")) e.preventDefault(); });

// ---------- silent mode ----------
$("silent").onclick = () => { stopAlarm(); $("silentScreen").hidden = false; $("send2").focus(); };
$("unsilent").onclick = () => { $("silentScreen").hidden = true; };

// ---------- loud mode: 3-second countdown with Cancel, then siren + flash (max 2/s) + torch ----------
let audio = null, countdown = null, flasher = null, sweep = null, torch = null, torchOwn = null;
function loud() {
  stopAlarm(); overSilentSwitch(true);
  // Create the audio inside the tap so phones allow sound later.
  try { audio = voice || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch { audio = null; }
  $("alarm").hidden = false;
  $("alarmStop").textContent = t(lang, "cancel");
  $("alarmStop").focus();
  let n = 3;
  const show = () => { $("count").textContent = t(lang, "countdown", { n }); };
  show();
  countdown = setInterval(() => { n--; if (n > 0) show(); else { clearInterval(countdown); countdown = null; siren(); } }, 1000);
}
function siren() {
  $("count").textContent = "SOS";
  $("alarmStop").textContent = t(lang, "alarm.stop");
  if (audio) {
    const osc = audio.createOscillator(), gain = audio.createGain();
    osc.type = "sawtooth"; gain.gain.value = 0.9;
    osc.connect(gain).connect(audio.destination); osc.start();
    const up = () => { const t0 = audio.currentTime; osc.frequency.setValueAtTime(650, t0); osc.frequency.linearRampToValueAtTime(1500, t0 + 0.45); osc.frequency.linearRampToValueAtTime(650, t0 + 0.9); };
    up(); sweep = setInterval(up, 900);
  }
  // 250 ms on, 250 ms off = 2 flashes a second (WCAG 2.3.1 allows at most 3).
  flasher = setInterval(() => $("alarm").classList.toggle("flash"), 250);
  // One camera at a time on most phones: use the evidence camera's own light if it is the back one, and never take the camera from it.
  torchOwn = isAndroid ? senses?.backTrack() : null;
  if (torchOwn?.getCapabilities?.().torch) torchOwn.applyConstraints({ advanced: [{ torch: true }] }).catch(() => {});
  else if (isAndroid && !senses?.camInUse() && navigator.mediaDevices?.getUserMedia) {
    navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }).then((s) => {
      torch = s; const tr = s.getVideoTracks()[0];
      if (tr.getCapabilities?.().torch) tr.applyConstraints({ advanced: [{ torch: true }] }).catch(() => {});
    }).catch(() => {});
  }
}
function stopAlarm() {
  clearInterval(countdown); clearInterval(flasher); clearInterval(sweep);
  countdown = flasher = sweep = null;
  audio?.close?.().catch(() => {}); if (audio === voice) voice = null; audio = null; overSilentSwitch(false);
  torch?.getTracks().forEach((x) => x.stop()); torch = null;
  if (torchOwn?.readyState === "live") torchOwn.applyConstraints({ advanced: [{ torch: false }] }).catch(() => {}); torchOwn = null;
  $("alarm").classList.remove("flash"); $("alarm").hidden = true;
}
$("loud").onclick = loud; $("loud0").onclick = loud;
$("alarmStop").onclick = () => { if (countdown) { S.noAnswer = null; S.alertDue = false; S.okAt = performance.now() / 1000; } stopAlarm(); render(); }; // Cancel before it rings is an answer

// ---------- offline ----------
// Coming back to an open SOS asks for a newer copy; it is used the next time SOS opens, never by reloading in the middle of an emergency.
// A new version that arrives before SOS was started is used at once: the saved copy opens first, so without this the
// first visit after an update still ran the old SOS.
if ("serviceWorker" in navigator && navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener("controllerchange", () => {
  if (!S.on && !holdTimer && !$("start").hidden && !/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName || "") && $("alarm").hidden) location.reload();
}, { once: true });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").then((r) => document.addEventListener("visibilitychange", () => document.hidden || r.update().catch(() => {}))).catch(() => {});

paint();

// Camera, sound and evidence: opt in, on this phone only (senses.js).
const senses = initSenses({ $, t, lang: () => lang, ctx: () => ({ fix: S.fix, use: S.use, guess: currentGuess(S.guess, S.guessAt, performance.now() / 1000), phase: S.phase, elev: S.elev, tod: S.tod }) });
