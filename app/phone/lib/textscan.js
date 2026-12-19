// Reads any text the person gave Haq (a saved report, PDF text, pasted lines, names typed from a screenshot, command output)
// and guesses what it shows: which sensors, which tracker companies, which apps, and how often. Every row is
// "reported as per your device's data": a guess from words, not proof.
import { find, normalize, lineAt, AS_REPORTED } from "./match.js";
import { COMPANY_LIST } from "./companies.js";

export const SENSORS = [
  ["camera", "Camera", ["camera"]], ["microphone", "Microphone", ["microphone", "mic"]], ["location", "Location", ["location", "gps", "precise location"]],
  ["photos", "Photos", ["photos", "photo library", "media and files"]], ["contacts", "Contacts", ["contacts", "address book"]], ["bluetooth", "Bluetooth", ["bluetooth", "nearby devices"]],
  ["calendar", "Calendar", ["calendar"]], ["sms", "Text messages", ["sms", "text messages"]], ["calls", "Call logs", ["call log", "call logs", "phone calls"]],
  ["clipboard", "Clipboard", ["clipboard", "pasteboard"]], ["accessibility", "Accessibility (screen control)", ["accessibility"]], ["overlay", "Drawing over other apps", ["display over other apps", "appear on top", "draw over"]],
  ["notif", "Notification access", ["notification access", "notification listener"]], ["screen", "Screen recording", ["screen recording", "screen capture", "screen record"]],
  ["unknown", "Installing apps", ["install unknown apps", "install other apps"]], ["nfc", "NFC", ["nfc"]],
  ["wifi", "Wi-Fi scanning", ["wifi scan", "wi-fi scan", "wifi networks", "ssid", "bssid"]], ["local", "Local network and smart devices", ["local network", "airplay", "chromecast", "smart tv", "smart speaker", "mdns", "bonjour", "airtag", "beacon"]], ["uwb", "Ultra-wideband (close-range tracking)", ["ultra wideband", "ultra-wideband", "uwb", "nearby interaction"]], ["motion", "Motion and fitness", ["motion", "fitness", "body sensors", "activity recognition"]],
];
const ADS = ["ads", "ads and analytics", "attribution (which ad brought you)"];
const SKIP = new Set(["Apple", "Amazon Web Services", "Amazon CloudFront", "Akamai", "Cloudflare", "Fastly"]);
export const TRACKERS = (() => {
  const by = new Map();
  for (const [domain, company, role] of COMPANY_LIST) {
    if (SKIP.has(company) || role === "content delivery" || role === "app services" || role === "social") continue;
    const e = by.get(company) || { id: company, company, role, terms: [] }; e.terms.push(domain); by.set(company, e);
  }
  const extra = { Meta: ["facebook sdk", "facebook ads"], "Google (Firebase)": ["firebase"], Google: ["google ads", "admob", "google analytics"], AppsFlyer: ["appsflyer"], Adjust: ["adjust sdk"], Branch: ["branch sdk"], Mixpanel: ["mixpanel"], CleverTap: ["clevertap"], MoEngage: ["moengage"], Amplitude: ["amplitude"], Braze: ["braze"], OneSignal: ["onesignal"], AppLovin: ["applovin"], Unity: ["unity ads"], ironSource: ["ironsource"], InMobi: ["inmobi"], Criteo: ["criteo"] };
  for (const [c, t] of Object.entries(extra)) { const e = by.get(c) || by.get(c === "Meta" ? "Meta" : c); if (e) e.terms.push(...t); }
  return [...by.values()];
})();

// Ordinary things. Apple's own apps and web browsers use the camera, microphone, photos and so on all the time on a phone or a Mac: that is normal, not a finding.
const APPLE_OWN = new Set(["safari", "finder", "photos", "facetime", "calendar", "contacts", "mail", "messages", "maps", "siri", "notes", "reminders", "music", "preview", "quicktime player", "photo booth", "system settings", "camera", "phone", "wallet", "health", "files", "shortcuts", "voice memos", "findmy", "find my", "icloud", "apple", "spotlight", "keynote", "pages", "numbers", "imovie", "garageband"]);
const BROWSERS = new Set(["safari", "chrome", "google chrome", "firefox", "edge", "microsoft edge", "brave", "opera", "arc", "samsung internet", "duckduckgo", "vivaldi"]);
const isApple = (a) => APPLE_OWN.has(String(a).toLowerCase()), isBrowser = (a) => BROWSERS.has(String(a).toLowerCase());
const AUTO = /\b(always allow(ed)?|allow always|auto[- ]?allow(ed)?|allowed automatically|automatically allowed|without asking|never ask|no prompt|granted automatically)\b/i;
const NEG = /(?::|-|=)\s*(none|no apps?|nothing|off|0|not allowed|denied|disabled)\s*$|\b(no apps?|none)\b|\bnot allowed\b|\bdenied\b/i;
const PERM = /\b(allowed|always|denied|ask every time|ask next time|while using|granted|authori[sz]ed|permissions?|accessed|accesses|has access|access to|times|all the time|background|enabled|disabled|requested)\b/i;
const HEADING = /(system settings|privacy (&|and) security|location services|app permissions|permission manager|app privacy report|screen time|full disk access|special app access|app info)/i;
const BUNDLE = /\bcom\.[a-z0-9-]+\.[a-z0-9.-]+/i;
// A bare heading ("Location", "Location Services: On") is not a finding. A line that lists something, or says how often, or has a permission word, is.
const bareOk = (l, times) => !!times || PERM.test(l) || (/:\s*\S/.test(l) && !/:\s*(on|yes|off|none)\s*$/i.test(l));
const words = (l) => l.split(/\s+/).filter(Boolean).length;
// A short list item or heading, or a line that talks about permissions. Plain sentences (a CV, an article) are neither.
const listy = (l, app) => (words(l) <= 4 && !/[,@|]/.test(l)) || (app && words(l) <= 10) || (PERM.test(l) && words(l) <= 16);

const timesIn = (line) => { const m = /(\d{1,6})\s*(?:times|x|×|accesses|requests|hits)\b/i.exec(line) || /\b(?:accessed|used|contacted)\s+(\d{1,6})\b(?!\s*(?::|minutes?|mins?|hours?|hrs?|seconds?|days?|ago|am\b|pm\b))/i.exec(line); return m ? +m[1] : null; };

// text: string or array of lines. opts: { apps: [names the person chose or typed], fuzzy: true for typed or screenshot text, ocr }
export function analyse(text, opts = {}) {
  const lines = (Array.isArray(text) ? text : String(text).split(/\r?\n/)).map((l) => String(l).trim()).filter(Boolean);
  const apps = (opts.apps || []).filter(Boolean), fz = !!opts.fuzzy, hit = (line, term) => { const r = find(line, term, { ocr: !!opts.ocr }); return r && (r.exact || (fz && (opts.ocr || term.length >= 7))) ? r : null; };
  // The country's app list is a dataset too: apps named in the text are noticed without the person ticking them (whole names only, 3+ letters).
  const known = (opts.knownApps || []).filter((a) => a && a.length >= 3 && !apps.includes(a)), seesKnown = (line, a) => { const r = find(line, a, { ocr: !!opts.ocr, fuzzy: false }); return r && r.exact; };
  let ctx = null; // a heading such as "Camera" or "Location Services" that the lines under it belong to
  const rows = new Map(), normal = new Map(), sensorsSeen = new Set(), trackersSeen = new Set(), appsSeen = new Set();
  const sig = { perm: 0, appSensor: 0, bundle: 0, heads: 0, domains: 0 };
  // 0 = ordinary (a browser or an Apple app using the camera is what they are for), 1 = worth a look, 2 = flag
  const levelFor = (id, app, line, strong, times) => {
    if (AUTO.test(line)) return 2;
    if (id === "camera" || id === "microphone") return times > 2 && (!app || isBrowser(app)) ? 1 : 0;
    if (app && isApple(app) && !strong) return 0;
    return strong ? 2 : 1;
  };
  const add = (key, row) => { if (row.level === 0) { if (!normal.has(key)) normal.set(key, row); return; } const o = rows.get(key); if (o) { o.count += 1; o.times = (o.times || 0) + (row.times || 0); o.level = Math.max(o.level, row.level); } else rows.set(key, { ...row, count: 1, note: AS_REPORTED }); };
  const trackerList = opts.extraTrackers && opts.extraTrackers.length ? [...TRACKERS, ...opts.extraTrackers] : TRACKERS;
  for (const line of lines) {
    const inLine = [...apps.filter((a) => hit(line, a)), ...known.filter((a) => seesKnown(line, a))]; for (const a of inLine) appsSeen.add(a);
    const times = timesIn(line), strong = /\b(background|always|all the time|every)\b/i.test(line), neg = NEG.test(line);
    if (BUNDLE.test(line)) sig.bundle++; if (HEADING.test(line)) sig.heads++;
    let sawSensor = false;
    for (const [id, label, terms] of SENSORS) {
      let m = null; for (const t of terms) { m = hit(line, t); if (m) break; }
      if (!m || neg) continue; if (!listy(line, inLine.length)) continue; sensorsSeen.add(id); sawSensor = true; if (PERM.test(line)) sig.perm++; if (inLine.length || times) sig.appSensor++;
      if (!inLine.length && line.split(/\s+/).length <= 5 && !times) ctx = { id, label, method: m.method };
      if (inLine.length) for (const a of inLine) { const level = levelFor(id, a, line, strong, times); add(`s:${id}:${a}`, { id: `s:${id}:${a}`, kind: strong ? "background" : "access", what: label.toLowerCase(), sensor: id, title: `${a} and ${label.toLowerCase()}`, found: `${a} appears with ${label.toLowerCase()}`, app: a, level, times, evidence: line.slice(0, 200), method: m.method }); }
      else if (bareOk(line, times)) { const level = levelFor(id, null, line, strong, times); add(`s:${id}`, { id: `s:${id}`, kind: "access", what: label.toLowerCase(), title: `${label} appears in your report`, found: `${label} is mentioned`, level, times, evidence: line.slice(0, 200), method: m.method }); }
    }
    if (!sawSensor && !neg && ctx && inLine.length && line.split(/\s+/).length <= 6 && !/\.[a-z]{2,}/i.test(line)) for (const a of inLine) { sig.appSensor++; add(`s:${ctx.id}:${a}`, { id: `s:${ctx.id}:${a}`, kind: "access", what: ctx.label.toLowerCase(), sensor: ctx.id, title: `${a} and ${ctx.label.toLowerCase()}`, found: `${a} is listed under ${ctx.label.toLowerCase()}`, app: a, level: levelFor(ctx.id, a, line, false, times), times, evidence: line.slice(0, 200), method: ctx.method }); }
    for (const t of trackerList) {
      if (neg) break;
      let m = null; for (const term of t.terms) { m = hit(line, term); if (m && !inLine.length && !listy(line, 0) && !term.includes(".")) m = null; if (m) break; }
      if (!m) continue; trackersSeen.add(t.company); if (t.terms.some((x) => x.includes(".") && hit(line, x)) && /\b(contacted|requests?|connected|times|hits|calls?)\b/i.test(line)) sig.domains++;
      const level = ADS.includes(t.role) ? 2 : 1;
      if (inLine.length) for (const a of inLine) add(`t:${t.company}:${a}`, { id: `t:${t.company}:${a}`, kind: "tracker", what: "activity", title: `${a} and ${t.company}`, found: `${a} appears with ${t.company} (${t.role})`, app: a, company: t.company, level, times, evidence: line.slice(0, 200), method: m.method });
      else add(`t:${t.company}`, { id: `t:${t.company}`, kind: "tracker", what: "activity", title: `${t.company} appears in your report`, found: `${t.company} (${t.role})`, company: t.company, level, times, evidence: line.slice(0, 200), method: m.method });
    }
  }
  // Is this a device report at all? A CV, an article or a letter mentions "camera" or "location" in sentences. A report lists apps with what they can use,
  // or has settings headings, bundle names, domains in a list or permission words on several lines. If it is not one, say nothing about it.
  const deviceLike = sig.perm >= 2 || sig.appSensor >= 1 || sig.bundle >= 1 || sig.heads >= 1 || sig.domains >= 1 || (opts.apps || []).length > 0 && sig.perm >= 1;
  if (!deviceLike) return { rows: [], normal: [], sensors: [], trackers: [], apps: [...appsSeen], lines: lines.length, notDevice: true };
  const out = [...rows.values()].sort((a, b) => b.level - a.level || (b.times || 0) - (a.times || 0));
  return { rows: out, normal: [...normal.values()], sensors: [...sensorsSeen], trackers: [...trackersSeen], apps: [...appsSeen], lines: lines.length, notDevice: false };
}

export const TIP = {
  camera: "Set Camera to Ask every time or While using the app, and remove it from apps that do not take photos.",
  microphone: "Set Microphone to Ask or Don't allow for apps that are not calls or recorders.",
  location: "Pick Only while using the app, and turn off Precise location where a city is enough.",
  photos: "Choose Selected photos instead of All photos.", contacts: "Set Contacts to Don't allow unless the app truly calls or messages people.",
  bluetooth: "Turn off Nearby devices for apps that do not connect to a device.", clipboard: "Remove apps you do not trust from pasting access, and avoid copying passwords.",
  accessibility: "Open Accessibility and remove any app you do not use as a helper.", overlay: "Turn off Display over other apps for apps that do not need it.",
  "wi-fi scanning": "Turn off Wi-Fi scanning for apps that do not need it. Nearby network names can show where you are.", "local network": "Allow Local network only for apps that connect to a device at home, such as a speaker or TV.", "ultra-wideband": "Turn off Nearby interaction for apps that do not find a nearby device.",
  activity: "Turn on your system's tracking limits and reset or delete the advertising ID.", "text messages": "Do not give SMS to apps that are not messaging.", "call logs": "Do not give call logs to apps that are not dialers.",
};
export const tipFor = (what) => TIP[Object.keys(TIP).find((k) => what.startsWith(k)) || "activity"] || TIP.activity;

// A score that moves with what was found. Each guess counts a little, so a worse setup scores lower, down to 0.
export function finalScore(rows = [], rules = []) {
  let pts = 100;
  for (const r of rows) pts -= r.level === 0 ? 0 : (r.level >= 2 ? 6 : 2) + Math.min(4, Math.floor((r.times || 0) / 25));
  for (const r of rules) pts -= r.level >= 2 ? 4 : 1.5;
  pts = Math.max(0, Math.round(pts));
  return { score: pts, low: Math.max(0, pts - 5), high: Math.min(100, pts + 5), band: pts >= 80 ? "good" : pts >= 50 ? "fair" : "weak" };
}

export function tips(rows = []) {
  const seen = new Set(), out = [];
  for (const r of rows) { const k = r.what; if (seen.has(k)) continue; seen.add(k); out.push({ what: r.what, tip: tipFor(r.what), first: rows.filter((x) => x.what === k).slice(0, 3).map((x) => x.app || x.company).filter(Boolean) }); }
  return out.slice(0, 8);
}

// What to watch for. Ordinary use is fine: a browser or an Apple app using the camera on a call is what it is for. These are the patterns that are not.
export const WATCH = [
  "Camera or microphone set to always allow, or allowed without a prompt. Choose Ask every time, or only while you use the app.",
  "A browser using the camera or microphone more than twice when you did not start a call or a recording.",
  "The green or orange dot (camera or microphone in use) showing when you are not in a call.",
  "An app you do not use asking for Accessibility, Display over other apps, Device admin or Install unknown apps.",
  "Location set to Always for an app that is not a map, a ride or a delivery app.",
  "A screen-sharing or remote-control app you did not install yourself, or someone on a call asking you to install one.",
  "Anyone asking you to run a command, install an app from a link or read out a code.",
];
