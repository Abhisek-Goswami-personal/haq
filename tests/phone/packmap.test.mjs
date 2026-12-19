import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { build } from "../../scripts/packmap.mjs";
import { packFor, PACKS } from "../../app/phone/lib/packmap.js";
test("the lab's pack data matches the platform packs", () => { assert.equal(readFileSync(new URL("../../app/phone/lib/packmap.js", import.meta.url), "utf8"), build()); });
test("a pack is found by app name, with its grievance contact and a source on every rule", () => {
  const z = packFor("Zomato"); assert.equal(z.id, "zomato"); assert.match(z.grievance.email, /@/); assert.ok(z.rules.length >= 2); for (const r of z.rules) assert.match(r.source, /^https:\/\//);
  assert.equal(packFor("Not an app"), null); assert.ok(Object.keys(PACKS).length >= 10);
});
