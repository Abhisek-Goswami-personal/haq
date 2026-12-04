// Tests for the browser engine (app/engine.js), using the same cases as Python.
// Run: node tests/test_engine.mjs
import { readFileSync } from "node:fs";
import { checkText } from "../app/engine.js";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const cases = JSON.parse(read("tests/cases.json"));
let failed = 0;

for (const c of cases) {
  const text = c.file ? read(c.file) : c.text;
  const rep = checkText(text, JSON.parse(read(c.pack)));
  const byId = Object.fromEntries(rep.rules.map((r) => [r.id, r]));
  const errors = [];
  for (const [id, status] of Object.entries(c.expect)) {
    if (byId[id].status !== status) errors.push(`${id}: expected ${status}, got ${byId[id].status}`);
  }
  if (c.summary && JSON.stringify(rep.summary) !== JSON.stringify(c.summary)) {
    errors.push(`summary: expected ${JSON.stringify(c.summary)}, got ${JSON.stringify(rep.summary)}`);
  }
  for (const [id, ev] of Object.entries(c.evidence || {})) {
    if (byId[id].checks[0].evidence !== ev) errors.push(`${id} evidence: got "${byId[id].checks[0].evidence}"`);
  }
  console.log(`${errors.length ? "FAIL" : "ok  "} ${c.name}`);
  errors.forEach((e) => console.log("     " + e));
  failed += errors.length ? 1 : 0;
}
console.log(failed ? `\n${failed} case(s) failed` : `\nAll ${cases.length} cases passed`);
process.exit(failed ? 1 : 0);
