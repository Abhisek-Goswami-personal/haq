// "How much are you tracked?" A rough, honest scale built only from what Haq actually checked on this device and what the person added.
// It is Haq's own scale, not an official one. It shows every part that counted so the person can see why.
const clip = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
export function trackingLevel({ items = [], sensors = [], rows = [], uniq = { bits: 0 }, silent = 0 } = {}) {
  const parts = [];
  const bits = uniq.bits || 0, fp = Math.round(clip(bits / 33, 0, 1) * 40);
  parts.push({ label: "Clues that can recognise this device", value: fp, max: 40, detail: items.length ? `${uniq.seen || 0} details, about ${bits} bits` : "not checked yet" });
  const sil = clip(silent * 4, 0, 24); parts.push({ label: "Sensors any page can read without asking", value: sil, max: 24, detail: `${silent} readable` });
  const trackers = new Set(rows.filter((r) => r.kind === "tracker").map((r) => r.company || r.title)); const tr = clip(trackers.size * 8, 0, 24);
  parts.push({ label: "Tracker companies in what you added", value: tr, max: 24, detail: trackers.size ? [...trackers].slice(0, 5).join(", ") : "none found in what you added" });
  const bg = rows.filter((r) => r.typical && (r.typical.verdict === "background" || r.typical.verdict === "unusual")).length; const bgp = clip(bg * 4, 0, 12);
  parts.push({ label: "Access that is not usual for the kind of app", value: bgp, max: 12, detail: `${bg} found` });
  const off = items.find((x) => /do not track|global privacy/i.test(x.label || "") && x.value === "Off"); const gpc = off ? 0 : 0; void gpc;
  const score = clip(parts.reduce((a, p) => a + p.value, 0), 0, 100);
  const level = score < 25 ? "low" : score < 50 ? "some" : score < 75 ? "high" : "very high";
  return { score, level, parts, checked: items.length > 0 };
}
