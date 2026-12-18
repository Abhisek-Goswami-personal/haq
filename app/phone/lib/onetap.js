// One-tap check: reads every sensor and setting a web page can reach, matches each finding to a rule,
// and builds one report. Nothing is sent or stored. "Past use" is only what THIS page did this visit.

import { appleAsks } from "./live.js";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const safe = async (f, d = null) => { try { return await f(); } catch { return d; } };

// Generic Sensor API (Chrome on Android). Reads once, then stops.
function generic(env, Name, ms = 1200) {
  const C = env[Name];
  if (!C) return Promise.resolve({ status: "missing" });
  return new Promise((res) => {
    let s, done = false;
    const end = (r) => { if (done) return; done = true; try { s && s.stop(); } catch {} res(r); };
    try { s = new C({ frequency: 10 }); } catch (e) { return end({ status: e && e.name === "SecurityError" ? "blocked" : "missing" }); }
    setTimeout(() => end({ status: "silent" }), ms);
    s.addEventListener("reading", () => end({ status: "read", v: { x: s.x, y: s.y, z: s.z, lux: s.illuminance } }));
    s.addEventListener("error", (e) => end({ status: e && e.error && e.error.name === "NotAllowedError" ? "blocked" : "silent" }));
    try { s.start(); } catch { end({ status: "blocked" }); }
  });
}
function oneEvent(env, ev, ms = 1200) {
  return new Promise((res) => {
    let done = false;
    const f = (e) => { if (done) return; done = true; env.removeEventListener(ev, f); res(e); };
    env.addEventListener(ev, f);
    setTimeout(() => { if (!done) { done = true; env.removeEventListener(ev, f); res(null); } }, ms);
  });
}
const r1 = (n) => (typeof n === "number" ? Math.round(n * 10) / 10 : "?");

// Each sensor: { id, label, state: "read"|"asks"|"blocked"|"missing"|"silent", level 0-2, plain }
// "read" = a site could read it right now WITHOUT asking you.
export async function runSensors(env, opts = {}) {
  const n = env.navigator || {}, out = [];
  const add = (id, label, state, level, plain) => { out.push({ id, label, state, level, plain }); if (opts.onStep) opts.onStep(out[out.length - 1]); };
  const has = (k) => typeof env[k] !== "undefined";

  // Motion (accelerometer, via the old event) and compass-like orientation.
  const askM = has("DeviceMotionEvent") && appleAsks(env);
  if (!has("DeviceMotionEvent")) add("motion", "Motion (shake and tilt)", "missing", 0, "Not in this browser.");
  else if (askM) add("motion", "Motion (shake and tilt)", "asks", 0, "This browser asks you first.");
  else { const e = await oneEvent(env, "devicemotion"); const a = e && (e.accelerationIncludingGravity || e.acceleration);
    add("motion", "Motion (shake and tilt)", a && a.x != null ? "read" : "silent", a && a.x != null ? 2 : 0, a && a.x != null ? `A site read it without asking: x ${r1(a.x)}, y ${r1(a.y)}, z ${r1(a.z)}. It can tell if you walk, ride or sit still.` : "No reading came."); }
  if (!has("DeviceOrientationEvent")) add("orient", "Compass direction and tilt", "missing", 0, "Not in this browser.");
  else if (appleAsks(env, "DeviceOrientationEvent")) add("orient", "Compass direction and tilt", "asks", 0, "This browser asks you first.");
  else { const e = await oneEvent(env, "deviceorientation"); const ok = e && e.alpha != null;
    add("orient", "Compass direction and tilt", ok ? "read" : "silent", ok ? 2 : 0, ok ? `Read without asking: facing about ${Math.round(e.alpha)} degrees. It shows which way you hold the device.` : "No reading came."); }

  for (const [id, label, Name, what] of [["accel", "Accelerometer", "Accelerometer", "how the device moves"], ["gyro", "Gyroscope", "Gyroscope", "how fast it turns"], ["mag", "Magnetometer (compass chip)", "Magnetometer", "the magnetic field around you"], ["light", "Light sensor", "AmbientLightSensor", "how bright the room is"]]) {
    const r = await generic(env, Name);
    add(id, label, r.status, r.status === "read" ? 2 : 0, r.status === "read" ? `Read without asking. It shows ${what}.` : r.status === "blocked" ? "Blocked for this page." : r.status === "missing" ? "Not in this browser." : "Present but gave no reading.");
  }

  const bat = await safe(() => n.getBattery());
  add("battery", "Battery", bat ? "read" : "missing", bat ? 1 : 0, bat ? `Read without asking: ${Math.round(bat.level * 100)}%${bat.charging ? ", charging" : ""}. Changes slowly, so it helps recognise the same phone.` : "Hidden by this browser.");
  const c = n.connection;
  add("network", "Network type and speed", c ? "read" : "missing", c ? 1 : 0, c ? `Read without asking: ${c.effectiveType || "?"}, about ${c.downlink ?? "?"} Mb/s.` : "Hidden by this browser.");

  // Things a site must ask for. We only report that they exist; we do not trigger them here.
  for (const [id, label, ok, plain] of [
    ["cam", "Camera", !!(n.mediaDevices && n.mediaDevices.getUserMedia), "A site must ask you first."],
    ["mic", "Microphone", !!(n.mediaDevices && n.mediaDevices.getUserMedia), "A site must ask you first."],
    ["loc", "Location", !!n.geolocation, "A site must ask you first, and you pick once or always."],
    ["bt", "Bluetooth", !!n.bluetooth, "A site must ask you and you choose the device."],
    ["nfc", "NFC tags", has("NDEFReader"), "A site must ask you first."],
    ["vib", "Vibration", typeof n.vibrate === "function", "A site can buzz the device. It cannot read anything from it."],
  ]) add(id, label, ok ? "asks" : "missing", 0, ok ? plain : "Not in this browser.");
  return out;
}

// Optional tests that make the browser ask. The user switches each on; nothing is recorded or kept.
export async function tryLocation(env) {
  return new Promise((res) => {
    if (!env.navigator.geolocation) return res({ ok: false, plain: "No location in this browser." });
    env.navigator.geolocation.getCurrentPosition(
      (p) => res({ ok: true, plain: `A site would learn you are within ${Math.round(p.coords.accuracy)} m of ${p.coords.latitude.toFixed(3)}, ${p.coords.longitude.toFixed(3)}.` }),
      (e) => res({ ok: false, plain: e.code === 1 ? "Blocked. A site cannot learn where you are." : "No position came." }), { timeout: 7000, maximumAge: 0 });
  });
}
export async function tryCameraMic(env) {
  const md = env.navigator.mediaDevices;
  if (!md || !md.getUserMedia) return { ok: false, plain: "No camera or microphone here." };
  try {
    const s = await md.getUserMedia({ video: true, audio: true });
    const v = s.getVideoTracks().length, a = s.getAudioTracks().length;
    s.getTracks().forEach((t) => t.stop());
    return { ok: true, plain: `You allowed it. A site could now use ${v} camera and ${a} microphone. Haq switched them off at once and kept nothing.` };
  } catch (e) { return { ok: false, plain: e && e.name === "NotAllowedError" ? "You said no, or it is blocked. A site cannot use them." : "Could not start them." }; }
}

// ---- rule matching: each finding -> the kind of rule it touches ----
const FP = ["agent", "lang", "tz", "screen", "cores", "mem", "touch", "gpu", "net", "bat", "store", "prefs"];
export function matchRules(items = [], sensors = [], extra = []) {
  const rows = [];
  const fp = items.filter((x) => FP.includes(x.id) && x.level >= 1 && x.value !== "hidden" && x.value !== "not shown");
  if (fp.length) rows.push({ id: "fp", title: "Details that can recognise your device", found: fp.map((x) => x.label).join(", "), kind: "exposure", what: "device details", level: fp.some((x) => x.level >= 2) ? 2 : 1 });
  const g = items.find((x) => x.id === "gpc");
  if (g && g.value === "Off") rows.push({ id: "gpc", title: "No \"do not sell or share\" signal sent", found: "Your browser tells sites nothing about your wishes.", kind: "tracker", what: "activity", level: 1 });
  for (const [id, lab, what] of [["perm-geolocation", "Location", "location"], ["perm-camera", "Camera", "camera"], ["perm-microphone", "Microphone", "microphone"], ["perm-notifications", "Notifications", "notifications"]]) {
    const x = items.find((i) => i.id === id);
    if (x && x.value === "Allowed") rows.push({ id, title: `${lab} is already allowed for this site`, found: "No prompt will appear next time.", kind: "access", what, level: 2 });
  }
  const silent = sensors.filter((s) => s.state === "read" && ["motion", "orient", "accel", "gyro", "mag", "light"].includes(s.id));
  if (silent.length) rows.push({ id: "sensors", title: "Sensors a site can read without asking", found: silent.map((s) => s.label).join(", "), kind: "access", what: "motion and position sensors", level: 2 });
  for (const e of extra) rows.push(e);
  return rows;
}

export function summary(items = [], sensors = []) {
  // One list per fact: a battery or network line is not repeated, and a permission this page already has
  // is "read without asking", not "needs your permission".
  const dup = new Set([items.some((x) => x.id === "bat") && "battery", items.some((x) => x.id === "net") && "network"].filter(Boolean));
  const granted = { loc: "perm-geolocation", cam: "perm-camera", mic: "perm-microphone" };
  const has = (s) => items.some((x) => x.id === granted[s.id] && x.value === "Allowed");
  const silent = [...items.filter((x) => x.level >= 1).map((x) => x.label), ...sensors.filter((s) => s.state === "read" && !dup.has(s.id)).map((s) => s.label), ...sensors.filter((s) => has(s)).map((s) => s.label + " (already allowed for this site)")];
  const asks = sensors.filter((s) => s.state === "asks" && !has(s)).map((s) => s.label);
  const strong = items.filter((x) => x.level >= 2).length + sensors.filter((s) => s.state === "read" && s.level >= 2).length;
  return { silent, asks, strong, total: items.length + sensors.length };
}

export function reportText({ items = [], sensors = [], rules = [], log = [], when = new Date(), lawName = "", lawLinks = [], questionFor = () => "" }) {
  const L = [`Know your data: report`, `Made on this device at ${when.toLocaleString("en-GB")}. Nothing was sent anywhere.`, ""];
  const s = summary(items, sensors);
  L.push(`WHAT A SITE CAN READ WITHOUT ASKING (${s.silent.length})`, ...s.silent.map((x) => "- " + x), "", `WHAT NEEDS YOUR PERMISSION (${s.asks.length})`, ...s.asks.map((x) => "- " + x), "");
  L.push("SENSORS", ...sensors.map((x) => `- ${x.label}: ${x.state}. ${x.plain}`), "");
  L.push(`RULES MATCHED (${lawName})`, ...lawLinks.map((l) => `Law text: ${l.url}`), ...rules.flatMap((r) => [`- ${r.title}: ${r.found}`, `  Ask: ${questionFor(r)}`]), "");
  L.push("WHAT THIS PAGE DID THIS VISIT", ...(log.length ? log.map((l) => `- ${l.t}: ${l.what}`) : ["- nothing yet"]), "");
  L.push("Haq can show what the browser exposes. It cannot see your apps or what they send. A match is a reason to ask, not proof of wrongdoing.");
  return L.join("\n");
}
