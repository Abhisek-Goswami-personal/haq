// Tests for the Report engine. Run: node tests/test_report.mjs
import { readFileSync } from "node:fs";
import { buildReport, drafts } from "../app/report-engine.js";

const read = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), "utf8"));
const pack = read("packs/report/india.json");
const uber = read("packs/platforms/uber.json");
const linkedin = read("packs/platforms/linkedin.json");
let failed = 0;

function test(name, fn) {
  try { fn(); console.log(`ok   ${name}`); }
  catch (e) { failed++; console.log(`FAIL ${name}\n     ${e.message}`); }
}
const eq = (a, b, msg) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${msg}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`); };
const refs = (r) => r.laws.map((l) => l.ref);
const ids = (r) => r.routes.map((x) => x.id);

test("cab abuse, no answers: only the unconditional law", () => {
  const r = buildReport({ pack, platform: uber, platformChoice: "uber", incidentId: "cab-abuse", answers: {} });
  eq(refs(r), ["BNS 352"], "laws");
});

test("cab abuse, woman + sexual remarks: adds BNS 79 and 75, and NCW", () => {
  const r = buildReport({ pack, platform: uber, platformChoice: "uber", incidentId: "cab-abuse", answers: { victim_woman: true, sexual: true } });
  eq(refs(r), ["BNS 352", "BNS 79", "BNS 75"], "laws");
  if (!ids(r).includes("ncw")) throw new Error("NCW route missing");
});

test("Uber is not an intermediary: no GAC appeal, no 15-day deadline", () => {
  const r = buildReport({ pack, platform: uber, platformChoice: "uber", incidentId: "cab-abuse", answers: {} });
  if (ids(r).includes("gac")) throw new Error("GAC should not show for Uber");
  const g = r.routes.find((x) => x.id === "platform_grievance");
  eq(g.deadline, null, "grievance deadline");
});

test("LinkedIn is an intermediary: GAC appeal and 15-day deadline", () => {
  const r = buildReport({ pack, platform: linkedin, platformChoice: "linkedin", incidentId: "online-harassment", answers: {} });
  if (!ids(r).includes("gac")) throw new Error("GAC missing");
  const g = r.routes.find((x) => x.id === "platform_grievance");
  if (!/15 days/.test(g.deadline)) throw new Error("15-day deadline missing");
});

test("in danger: emergency route comes first", () => {
  const r = buildReport({ pack, platform: linkedin, platformChoice: "linkedin", incidentId: "online-harassment", answers: { in_danger: true } });
  eq(ids(r)[0], "emergency", "first route");
  eq(r.emergency, true, "emergency flag");
});

test("no platform: platform routes are skipped", () => {
  const r = buildReport({ pack, platform: null, platformChoice: "none", incidentId: "cab-abuse", answers: {} });
  if (ids(r).some((id) => id.startsWith("platform"))) throw new Error("platform routes should be skipped");
});

test("stalking needs both woman and repeated contact", () => {
  const one = buildReport({ pack, platform: linkedin, platformChoice: "linkedin", incidentId: "online-harassment", answers: { repeated: true } });
  if (refs(one).includes("BNS 78")) throw new Error("BNS 78 shown without victim_woman");
  const both = buildReport({ pack, platform: linkedin, platformChoice: "linkedin", incidentId: "online-harassment", answers: { repeated: true, victim_woman: true } });
  if (!refs(both).includes("BNS 78")) throw new Error("BNS 78 missing");
});

test("drafts include the facts and the ticket number", () => {
  const r = buildReport({ pack, platform: uber, platformChoice: "uber", incidentId: "cab-abuse", answers: {} });
  const d = drafts(r, { date: "2026-12-01", time: "21:40", whatHappened: "The driver shouted abuse.", ticket: "UB-123", yourName: "A. Person" });
  if (!d.grievance.includes("UB-123") || !d.police.includes("The driver shouted abuse.")) throw new Error("draft content missing");
});

test("Uber rides: grievance route has the grievance email and safety line", () => {
  const r = buildReport({ pack, platform: uber, platformChoice: "uber", incidentId: "cab-abuse", answers: {}, service: "rides" });
  const g = r.routes.find((x) => x.id === "platform_grievance");
  eq(g.email, "grievanceredressaloffice@uber.com", "email");
  eq(r.routes.find((x) => x.id === "platform_report").phone, "+918800688666", "safety line");
});

test("Uber Eats in India: no Uber routes or rules, a notice, consumer route stays", () => {
  const r = buildReport({ pack, platform: uber, platformChoice: "uber", incidentId: "cab-abuse", answers: {}, service: "eats" });
  if (ids(r).includes("platform_report") || ids(r).includes("platform_grievance")) throw new Error("Uber routes should be dropped");
  eq(r.platformRules.length, 0, "rules");
  eq(r.service.available, false, "available");
  if (!ids(r).includes("consumer")) throw new Error("consumer route missing");
});

console.log(failed ? `\n${failed} test(s) failed` : "\nAll report tests passed");
process.exit(failed ? 1 : 0);
