// Harder real-life cases (reverse-engineered 13 Dec). Over 300 seeds each.
// These run the hard-impact engine alone (classify.js); softer events are in combine.test.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { gapScenarios } from "../../app/sos/sim/sim.js";
import { classify } from "../../app/sos/lib/classify.js";

const N = 300, rate = (sc, label) => { let k = 0; for (let s = 1; s <= N; s++) if ((classify(sc.make(s)).label || "none") === label) k++; return k / N; };

test("slow (20 km/h) crash and a crash with the phone in a backpack are still found", () => {
  assert.ok(rate(gapScenarios.slowTwoWheelerCrash, "ACCIDENT") >= 0.98);
  assert.ok(rate(gapScenarios.crashPhoneInBackpack, "ACCIDENT") >= 0.98);
});
test("a phone tossed onto a bed gives no guess (no false positive)", () => assert.ok(rate(gapScenarios.tossedOnBed, "none") >= 0.99));
// The hard-impact engine leaves these to combine.js, which reads every motion sensor together (combine.test.mjs).
test("a soft collapse and a run are not a crash or a hard fall", () => { for (const k of ["faintCollapse", "panicRun"]) assert.equal(rate(gapScenarios[k], "none"), 1); });
