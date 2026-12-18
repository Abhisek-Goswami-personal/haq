// The usage ledger: for each use of a sensor or personal data, WHO did it, WHAT, WHEN, WHERE it might go
// and what you can ASK. Pure functions over a parsed iPhone App Privacy Report.
// "Where it might go" lists companies the same app contacted. It is context, never proof of what was sent.
import { CAT_LABEL, appName } from "./report.js";

export const GOES_NOTE = "Haq can see who this app talked to, not what it sent. A match is a reason to ask, not proof.";
export const NO_GOES = "Not visible from here. The app maker has to tell you who got it. That is what the letter asks.";

const SENSITIVE = new Set(["camera", "microphone", "location", "contacts", "photos", "mediaLibrary"]);

// Group the domains one app contacted by company, ad and tracking ones first.
export function goesFor(report, appId) {
  const by = new Map();
  for (const d of report.domains || []) {
    if (!d.apps.includes(appId)) continue;
    const name = d.company?.name || "unknown", key = name.startsWith("unnamed") || name === "unknown" ? "?" : name;
    const e = by.get(key) || { company: key === "?" ? null : key, role: key === "?" ? "unknown" : d.company.role, domains: [], hits: 0, tracker: false };
    e.domains.push(d.domain); e.hits += d.hits; e.tracker ||= d.tracker; by.set(key, e);
  }
  return [...by.values()].sort((a, b) => b.tracker - a.tracker || b.hits - a.hits);
}

const when = (t, tz) => new Date(t).toLocaleString([], { weekday: "short", hour: "2-digit", minute: "2-digit" });

export function rowsFromReport(report) {
  const rows = [], days = report.window?.days || 7;
  for (const a of report.apps || []) {
    const goes = goesFor(report, a.id);
    for (const [cat, c] of Object.entries(a.access || {})) {
      if (!c.count || !SENSITIVE.has(cat)) continue;
      const last = c.events?.length ? Math.max(...c.events) : null;
      rows.push({ source: "iphone", appId: a.id, who: a.name, cat, what: CAT_LABEL[cat] || cat, count: c.count, night: c.night, last, bg: false,
        when: `${c.count} time${c.count === 1 ? "" : "s"} in ${days} days${last ? ", last " + when(last) : ""}${c.night ? `; ${c.night} between midnight and 5am` : ""}`,
        goes, kind: c.night >= 2 ? "night" : "access" });
    }
  }
  return rows.sort((x, y) => y.night - x.night || y.count - x.count);
}
// Plain text a person can keep, print or give to a lawyer. Built here, never sent.
export function rowText(r) {
  const goes = r.goes === null ? NO_GOES : r.goes.length ? r.goes.slice(0, 6).map((g) => (g.company ? `${g.company} (${g.role})` : "unnamed addresses") + (g.tracker ? ", flagged as tracking" : "")).join("; ") : "No other company shown in the report.";
  return `${r.who} used your ${r.what.toLowerCase()}: ${r.when}. Where it might go: ${goes}`;
}
export const ledgerText = (rows) => rows.map(rowText).join("\n");
export const cats = (rows) => [...new Set(rows.map((r) => r.cat))];
