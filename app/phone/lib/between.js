// "Between your apps": which companies were reached by more than one of your apps, and what that
// could let them do. From the iPhone report only. The report shows WHO was contacted, not WHAT was
// sent, and it cannot show whether you agreed. Wording is "could", never "does".
const PROFILING = /ads|analytics|attribution|audience|messaging/;

export function between(report) {
  const apps = new Map(report.apps.map((a) => [a.id, a]));
  const by = new Map();
  for (const d of report.domains) {
    if (d.bare || d.company.name === "unknown" || d.company.name.startsWith("unnamed")) continue; // never guess
    const e = by.get(d.company.name) || { company: d.company.name, roles: new Set(), ids: new Set(), hits: 0, tracker: false, domains: [] };
    e.roles.add(d.company.role); d.apps.forEach((a) => e.ids.add(a)); e.hits += d.hits; e.tracker ||= d.tracker; e.domains.push(d.domain); by.set(d.company.name, e);
  }
  const rows = [];
  for (const e of by.values()) {
    const ids = [...e.ids]; const roles = [...e.roles];
    const cats = new Set(); for (const id of ids) for (const [c, v] of Object.entries(apps.get(id)?.access || {})) if (v.count) cats.add(c);
    rows.push({ company: e.company, roles, apps: ids.map((id) => apps.get(id)?.name || id), ids, hits: e.hits, tracker: e.tracker, shared: ids.length >= 2, profiling: roles.some((r) => PROFILING.test(r)), cats: [...cats], domains: e.domains });
  }
  rows.sort((a, b) => Number(b.shared && b.profiling) - Number(a.shared && a.profiling) || b.ids.length - a.ids.length || b.hits - a.hits);
  const pairs = new Map();
  for (const r of rows) if (r.shared && r.profiling) for (let i = 0; i < r.ids.length; i++) for (let j = i + 1; j < r.ids.length; j++) {
    const key = [r.apps[i], r.apps[j]].sort().join(" + "); const p = pairs.get(key) || { a: r.apps[i], b: r.apps[j], via: [] }; p.via.push(r.company); pairs.set(key, p);
  }
  return { rows, linked: [...pairs.values()].sort((x, y) => y.via.length - x.via.length), sharedProfiling: rows.filter((r) => r.shared && r.profiling).length };
}

export function sentence(r) {
  const n = r.apps.length, names = r.apps.slice(0, 5).join(", ") + (n > 5 ? ` and ${n - 5} more` : "");
  if (!r.shared) return `${r.company} was contacted by ${names}.`;
  if (r.profiling) return `${r.company} (${r.roles.join(", ")}) was contacted by ${n} of your apps: ${names}. A company that sees several apps could link what you do in each one into one picture of you. The report shows who was contacted, not what was sent, and it cannot show whether you agreed.`;
  return `${r.company} (${r.roles.join(", ")}) was contacted by ${n} of your apps: ${names}. This kind of service is usually just hosting or delivery, and is common.`;
}
