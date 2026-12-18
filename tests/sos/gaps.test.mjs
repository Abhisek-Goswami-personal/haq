// Harder real-life cases (reverse-engineered 13 Dec). Over 300 seeds each.
// Cases marked gap are MISSED today and the test says so: when a fix lands, this test fails on purpose, and the
// fixer moves the case to `want` (see the gap issues in the private tracker). Nothing here is hidden.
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
test("KNOWN GAP: a soft collapse (faint, slump) is not recognised as a fall", () => assert.equal(rate(gapScenarios.faintCollapse, "none"), 1));
test("KNOWN GAP: a panic run has no label", () => assert.equal(rate(gapScenarios.panicRun, "none"), 1));
