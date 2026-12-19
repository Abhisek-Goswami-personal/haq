import test from "node:test";
import assert from "node:assert/strict";
import { plan, guess, DEVICES, VERSIONS, FIND, percent } from "../../app/phone/lib/flow.js";

test("every device has a version question and a find-it tip", () => { for (const d of DEVICES) { assert.ok(VERSIONS[d.id].length); assert.ok(FIND[d.id].length > 20); } });
test("iPhone 15.2+ gets the App Privacy Report as a file", () => { const p = plan("ios", "new"); assert.equal(p.reports[0].name, "App Privacy Report"); assert.match(p.reports[0].window, /7 days/); });
test("older iPhone gets no report and an update note", () => { const p = plan("ios", "old"); assert.ok(!p.reports.some((r) => r.name === "App Privacy Report")); assert.match(p.notes[0], /15\.2/); });
test("Android windows: 12 is 24 hours, 13 and 15 are 7 days, 11 has none", () => {
  assert.match(plan("android", "12").reports[0].window, /24 hours/);
  assert.match(plan("android", "13").reports[0].window, /7 days/);
  assert.match(plan("android", "15").reports[0].where, /Show 7 days/);
  assert.equal(plan("android", "old").reports.length, 0);
});
test("Mac and Windows get the command step; phones do not", () => { assert.ok(plan("mac", "any").terminal); assert.ok(plan("win", "11").terminal); assert.ok(!plan("android", "15").terminal); assert.ok(!plan("ios", "new").terminal); });
test("Mac never claims an activity report", () => { const p = plan("mac", "any"); assert.equal(p.reports.length, 0); assert.match(p.notes[0], /found no activity report/); });
test("guess reads the device and the real Android version", async () => {
  const g = await guess({ navigator: { userAgent: "Mozilla/5.0 (Linux; Android 10; K) Chrome/140", platform: "Linux armv8l", userAgentData: { getHighEntropyValues: async () => ({ platformVersion: "16.0.0" }) } } });
  assert.deepEqual(g, { device: "android", ver: "15" });
  const i = await guess({ navigator: { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) Safari/605", platform: "iPhone" } });
  assert.deepEqual(i, { device: "ios", ver: "new" });
});
test("progress", () => { assert.equal(percent(1), 0); assert.equal(percent(4), 50); });
