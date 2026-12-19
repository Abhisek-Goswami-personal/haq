import { test } from "node:test"; import assert from "node:assert/strict";
import { parseText } from "../../app/phone/lib/report.js"; import { sampleReport } from "./fixtures.mjs";
import { rowsFromReport, rowText, ledgerText, goesFor, NO_GOES } from "../../app/phone/lib/ledger.js";
test("ledger: who, what, when, where it might go", () => {
  const r = parseText(sampleReport()), rows = rowsFromReport(r);
  assert.ok(rows.length >= 8);
  const f = rows.find((x) => x.who.includes("flashlight") && x.cat === "location");
  assert.ok(f.count >= 15 && f.night >= 1 && f.last); assert.match(f.when, /times in 7 days, last .*between midnight and 5am/);
  assert.ok(f.goes.length >= 3 && f.goes[0].tracker, "ad and tracking companies first");
  assert.ok(f.goes.some((g) => g.company === null), "IP addresses stay unnamed");
  assert.match(rowText(f), /might go/); assert.ok(!/sent your|stole|illegal/i.test(rowText(f)));
  assert.ok(rows.every((x) => ["night", "access"].includes(x.kind)));
  assert.equal(rows[0].night >= rows[rows.length - 1].night, true);
  assert.equal(goesFor(r, "nope").length, 0);
});
