// Turns an iPhone report summary into plain cards. Counts and times only; never a verdict.
import { CAT_LABEL } from "./report.js";

const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

export function frequencyCards(report) {
  const by = {};
  for (const a of report.apps) for (const [cat, c] of Object.entries(a.access)) {
    if (!c.count) continue;
    (by[cat] ??= { cat, total: 0, apps: [] }); by[cat].total += c.count; by[cat].apps.push({ name: a.name, id: a.id, count: c.count, night: c.night, minutes: Math.round(c.minutes) });
  }
  const days = report.window?.days || 7;
  return Object.values(by).sort((a, b) => b.total - a.total).map((g) => {
    g.apps.sort((x, y) => y.count - x.count);
    return {
      cat: g.cat, title: `${CAT_LABEL[g.cat] || g.cat} used ${plural(g.total, "time")} in ${plural(days, "day")} by ${plural(g.apps.length, "app")}`,
      lines: g.apps.slice(0, 6).map((x) => `${x.name}: ${plural(x.count, "time")}${x.night ? `, ${x.night} between midnight and 5am` : ""}${x.minutes ? `, about ${x.minutes} min in total` : ""}`),
      more: Math.max(0, g.apps.length - 6),
    };
  });
}

export function nightCards(report) {
  const out = [];
  for (const a of report.apps) for (const [cat, c] of Object.entries(a.access)) if (c.night >= 2) out.push({ app: a.name, id: a.id, cat, night: c.night, text: `${a.name} used your ${(CAT_LABEL[cat] || cat).toLowerCase()} ${plural(c.night, "time")} between midnight and 5am. This can be normal (an alarm, a call). Open the app's permissions if it is not.` });
  return out.sort((x, y) => y.night - x.night);
}

export function trackerCards(report) {
  const out = [];
  for (const a of report.apps) if (a.trackers) out.push({ app: a.name, id: a.id, trackers: a.trackers, text: `${a.name} contacted ${plural(a.trackers, "domain")} that your device flags as tracking across apps or websites.` });
  return out.sort((x, y) => y.trackers - x.trackers);
}

// Timeline: events per app and category per day, for drawing.
export function timeline(report, maxRows = 8) {
  if (!report.window) return { rows: [], from: 0, to: 0 };
  const { from, to } = report.window; const rows = [];
  for (const a of report.apps) for (const [cat, c] of Object.entries(a.access)) if (c.events.length) rows.push({ label: `${a.name} · ${CAT_LABEL[cat] || cat}`, events: c.events, total: c.count });
  rows.sort((x, y) => y.total - x.total);
  return { rows: rows.slice(0, maxRows), from, to };
}

// Connection map: apps (left) to company groups (right); only apps and companies shown.
export function connections(report, maxApps = 7) {
  const edges = []; const apps = [...report.apps].filter((a) => a.domains.length).sort((x, y) => y.hits - x.hits).slice(0, maxApps);
  const byDomain = new Map(report.domains.map((d) => [d.domain, d]));
  for (const a of apps) {
    const seen = new Map();
    for (const dn of a.domains) { const d = byDomain.get(dn); if (!d) continue; const key = d.company.name; const e = seen.get(key) || { app: a.name, company: key, tracker: false, domains: 0 }; e.tracker ||= d.tracker; e.domains++; seen.set(key, e); }
    edges.push(...seen.values());
  }
  return { apps: apps.map((a) => a.name), companies: [...new Set(edges.map((e) => e.company))], edges };
}

// What changed since the last saved summary (the person opted in to keep it).
export function summaryOf(report, now = Date.now()) {
  return { when: now, apps: Object.fromEntries(report.apps.map((a) => [a.id, Object.fromEntries(Object.entries(a.access).map(([c, v]) => [c, v.count]))])), trackerDomains: report.totals.trackerDomains };
}
export function changed(prev, cur) {
  if (!prev) return null;
  const out = { newApps: [], more: [], trackerDelta: cur.trackerDomains - (prev.trackerDomains || 0) };
  for (const [id, cats] of Object.entries(cur.apps)) {
    if (!prev.apps[id]) { if (Object.keys(cats).length) out.newApps.push({ id, cats: Object.keys(cats) }); continue; }
    for (const [cat, n] of Object.entries(cats)) { const was = prev.apps[id][cat] || 0; if (n > was && (was === 0 || n >= was * 2)) out.more.push({ id, cat, was, now: n }); }
  }
  return out;
}

// When during the day each sensor was used, in the device's own clock. Counts only, never a verdict.
export function hourly(report, tzOffsetMin = new Date().getTimezoneOffset()) {
  const bins = new Array(24).fill(0), byCat = {};
  for (const a of report.apps) for (const [cat, c] of Object.entries(a.access)) for (const t of c.events || []) {
    const h = new Date(t - tzOffsetMin * 60000).getUTCHours(); bins[h]++; (byCat[cat] ??= new Array(24).fill(0))[h]++;
  }
  const total = bins.reduce((x, y) => x + y, 0), peak = total ? bins.indexOf(Math.max(...bins)) : -1, night = bins.slice(0, 5).reduce((x, y) => x + y, 0);
  return { bins, byCat, total, peak, night, nightShare: total ? Math.round((night / total) * 100) : 0 };
}

// Different apps using the same sensor within a short gap. Many apps waking together can mean a shared trigger or shared code.
export function coAccess(report, gapMs = 60000, minTimes = 2) {
  const by = {};
  for (const a of report.apps) for (const [cat, c] of Object.entries(a.access)) for (const t of c.events || []) (by[cat] ??= []).push({ t, app: a.name });
  const out = [];
  for (const [cat, ev] of Object.entries(by)) {
    ev.sort((x, y) => x.t - y.t); const pairs = new Map();
    for (let i = 0; i < ev.length; i++) for (let j = i + 1; j < ev.length && ev[j].t - ev[i].t <= gapMs; j++) {
      if (ev[i].app === ev[j].app) continue;
      const key = [ev[i].app, ev[j].app].sort().join("|"), p = pairs.get(key) || { apps: key.split("|"), times: 0, last: 0 };
      p.times++; p.last = Math.max(p.last, ev[j].t); pairs.set(key, p);
    }
    for (const p of pairs.values()) if (p.times >= minTimes) out.push({ cat, apps: p.apps, times: p.times, last: p.last });
  }
  return out.sort((x, y) => y.times - x.times);
}
