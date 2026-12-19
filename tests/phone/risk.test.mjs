import { test } from "node:test";
import assert from "node:assert/strict";
import { CHECKS, checksFor, score, GROUPS, rangeText } from "../../app/phone/lib/risk.js";
import { parseText } from "../../app/phone/lib/report.js";
import { sampleReport } from "./fixtures.mjs";

const allAnswers = (os, mode, v) => Object.fromEntries(checksFor(os, mode).map((c) => [c.id, c.kind === "count" ? v : v === "none" ? "no" : "yes"]));

test("no answers: nothing checked, no score claimed", () => { const s = score({ os: "android" }); assert.equal(s.done, 0); assert.equal(s.coverage, 0); });
test("everything answered 'none' scores 100 with full coverage and one number", () => {
  const s = score({ os: "android", mode: "deep", answers: allAnswers("android", "deep", "none") }); assert.equal(s.mid, 100); assert.equal(s.full, true); assert.equal(rangeText(s), "100");
});
test("partial coverage gives a range that only widens downwards", () => {
  const s = score({ os: "android", mode: "deep", answers: { loc_always: "none", sms: "none" } });
  assert.ok(s.low < s.high); assert.equal(s.high, s.mid); assert.ok(s.coverage < 0.5); assert.match(rangeText(s), /–/);
});
test("'not sure' does not count as answered", () => {
  const s = score({ os: "android", answers: { loc_always: "unsure" } }); assert.equal(s.done, 0);
});
test("weights: one app with all-the-time location costs 6; two or more cost 18", () => {
  assert.equal(score({ os: "ios", answers: { loc_always: "one" } }).parts[0].points, 6);
  assert.equal(score({ os: "ios", answers: { loc_always: "many" } }).parts[0].points, 18);
});
test("every group is capped", () => {
  const worst = allAnswers("android", "deep", "many"); const s = score({ os: "android", mode: "deep", answers: worst });
  for (const p of s.parts) assert.ok(p.points <= GROUPS[p.group].cap, p.group);
  assert.ok(s.mid >= 0);
});
test("risky combinations are found only when both parts are present", () => {
  assert.equal(score({ os: "android", answers: { sms: "one", accessibility: "none" } }).combos.length, 0);
  const s = score({ os: "android", answers: { sms: "one", accessibility: "one" } }); assert.equal(s.combos[0].id, "sms_access");
  assert.ok(s.parts.some((p) => p.group === "combos"));
});
test("worse answers never raise the score", () => {
  const order = ["none", "one", "many"]; let prev = 101;
  for (const v of order) { const s = score({ os: "android", mode: "deep", answers: allAnswers("android", "deep", v) }); assert.ok(s.mid <= prev); prev = s.mid; }
});
test("good habits add points, capped", () => {
  const s = score({ os: "android", mode: "deep", answers: { ad_id: "yes", photos_limited: "yes" } }); assert.equal(s.bonus, 4);
});
test("quick mode only asks the biggest risks", () => {
  const q = checksFor("android", "quick"), d = checksFor("android", "deep"); assert.ok(q.length < d.length && q.every((c) => c.quick));
});
test("every check has a question and fix steps for each OS it applies to", () => {
  for (const c of CHECKS) for (const os of c.os) { assert.ok(c.q[os] || c.q.android, `${c.id} q ${os}`); assert.ok((c.fix[os] || []).length, `${c.id} fix ${os}`); }
});
test("iPhone report adds tracker penalty and counts as one answered check", () => {
  const r = parseText(sampleReport(Date.parse("2026-12-12T12:00:00Z")), { tzOffsetMin: 0 });
  const s = score({ os: "ios", answers: {}, report: r }); assert.ok(s.done >= 1); assert.ok(s.parts.some((p) => p.group === "trackers")); assert.ok(s.bonus >= 2);
});
test("fixes are ordered by points back per step", () => {
  const s = score({ os: "android", answers: { loc_always: "many", sms: "one", accessibility: "one" } });
  for (let i = 1; i < s.fixes.length; i++) assert.ok(s.fixes[i - 1].ratio >= s.fixes[i].ratio);
  assert.ok(s.fixes.length >= 3);
});
