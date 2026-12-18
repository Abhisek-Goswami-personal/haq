// Reads an iPhone "App Privacy Report" (newline-delimited JSON) on the device.
// Pure functions: no network, no storage. The worker and the tests share them.
// Two layouts exist (Apple's documented one, and an older "v4" one); unknown lines are skipped.
import { companyFor, isIp } from "./companies.js";

export const TCC = {
  kTCCServiceCamera: "camera", kTCCServiceMicrophone: "microphone", kTCCServicePhotos: "photos",
  kTCCServiceAddressBook: "contacts", kTCCServiceMediaLibrary: "mediaLibrary", kTCCServiceLiverpool: "location",
};
export const CAT_LABEL = { camera: "Camera", microphone: "Microphone", location: "Location", photos: "Photos", contacts: "Contacts", mediaLibrary: "Media library", screenRecording: "Screen recording", other: "Other" };

const APP_NAMES = {
  "com.burbn.instagram": "Instagram", "com.facebook.Facebook": "Facebook", "com.facebook.Messenger": "Messenger", "net.whatsapp.WhatsApp": "WhatsApp",
  "com.zhiliaoapp.musically": "TikTok", "com.toyopagroup.picaboo": "Snapchat", "com.google.ios.youtube": "YouTube", "com.google.Maps": "Google Maps",
  "com.google.Gmail": "Gmail", "com.google.chrome.ios": "Chrome", "ph.telegra.Telegraph": "Telegram", "com.atebits.Tweetie2": "X", "com.spotify.client": "Spotify",
  "com.ubercab.UberClient": "Uber", "com.linkedin.LinkedIn": "LinkedIn", "com.apple.mobilesafari": "Safari", "com.apple.camera": "Camera (Apple)", "com.apple.Maps": "Maps (Apple)",
};
export const appName = (id) => APP_NAMES[id] || id;

const str = (v, max = 200) => (typeof v === "string" ? v.slice(0, max) : "");
const num = (v, d = 0) => (Number.isFinite(v) ? v : d);

export function normalize(o) {
  if (!o || typeof o !== "object" || Array.isArray(o)) return null;
  const t = Date.parse(o.timeStamp ?? o.timestamp ?? o.firstTimeStamp ?? "");
  if (o.type === "networkActivity" || (typeof o.domain === "string" && !o.accessor)) {
    const domain = str(o.domain).toLowerCase().replace(/\.$/, "");
    if (!domain || !/^[a-z0-9._:\-\[\]]+$/.test(domain)) return null;
    return { kind: "net", domain, app: str(o.bundleID), hits: Math.max(1, num(o.hits, 1)), tracker: o.domainType === 1, owner: str(o.domainOwner) || null, t, first: Date.parse(o.firstTimeStamp ?? "") || t };
  }
  if (o.accessor && typeof o.accessor === "object") {
    const cat = str(o.category) || TCC[o.tccService] || (o.tccService ? "other" : "");
    const app = str(o.accessor.identifier);
    if (!cat || !app) return null;
    return { kind: "acc", app, cat, phase: str(o.kind), id: str(o.identifier) || `${app}|${cat}`, t };
  }
  return null;
}

export function parseLine(line) {
  const s = line.trim();
  if (!s) return { empty: true };
  let o;
  try { o = JSON.parse(s); } catch { return { bad: true }; }
  const rec = normalize(o);
  return rec ? { rec, doc: o.type === "access" || o.type === "networkActivity" } : { bad: true };
}

export class Aggregator {
  constructor({ longHours = 3, tzOffsetMin = new Date().getTimezoneOffset(), maxApps = 500, maxDomains = 5000 } = {}) {
    Object.assign(this, { longMs: longHours * 3600e3, tz: tzOffsetMin, maxApps, maxDomains });
    this.apps = new Map(); this.domains = new Map(); this.open = new Map();
    this.lines = 0; this.skipped = 0; this.docLines = 0; this.v4Lines = 0; this.min = Infinity; this.max = -Infinity; this.dropped = 0;
  }
  addLine(line) {
    const r = parseLine(line);
    if (r.empty) return;
    this.lines++;
    if (r.bad) { this.skipped++; return; }
    r.doc ? this.docLines++ : this.v4Lines++;
    this.add(r.rec);
  }
  app(id) {
    let a = this.apps.get(id);
    if (!a && this.apps.size >= this.maxApps) { this.dropped++; return null; }
    if (!a) this.apps.set(id, (a = { id, access: {}, domains: new Set(), hits: 0 }));
    return a;
  }
  add(rec) {
    if (Number.isFinite(rec.t)) { this.min = Math.min(this.min, rec.t); this.max = Math.max(this.max, rec.t); }
    if (rec.kind === "acc") {
      const a = this.app(rec.app); if (!a) return;
      const c = (a.access[rec.cat] ??= { count: 0, minutes: 0, night: 0, long: 0, events: [] });
      const key = `${rec.app}|${rec.cat}|${rec.id}`;
      if (rec.phase === "intervalEnd") {
        const st = this.open.get(key);
        if (st !== undefined) {
          this.open.delete(key);
          const d = rec.t - st;
          if (d > this.longMs) c.long++; else if (d >= 0) c.minutes += d / 60000;
        }
        return;
      }
      c.count++;
      if (Number.isFinite(rec.t)) {
        if (new Date(rec.t - this.tz * 60000).getUTCHours() < 5) c.night++;
        if (c.events.length < 400) c.events.push(rec.t);
        if (rec.phase === "intervalBegin") this.open.set(key, rec.t);
      }
    } else {
      let d = this.domains.get(rec.domain);
      if (!d && this.domains.size >= this.maxDomains) { this.dropped++; return; }
      if (!d) this.domains.set(rec.domain, (d = { domain: rec.domain, hits: 0, apps: new Set(), tracker: false, owner: null, bare: isIp(rec.domain) }));
      d.hits += rec.hits; d.tracker ||= rec.tracker; d.owner ||= rec.owner;
      if (rec.app) { d.apps.add(rec.app); const a = this.app(rec.app); if (a) { a.domains.add(rec.domain); a.hits += rec.hits; } }
    }
  }
  result() {
    const unclosed = new Map();
    for (const k of this.open.keys()) { const [app, cat] = k.split("|"); unclosed.set(`${app}|${cat}`, 1); }
    const apps = [...this.apps.values()].map((a) => ({
      id: a.id, name: appName(a.id), access: Object.fromEntries(Object.entries(a.access).map(([cat, c]) => [cat, { ...c, unclosed: unclosed.has(`${a.id}|${cat}`) }])),
      domains: [...a.domains], trackers: [...a.domains].filter((d) => this.domains.get(d)?.tracker).length, hits: a.hits,
    }));
    const domains = [...this.domains.values()].map((d) => ({ ...d, apps: [...d.apps], company: companyFor(d.domain, d.owner) })).sort((a, b) => b.hits - a.hits);
    const have = Number.isFinite(this.min);
    const days = have ? Math.max(1, Math.round((this.max - this.min) / 864e5)) : 0;
    const warnings = [];
    if (this.skipped) warnings.push(`${this.skipped} lines could not be read and were skipped.`);
    if (this.dropped) warnings.push("The file was very large; some apps or domains were left out.");
    if (apps.some((a) => Object.values(a.access).some((c) => c.long || c.unclosed))) warnings.push("Some use intervals never closed or ran for hours; Haq left them out of the minutes. They are probably not real.");
    return {
      schema: this.docLines && this.v4Lines ? "mixed" : this.docLines ? "documented" : this.v4Lines ? "v4" : "unknown",
      lines: this.lines, skipped: this.skipped, window: have ? { from: this.min, to: this.max, days } : null,
      apps, domains,
      totals: { apps: apps.length, domains: domains.length, trackerDomains: domains.filter((d) => d.tracker).length, bareIps: domains.filter((d) => d.bare).length, accessEvents: apps.reduce((n, a) => n + Object.values(a.access).reduce((m, c) => m + c.count, 0), 0) },
      warnings,
    };
  }
}

export function parseText(text, opts) { const g = new Aggregator(opts); for (const l of text.split("\n")) g.addLine(l); return g.result(); }
