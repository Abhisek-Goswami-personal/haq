// Compare this report with an earlier one that the PERSON kept as a file. Haq stores nothing between visits:
// the snapshot is a small file the person downloads and later hands back. It holds ids, labels, states and levels only,
// never your device details, apps, accounts or location.
export const SNAP_VERSION = 1;
const VALUE_OK = new Set(["perm-geolocation", "perm-camera", "perm-microphone", "perm-notifications", "gpc"]);
const clip = (x, n = 80) => String(x ?? "").slice(0, n);

export function snapshot(rep, when = new Date()) {
  return {
    haq: "know-your-data-snapshot", v: SNAP_VERSION, when: when.toISOString(),
    items: (rep.items || []).map((x) => ({ id: clip(x.id, 40), label: clip(x.label), level: +x.level || 0, ...(VALUE_OK.has(x.id) ? { value: clip(x.value, 20) } : {}) })),
    sensors: (rep.sensors || []).map((x) => ({ id: clip(x.id, 40), label: clip(x.label), state: clip(x.state, 12), level: +x.level || 0 })),
    rules: (rep.rules || []).map((x) => ({ id: clip(x.id, 60), title: clip(x.title, 120), level: +x.level || 0 })),
  };
}

// A file from outside is data: check its shape, keep only the known fields, cap the sizes.
export function parseSnapshot(text) {
  let j; try { j = JSON.parse(String(text).slice(0, 200000)); } catch { return null; }
  if (!j || j.haq !== "know-your-data-snapshot" || j.v !== SNAP_VERSION) return null;
  const arr = (a, f) => (Array.isArray(a) ? a.slice(0, 200).filter((x) => x && typeof x.id === "string").map(f) : []);
  return {
    when: clip(j.when, 30),
    items: arr(j.items, (x) => ({ id: clip(x.id, 40), label: clip(x.label), level: +x.level || 0, value: x.value == null ? undefined : clip(x.value, 20) })),
    sensors: arr(j.sensors, (x) => ({ id: clip(x.id, 40), label: clip(x.label), state: clip(x.state, 12), level: +x.level || 0 })),
    rules: arr(j.rules, (x) => ({ id: clip(x.id, 60), title: clip(x.title, 120), level: +x.level || 0 })),
  };
}

const STATE = { read: "read without asking", asks: "asks first", blocked: "blocked", missing: "not available", silent: "gave no reading" };
const by = (a) => new Map(a.map((x) => [x.id, x]));

// older, newer: snapshots (or reports). Returns plain-language changes and a one-line verdict.
export function compare(older, newer) {
  const out = [], so = by(older.sensors || []), sn = by(newer.sensors || []);
  for (const [id, n] of sn) { const o = so.get(id); if (o && o.state !== n.state) out.push({ kind: "sensor", id, worse: (n.state === "read") && o.state !== "read", plain: `${n.label}: was ${STATE[o.state] || o.state}, now ${STATE[n.state] || n.state}.` }); else if (!o) out.push({ kind: "sensor", id, worse: n.state === "read", plain: `${n.label}: new in this report (${STATE[n.state] || n.state}).` }); }
  for (const [id, o] of so) if (!sn.has(id)) out.push({ kind: "sensor", id, worse: false, plain: `${o.label}: in the earlier report, not in this one.` });
  const io = by(older.items || []), inn = by(newer.items || []);
  for (const [id, n] of inn) { const o = io.get(id); if (o && o.value !== undefined && n.value !== undefined && o.value !== n.value) out.push({ kind: "setting", id, worse: n.value === "Allowed", plain: `${n.label}: was ${o.value}, now ${n.value}.` }); }
  const ro = by(older.rules || []), rn = by(newer.rules || []);
  for (const [id, n] of rn) { const o = ro.get(id); if (!o) out.push({ kind: "rule", id, worse: true, plain: `New finding: ${n.title}.` }); else if (o.level !== n.level) out.push({ kind: "rule", id, worse: n.level > o.level, plain: `${n.title}: level ${o.level} to ${n.level}.` }); }
  for (const [id, o] of ro) if (!rn.has(id)) out.push({ kind: "rule", id, worse: false, plain: `No longer found: ${o.title}.` });
  const worse = out.filter((c) => c.worse).length, better = out.length - worse;
  const verdict = !out.length ? "Nothing changed between the two reports." : `${out.length} changes: ${worse} to look at, ${better} neutral or better. Reported as per your device's data; a change is a reason to look, not proof.`;
  return { changes: out, verdict, olderWhen: older.when || "" };
}
