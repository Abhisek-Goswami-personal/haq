// One test per scenario in portfolio #133, including the false positives.
// Each scenario runs with 25 seeds (different noise, speeds, drop heights).
import { test } from "node:test";
import assert from "node:assert/strict";
import { classify, T } from "../../app/sos/lib/classify.js";
import { scenarios, impactPeakG } from "../../app/sos/sim/sim.js";

const SEEDS = Array.from({ length: 25 }, (_, i) => i + 1);

for (const [name, s] of Object.entries(scenarios)) {
  test(`${name} → ${s.expect ?? "nothing"}`, () => {
    for (const seed of SEEDS) {
      const r = classify(s.make(seed));
      assert.equal(r.label, s.expect, `${name} seed ${seed}: ${r.why.join("; ")}`);
    }
  });
}

test("physics: free-fall heights match h = 1/2 g t^2", () => {
  const h = (t) => 0.5 * 9.81 * t * t;
  assert.ok(Math.abs(h(0.3) - 0.45) < 0.01);  // phone out of a hand
  assert.ok(Math.abs(h(0.6) - 1.77) < 0.01);  // person falling
  assert.ok(h(T.fallFreeS) > 0.9 && h(T.dropFreeS) < 0.25);
});

test("physics: braking stays under the impact threshold, a crash pulse does not", () => {
  assert.ok(impactPeakG(40 / 3.6, 2) < 1, "40 km/h to 0 in 2 s is under 1 g");
  assert.ok(impactPeakG(40 / 3.6, 0.1) > T.spikeG, "40 km/h to 0 in 0.1 s is over 4 g");
});

test("no guess until 10 s of stillness have passed", () => {
  const tr = scenarios.carCrash.make(1);
  const cut = { ...tr, acc: tr.acc.slice(0, Math.round(16 * tr.hz)) }; // 6 s after the crash
  assert.equal(classify(cut).label, null);
});

test("gravity direction change is reported", () => {
  assert.equal(classify(scenarios.carCrash.make(1)).flipped, true);  // odd seed: car on its side
  assert.equal(classify(scenarios.carCrash.make(2)).flipped, false);
});

test("the drop rule is what keeps a dropped-and-left phone from reading as an accident", () => {
  const old = T.dropFreeS;
  T.dropFreeS = 99;
  try { assert.equal(classify(scenarios.phoneDroppedLeft.make(3)).label, "ACCIDENT"); }
  finally { T.dropFreeS = old; }
});
