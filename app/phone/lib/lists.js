// "Update Haq's lists": the newest tips, app names and tracker words, fetched ONLY on the person's tap, ONLY from Haq's own
// site (the same address as this page), sending nothing about the person. The answer is held in this page's memory:
// it is gone when the tab closes or reloads, and "Clear Haq's check data" wipes it. It is asked for again each visit.
// A downloaded list is data: it is checked here, trimmed, and shown as plain text only.
export const LISTS_FILE = "lists.json";
export const LISTS_VERSION = 1;
const str = (x, n) => (typeof x === "string" ? x.slice(0, n) : "");
const https = (u) => { try { const x = new URL(u); return x.protocol === "https:" ? x.href.slice(0, 300) : ""; } catch { return ""; } };
const KINDS = new Set(["official", "explainer", "advice"]);

export function validateLists(text) {
  if (typeof text !== "string" || text.length > 200000) return null;
  let j; try { j = JSON.parse(text); } catch { return null; }
  if (!j || j.haq !== "know-your-data-lists" || j.v !== LISTS_VERSION) return null;
  const tips = (Array.isArray(j.tips) ? j.tips : []).slice(0, 100).flatMap((t) => {
    if (!t || typeof t !== "object") return [];
    const id = str(t.id, 40), title = str(t.title, 120), plain = str(t.plain, 900), kind = KINDS.has(t.kind) ? t.kind : "";
    if (!id || !title || !plain || !kind) return [];
    const src = t.source ? { label: str(t.source.label, 120), url: https(t.source.url) } : null;
    if (kind !== "advice" && (!src || !src.url || !src.label)) return []; // a sourced tip must carry its source
    return [{ id: "up-" + id, title, plain, kind, source: kind === "advice" ? null : src, country: str(t.country, 2).toUpperCase() }];
  });
  const apps = {}; for (const [c, list] of Object.entries(j.apps && typeof j.apps === "object" ? j.apps : {}).slice(0, 12)) { if (/^[A-Z]{2}$/.test(c) && Array.isArray(list)) apps[c] = list.slice(0, 200).map((a) => str(a, 60).trim()).filter(Boolean); }
  const trackers = (Array.isArray(j.trackers) ? j.trackers : []).slice(0, 200).flatMap((t) => {
    if (!t || typeof t !== "object") return [];
    const company = str(t.company, 60), role = str(t.role, 40), terms = (Array.isArray(t.terms) ? t.terms : []).slice(0, 10).map((x) => str(x, 60).trim()).filter((x) => x.length >= 4);
    return company && terms.length ? [{ id: company, company, role: role || "ads", terms }] : [];
  });
  return { updated: str(j.updated, 10), tips, apps, trackers };
}
