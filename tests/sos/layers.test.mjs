import { test } from "node:test";
import assert from "node:assert/strict";
import * as sci from "../../app/sos/lib/science.js";
import { agree, decideLabel, NEED } from "../../app/sos/lib/logic.js";
import { decay, fresh, evidenceScore, FRESH } from "../../app/sos/lib/maths.js";

const near = (a, b, e = 0.01) => assert.ok(Math.abs(a - b) <= e, `${a} vs ${b}`);

test("science: the figures R&D re-computed", () => {
  near(sci.dropHeight(0.3), 0.44); near(sci.dropHeight(0.45), 0.99); near(sci.dropHeight(0.6), 1.77);
  near(sci.stopG(40, 1), 1.13);                 // stopping from 40 km/h in 1 s is only about hard braking
  near(sci.spikeSeconds(40, 4), 0.283, 0.002);  // a 4 g spike from 40 km/h lasts about 0.28 s
  near(sci.maxMicDelayS(0.15) * 1e6, 437, 1);
  assert.ok(sci.stopG(40, 1) > sci.HARD_BRAKE_G * 1.0, "1 s stop is not separable from braking by speed alone");
});

test("science: distance and bearing", () => {
  const a = { lat: 28.6139, lon: 77.209 }, b = { lat: 28.6139, lon: 77.309 };
  near(sci.distanceM(a, b) / 1000, 9.78, 0.1);
  near(sci.bearingDeg(a, b), 90, 0.2);
  near(sci.bearingDeg(a, { lat: 29.6139, lon: 77.209 }), 0, 0.01);
});

test("logic: several signals must agree; one or two never give a label", () => {
  assert.equal(NEED, 3);
  assert.equal(decideLabel({ spike: true }), null);
  assert.equal(decideLabel({ spike: true, speedDrop: true }), null);
  assert.equal(decideLabel({ spike: true, speedDrop: true, still: true, untouched: true }), "ACCIDENT");
  assert.equal(decideLabel({ spike: true, freeFall: true, still: true, untouched: true }), "FALL");
  assert.equal(decideLabel({ spike: true, speedDrop: true, still: false, untouched: true }), null, "moved after: not an accident");
  assert.equal(agree({ a: true, b: false, c: true }, 2).count, 2);
});

test("maths: evidence fades, and the score is not a percent", () => {
  near(decay(1, 0), 1); assert.ok(decay(1, 180) < decay(1, 60));
  assert.equal(fresh(1, 10), true); assert.equal(fresh(1, 400), false);
  assert.ok(evidenceScore(["spike", "speedDrop", "still", "untouched"]) > 0.5);
  assert.ok(evidenceScore(["spike"]) < 0.5, "one signal is never enough");
  assert.ok(evidenceScore(["spike", "speedDrop"]) < 0.5);
  assert.ok(FRESH > 0 && FRESH < 1);
});

test("science: walking is found by its rhythm, rest and one-off shakes are not", () => {
  const hz = 50, mk = (f, amp, sec, noise = 0.004) => Array.from({ length: hz * sec }, (_, i) => [0, 0, 1 + amp * Math.sin(2 * Math.PI * f * i / hz) + noise * Math.sin(i * 7.3)]);
  assert.equal(sci.walking(mk(1.8, 0.08, 6), hz), true);   // phone in a bag, gentle steps
  assert.equal(sci.walking(mk(2, 0.3, 6), hz), true);      // phone in a hand
  assert.equal(sci.walking(mk(0, 0, 6), hz), false);       // lying on a bed
  assert.equal(sci.walking(mk(1.8, 0.01, 6), hz), false);  // tremor only
  assert.equal(sci.walking(mk(6, 0.3, 6), hz), false);     // buzzing, faster than any gait
  assert.equal(sci.walking(mk(1.8, 0.08, 1), hz), false);  // too short to say
});

test("every file the SOS service worker precaches is in the built site (one missing file stops the whole install)", async () => {
  const { readFileSync, existsSync } = await import("node:fs");
  const sw = readFileSync(new URL("../../app/sos/sw.js", import.meta.url), "utf8");
  const files = [...sw.match(/const FILES = \[([^\]]+)\]/)[1].matchAll(/"\.\/([^"]+)"/g)].map((m) => m[1]);
  assert.ok(files.length > 10);
  for (const f of files) assert.ok(existsSync(new URL(`../../dist/sos/${f}`, import.meta.url)), `missing in dist: ${f}`);
});
