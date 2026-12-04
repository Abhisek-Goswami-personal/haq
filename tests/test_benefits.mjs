// Tests for the Benefits engine. Run: node tests/test_benefits.mjs
import { readFileSync } from "node:fs";
import { matchSchemes, evaluateRule } from "../app/benefits-engine.js";

const pack = JSON.parse(readFileSync(new URL("../packs/benefits/india.json", import.meta.url), "utf8"));
let failed = 0;
function test(name, fn) {
  try { fn(); console.log(`ok   ${name}`); }
  catch (e) { failed++; console.log(`FAIL ${name}\n     ${e.message}`); }
}
const ids = (list) => list.map((x) => x.scheme.id).sort();
const has = (list, id, msg) => { if (!ids(list).includes(id)) throw new Error(`${msg}: ${id} missing from ${ids(list)}`); };
const hasNot = (list, id, msg) => { if (ids(list).includes(id)) throw new Error(`${msg}: ${id} should not be there`); };

test("unknown answers are 'unknown', not a failure", () => {
  if (evaluateRule({ field: "age", op: "gte", value: 18 }, {}) !== "unknown") throw new Error("expected unknown");
});

test("young informal worker: e-Shram, PM-SYM, APY, PMJJBY, PMSBY likely", () => {
  const r = matchSchemes(pack, { age: 25, sex: "man", work: "unorganised", income: 12000, taxpayer: "never", formal_cover: false, bank: true, mother: false });
  for (const id of ["eshram", "pm-sym", "apy", "pmjjby", "pmsby"]) has(r.likely, id, "likely");
  hasNot(r.likely, "pmmvy", "likely");
});

test("APY excludes anyone who has ever paid income tax", () => {
  const r = matchSchemes(pack, { age: 30, taxpayer: "past", bank: true });
  const apy = r.no.find((x) => x.scheme.id === "apy");
  if (!apy || !/income tax/.test(apy.why)) throw new Error("APY should be ruled out with the tax reason");
});

test("PM-SYM: income over ₹15,000 rules it out", () => {
  const r = matchSchemes(pack, { age: 30, work: "unorganised", income: 20000, taxpayer: "never", formal_cover: false });
  hasNot(r.likely, "pm-sym", "likely"); hasNot(r.check, "pm-sym", "check");
});

test("75-year-old: Vay Vandana likely, PM-JAY family card not shown", () => {
  const r = matchSchemes(pack, { age: 75 });
  has(r.likely, "vay-vandana", "likely");
  hasNot(r.check, "pm-jay", "check");
});

test("pregnant woman: PMMVY is 'worth checking' with its note", () => {
  const r = matchSchemes(pack, { age: 27, sex: "woman", mother: true });
  const m = r.check.find((x) => x.scheme.id === "pmmvy");
  if (!m || !m.note) throw new Error("PMMVY should be in check with a note");
});

test("farmer who paid tax last year: PM-KISAN ruled out", () => {
  const r = matchSchemes(pack, { work: "farmer", taxpayer: "recent" });
  if (!r.no.find((x) => x.scheme.id === "pm-kisan")) throw new Error("PM-KISAN should be ruled out");
});

test("empty profile: nothing ruled out, everything to check", () => {
  const r = matchSchemes(pack, {});
  if (r.no.length) throw new Error(`nothing should fail, got ${ids(r.no)}`);
  if (r.check.length !== pack.schemes.length) throw new Error("all schemes should be in check");
});

test("transgender student: TG certificate, TG Plus, SMILE scholarship worth checking", () => {
  const r = matchSchemes(pack, { age: 19, sex: "transgender", work: "student", taxpayer: "never", formal_cover: false, bank: true, mother: false });
  for (const id of ["tg-certificate", "ab-tg-plus", "smile-scholarship", "garima-greh"]) has(r.check, id, "check");
});

test("transgender schemes are not shown to others", () => {
  const r = matchSchemes(pack, { sex: "woman" });
  for (const id of ["tg-certificate", "ab-tg-plus"]) if (!r.no.find((x) => x.scheme.id === id)) throw new Error(`${id} should be ruled out`);
});

test("every example profile matches at least one scheme", () => {
  for (const x of pack.examples) {
    const r = matchSchemes(pack, x.profile);
    if (!r.likely.length && !r.check.length) throw new Error(`${x.id} matched nothing`);
  }
});

console.log(failed ? `\n${failed} test(s) failed.` : "\nAll benefits tests passed.");
process.exit(failed ? 1 : 0);
