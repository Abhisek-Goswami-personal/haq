import test from "node:test";
import assert from "node:assert/strict";
import { matchApp, exposureFor, explain, habitsReport, habitsText, levelOf, FREQS, EVENTS, HABITS_NOTE } from "../../app/phone/lib/habits.js";

test("fuzzy match finds known apps from small typos, and nothing for unknown names", () => {
  assert.equal(matchApp("whatsap").name, "WhatsApp");
  assert.equal(matchApp("ZOMATO").exact, true);
  assert.equal(matchApp("insta gram").name, "Instagram");
  assert.equal(matchApp("zzzqqq"), null);
  assert.equal(matchApp("x1"), null);
});

test("estimate rises with how often an app is used, stays within 0 to 100, and unknown apps get no number", () => {
  const rare = exposureFor("Instagram", "rare").score, often = exposureFor("Instagram", "often").score;
  assert.ok(rare < often && rare >= 0 && often <= 100);
  assert.equal(exposureFor("Totally Unknown App", "daily").score, null);
  assert.equal(exposureFor("Totally Unknown App", "daily").known, false);
  assert.ok(exposureFor("DigiLocker", "daily").score < exposureFor("Instagram", "daily").score);
});

test("a thought alone never points at an app; talking points only at apps that may use a microphone", () => {
  const apps = [{ name: "Instagram", freq: "daily" }, { name: "Google Maps", freq: "daily" }, { name: "DigiLocker", freq: "daily" }];
  assert.equal(explain({ kind: "thought" }, apps).candidates.length, 0);
  const t = explain({ kind: "talk", where: "Instagram" }, apps);
  assert.ok(t.candidates.every((c) => ["Instagram", "Google Maps"].includes(c.app)));
  assert.equal(t.candidates[0].app, "Instagram");
  assert.equal(t.confidence, "low");
  assert.ok(t.others.length >= 2, "always lists other explanations");
});

test("the report always carries the estimate note and never claims proof", () => {
  const r = habitsReport({ apps: [{ name: "Uber", freq: "weekly" }, { name: "Mystery", freq: "daily" }], events: [{ kind: "visit", where: "Uber" }] });
  const txt = habitsText(r);
  assert.ok(txt.includes(HABITS_NOTE));
  assert.ok(!/confidence: (high|medium)/i.test(txt));
  assert.deepEqual(r.unknown, ["Mystery"]);
  assert.match(habitsText(habitsReport({})), /Not done/);
});

test("every event kind and frequency has plain text", () => {
  for (const [k, e] of Object.entries(EVENTS)) { assert.ok(e.label && e.others.length, k); }
  assert.equal(FREQS.length, 4);
  assert.equal(levelOf(10), "low"); assert.equal(levelOf(90), "very high"); assert.equal(levelOf(null), "unknown");
});

test("set maths: union, intersection and what was switched off", async () => {
  const { appSets } = await import("../../app/phone/lib/habits.js");
  const apps = [{ name: "Instagram", freq: "often" }, { name: "Uber", freq: "weekly" }, { name: "Mystery", freq: "daily" }];
  const s = appSets(apps);
  assert.equal(s.sets.length, 2, "unknown apps are left out, not guessed");
  for (const x of s.intersection) assert.ok(s.sets.every((y) => y.set.has(x)));
  for (const y of s.sets) for (const x of y.set) assert.ok(s.union.includes(x));
  assert.ok(s.weight.location.w > 0 && s.weight.location.apps.length === 2);
  const off = appSets(apps, { Instagram: ["location"], Uber: ["location"] });
  assert.ok(!off.union.includes("location"), "a thing switched off everywhere leaves the union");
});

test("the trace runs from the ad (Z) back to the source (A) and breaks where a step cannot hold", async () => {
  const { trace, STAGES } = await import("../../app/phone/lib/habits.js");
  const apps = [{ name: "Instagram", freq: "often" }, { name: "Uber", freq: "weekly" }];
  const t = trace({ kind: "visit", where: "Instagram" }, apps, { adId: "on" });
  assert.deepEqual(t.steps.map((s) => s.id), [...STAGES].reverse().map((s) => s.id));
  assert.equal(t.steps[0].id, "Z"); assert.equal(t.brokenAt, null); assert.equal(t.apps[0].app, "Instagram");
  assert.match(t.verdict, /not proven/);
  assert.equal(trace({ kind: "thought" }, apps, { adId: "on" }).brokenAt, "A");
  assert.equal(trace({ kind: "talk" }, apps, { adId: "on", off: { Instagram: ["microphone"], Uber: ["microphone"] } }).brokenAt, "A");
  const noAds = trace({ kind: "visit" }, apps, { adId: "off" });
  assert.equal(noAds.brokenAt, "D"); assert.deepEqual(noAds.apps, []);
  for (const k of ["talk", "thought", "search", "visit"]) assert.ok(!/proof that|certain|definitely/i.test(JSON.stringify(trace({ kind: k }, apps, {}))));
});
