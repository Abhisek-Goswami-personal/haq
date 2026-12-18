// "This device, right now": what any website can read from this browser without asking you.
// Pure functions over an `env` (window-like) so they can be tested. No network, nothing stored.
// Bit values are rough guesses for ranking, not measurements: the page says so.

const LVL = { 0: "low", 1: "medium", 2: "high" };
export const levelName = (n) => LVL[n] || "low";

// A browser "asks first" for motion only on iPhone and iPad. Chrome has the same function name but never asks,
// so the function existing proves nothing. We go by the device type.
export function appleAsks(env, name = "DeviceMotionEvent") {
  const C = env[name], n = env.navigator || {}, ua = n.userAgent || "";
  const apple = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && (n.maxTouchPoints || 0) > 1);
  return !!(C && typeof C.requestPermission === "function" && apple);
}

export function parseAgent(ua = "", platform = "") {
  const s = String(ua);
  const os = /iPhone|iPad|iPod/.test(s) ? "iOS" : /Android/.test(s) ? "Android" : /Windows/.test(s) ? "Windows" : /Mac OS X|Macintosh/.test(s) ? "macOS" : /Linux|X11/.test(s) ? "Linux" : platform || "unknown";
  const browser = /Edg\//.test(s) ? "Edge" : /OPR\/|Opera/.test(s) ? "Opera" : /SamsungBrowser/.test(s) ? "Samsung Internet" : /Firefox\//.test(s) ? "Firefox" : /Chrome\/|CriOS\//.test(s) ? "Chrome" : /Safari\//.test(s) ? "Safari" : "unknown";
  return { os, browser };
}

const safe = async (f, d = null) => { try { return await f(); } catch { return d; } };

export async function snapshot(env) {
  const n = env.navigator || {}, sc = env.screen || {}, out = [];
  const add = (id, label, value, level, bits, why, fix) => out.push({ id, label, value, level, bits, why, fix: fix || "" });
  const { os, browser } = parseAgent(n.userAgent, n.platform);
  add("agent", "Device and browser", `${browser} on ${os}`, 1, 5, "Every site you open is told this. It helps it recognise you again.", "Firefox or Safari with tracking protection on share less. Chrome and Samsung Internet share more.");
  const langs = Array.isArray(n.languages) ? n.languages : (n.language ? [n.language] : []);
  add("lang", "Languages", langs.join(", ") || "not shown", langs.length > 2 ? 1 : 0, langs.length > 2 ? 3 : 1.5, "The list and its order is a small clue about you.", "Keep the list short in the device's language settings.");
  const tz = await safe(() => env.Intl.DateTimeFormat().resolvedOptions().timeZone, "");
  add("tz", "Time zone", tz || "not shown", 1, 3, "Narrows you to a region.", "");
  add("screen", "Screen size and sharpness", `${sc.width || "?"} × ${sc.height || "?"}, pixel ratio ${env.devicePixelRatio || "?"}`, 1, 4.5, "Few devices share the exact same numbers.", "Cannot be changed. Browsers that round it protect you.");
  add("cores", "Processor cores", n.hardwareConcurrency ? String(n.hardwareConcurrency) : "hidden", n.hardwareConcurrency ? 1 : 0, n.hardwareConcurrency ? 2 : 0, "A small clue to the device model.", "");
  add("mem", "Memory class", n.deviceMemory ? `${n.deviceMemory} GB (rounded)` : "hidden", n.deviceMemory ? 1 : 0, n.deviceMemory ? 1.5 : 0, "Only Chrome-type browsers share this.", "Safari and Firefox keep it hidden.");
  add("touch", "Touch points", String(n.maxTouchPoints ?? 0), 0, 1, "Tells sites if this is a phone or a laptop.", "");
  const gpu = await safe(() => { const c = env.document.createElement("canvas"); const g = c.getContext("webgl"); const x = g && g.getExtension("WEBGL_debug_renderer_info"); return x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : ""; }, "");
  add("gpu", "Graphics chip name", gpu || "hidden", gpu ? 2 : 0, gpu ? 6 : 0, "One of the strongest clues sites can read. It names your device's chip.", "Safari and Firefox hide it. Chrome and Samsung Internet have no setting to hide it.");
  const c = n.connection;
  add("net", "Connection", c ? `${c.effectiveType || "?"}, about ${c.downlink ?? "?"} Mb/s${c.saveData ? ", data saver on" : ""}` : "hidden", c ? 1 : 0, c ? 2 : 0, "Tells a site whether you are on a slow or fast network, live.", "Safari and Firefox keep it hidden.");
  add("online", "Online right now", n.onLine === false ? "No" : "Yes", 0, 0.5, "Sites can see when you go offline.", "");
  const gpc = n.globalPrivacyControl === true, dnt = n.doNotTrack === "1" || env.doNotTrack === "1";
  add("gpc", "\"Do not sell or share\" signal", gpc ? "On" : "Off", gpc ? 0 : 1, 0, "When on, your browser tells every site you do not want your data sold or shared. Some laws oblige sites to respect it.", "Turn it on in Firefox, Brave or DuckDuckGo. Safari and Chrome have no switch.");
  add("dnt", "Do Not Track", dnt ? "On" : "Off", 0, 0, "Old signal. Most sites ignore it.", "");
  add("cookies", "Cookies allowed", n.cookieEnabled === false ? "No" : "Yes", n.cookieEnabled === false ? 0 : 1, 1, "Cookies let sites remember you between visits.", "Block cross-site tracking in your browser settings.");
  const est = await safe(() => n.storage.estimate());
  add("store", "Storage this site can use", est ? `${Math.round((est.quota || 0) / 1048576)} MB quota, ${Math.round((est.usage || 0) / 1024)} KB used` : "hidden", 0, est ? 1.5 : 0, "The quota size is a small clue.", "");
  const bat = await safe(() => n.getBattery());
  add("bat", "Battery level", bat ? `${Math.round(bat.level * 100)}%${bat.charging ? ", charging" : ""}` : "hidden", bat ? 1 : 0, bat ? 1.5 : 0, "Chrome-type browsers share it. Together with other clues it can follow you for a day.", "Safari and Firefox keep it hidden.");
  const dark = env.matchMedia && env.matchMedia("(prefers-color-scheme: dark)").matches, rm = env.matchMedia && env.matchMedia("(prefers-reduced-motion: reduce)").matches;
  add("prefs", "Display preferences", `${dark ? "dark mode" : "light mode"}${rm ? ", reduced motion" : ""}`, rm ? 1 : 0, rm ? 2 : 1, "Accessibility settings are shared with sites, and can reveal something personal.", "");
  const motion = typeof env.DeviceMotionEvent !== "undefined";
  const askMotion = motion && appleAsks(env);
  add("motion", "Motion sensors", !motion ? "not available" : askMotion ? "asks you first" : "readable without asking", motion && !askMotion ? 2 : 0, motion && !askMotion ? 3 : 0, "A site can read the motion sensors without a prompt on most Android browsers. Researchers have used this to tell devices apart.", "Android: Settings, Site settings, Motion sensors, turn off.");
  for (const name of ["geolocation", "camera", "microphone", "notifications"]) {
    const st = await safe(async () => (await n.permissions.query({ name })).state, "unknown");
    add("perm-" + name, { geolocation: "Location", camera: "Camera", microphone: "Microphone", notifications: "Notifications" }[name] + " for this site", st === "granted" ? "Allowed" : st === "denied" ? "Blocked" : st === "prompt" ? "Asks first" : "cannot tell", st === "granted" ? 2 : 0, 0, "This is the permission this page has. Other sites have their own.", st === "granted" ? "Open the browser's site settings and set it to Ask or Block." : "");
  }
  return out;
}

// Rough "how unique" estimate. Guess weights; the page says "about" and "a guess".
export function uniqueness(items) {
  const bits = items.reduce((s, x) => s + (x.bits || 0), 0);
  const seen = items.filter((x) => x.bits > 0).length;
  const people = Math.pow(2, Math.max(0, Math.min(33, bits)));
  const text = bits >= 33 ? "Enough clues to point to one device in the world, if a site combined them all."
    : bits >= 22 ? "Few other devices would look the same to a site that combined all these clues."
    : `Narrows you to about 1 in ${Math.max(2, Math.round(people)).toLocaleString("en-US")} phones.`;
  return { bits: Math.round(bits * 10) / 10, seen, text };
}

// Plain checklist, not a grade: counts, and the fixes that matter most first.
export function checklist(items) {
  const risky = items.filter((x) => x.level >= 2 && x.fix);
  const mid = items.filter((x) => x.level === 1 && x.fix);
  return { high: risky.length, medium: mid.length, fixes: [...risky, ...mid].map((x) => ({ label: x.label, fix: x.fix, level: levelName(x.level) })) };
}

// Live motion read: keeps the last few seconds, reports strength and the peak. Pure so it can be tested.
export function motionTracker(windowSize = 50) {
  const mags = [];
  return {
    push(ax = 0, ay = 0, az = 0) { const m = Math.sqrt(ax * ax + ay * ay + az * az); mags.push(m); if (mags.length > windowSize) mags.shift(); return m; },
    stats() { if (!mags.length) return { now: 0, peak: 0, still: true }; const now = mags[mags.length - 1], peak = Math.max(...mags), min = Math.min(...mags); return { now: Math.round(now * 100) / 100, peak: Math.round(peak * 100) / 100, still: peak - min < 0.6 }; },
  };
}

// "If a tracker wrote a note about you": plain lines built only from what the page just read.
export function trackerProfile(items) {
  const v = (id) => (items.find((x) => x.id === id) || {}).value;
  const has = (x) => x && x !== "hidden" && x !== "not shown" && x !== "not available";
  const lines = [];
  if (has(v("agent"))) lines.push(`Uses ${v("agent")}.`);
  if (has(v("tz"))) lines.push(`Lives or travels in the ${v("tz")} time zone (a region, not an address).`);
  if (has(v("lang"))) lines.push(`Reads ${v("lang")}.`);
  if (has(v("screen"))) lines.push(`Screen ${v("screen")}. Not many devices share these numbers.`);
  if (has(v("gpu"))) lines.push(`Chip: ${v("gpu")}. That names the device model.`);
  if (has(v("bat"))) lines.push(`Battery ${v("bat")}. It changes slowly, so it helps spot the same device again within a day.`);
  if (has(v("net"))) lines.push(`Network: ${v("net")}.`);
  if (v("gpc") === "Off") lines.push("Has not asked sites to leave their data alone.");
  const u = uniqueness(items);
  lines.push(u.text);
  return { lines, closing: "Built only from what this page just read, on your device. A real tracker adds more, and joins it to what it already knows." };
}
