// Copies the parts of Haq's platform rule packs that the "Know your data" lab shows (rules, grievance contact, sources) into one small data file.
// Run: node scripts/packmap.mjs. A test checks the committed file matches what this makes, so the lab never drifts from the packs.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
const root = fileURLToPath(new URL("..", import.meta.url));
export function build() {
  const dir = join(root, "packs/platforms"), out = {};
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".json")).sort()) {
    const p = JSON.parse(readFileSync(join(dir, f), "utf8"));
    out[p.name.toLowerCase()] = { id: p.id, name: p.name, category: p.category, version: p.version, status: p.status, reviewer: p.review && p.review.reviewer_type, kind: p.kind,
      grievance: p.grievance ? { email: p.grievance.email || "", note: p.grievance.email_note || "", text: p.grievance.text || "", url: p.grievance.url || "" } : null,
      rules: (p.rules || []).map((r) => ({ id: r.id, title: r.title, text: r.text, source: r.source })), sources: (p.sources || []).map((s) => ({ title: s.title, url: s.url })) };
  }
  return "// Generated from packs/platforms/*.json by scripts/packmap.mjs. Do not edit by hand.\nexport const PACKS = " + JSON.stringify(out, null, 1) + ";\nexport const packFor = (app) => PACKS[String(app || \"\").toLowerCase().trim()] || null;\n";
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { writeFileSync(join(root, "app/phone/lib/packmap.js"), build()); console.log("packmap written"); }
