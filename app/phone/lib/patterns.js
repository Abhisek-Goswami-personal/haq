// Patterns across everything the person added: many apps, many screenshots. Pure functions on matched rows; no network.
// A pattern is a reason to look, not proof. Every line says what it counted.
const RISKY = [["contacts", "photos", "Contacts and your photos together can build a picture of who you know and what you do."], ["location", "contacts", "Location with contacts can show where you and the people you know spend time."],
  ["microphone", "camera", "Camera and microphone together can record you."], ["sms", "contacts", "Messages with contacts can be used to reach people you know."], ["location", "calls", "Location with call logs can link who you call to where you are."]];
export function patterns(rows = []) {
  const out = [], byApp = new Map(), bySensor = new Map(), trackers = new Map();
  for (const r of rows) {
    if (r.kind === "tracker") { const c = r.company || r.title; if (r.app) { const s = trackers.get(c) || new Set(); s.add(r.app); trackers.set(c, s); } continue; }
    if (!r.app || !r.sensor) continue;
    const a = byApp.get(r.app) || new Set(); a.add(r.sensor); byApp.set(r.app, a);
    const s = bySensor.get(r.sensor) || new Set(); s.add(r.app); bySensor.set(r.sensor, s);
  }
  for (const [app, set] of byApp) {
    if (set.size >= 3) out.push({ id: `many:${app}`, level: 2, text: `${app} shows up with ${set.size} different kinds of access (${[...set].join(", ")}).` });
    for (const [a, b, why] of RISKY) if (set.has(a) && set.has(b)) out.push({ id: `combo:${app}:${a}:${b}`, level: 2, text: `${app} has ${a} and ${b}. ${why}` });
  }
  for (const [sensor, apps] of bySensor) if (apps.size >= 3) out.push({ id: `spread:${sensor}`, level: 1, text: `${apps.size} of your apps have ${sensor} access (${[...apps].slice(0, 6).join(", ")}). Check each one still needs it.` });
  for (const [company, apps] of trackers) if (apps.size >= 2) out.push({ id: `tracker:${company}`, level: 2, text: `${company} shows up with ${apps.size} apps (${[...apps].slice(0, 6).join(", ")}). One company seeing several apps can link what you do in each.` });
  const heavy = rows.filter((r) => (r.times || 0) >= 50 && r.app); for (const r of heavy.slice(0, 3)) out.push({ id: `heavy:${r.id}`, level: 1, text: `${r.app} used ${r.what} ${r.times} times in what you added. That is often.` });
  const unusual = rows.filter((r) => r.typical && (r.typical.verdict === "unusual" || r.typical.verdict === "background")); if (unusual.length >= 2) out.push({ id: "unusual", level: 2, text: `${unusual.length} findings are not usual for the kind of app (${[...new Set(unusual.map((r) => r.app))].slice(0, 5).join(", ")}). Haq's own guess, so check each.` });
  return out.sort((x, y) => y.level - x.level);
}
