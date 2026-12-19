import { test } from "node:test";
import assert from "node:assert/strict";
import { parseText, Aggregator, normalize } from "../../app/phone/lib/report.js";
import { sampleReport } from "./fixtures.mjs";

const J = (...o) => o.map((x) => JSON.stringify(x)).join("\n");
const acc = (app, category, kind, id, ts) => ({ type: "access", category, kind, identifier: id, accessor: { identifier: app, identifierType: "bundleID" }, timeStamp: ts });
const T = (h, m = 0, d = 10) => `2026-12-${String(d).padStart(2, "0")}T${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00Z`;

test("documented layout: counts uses, minutes and night", () => {
  const r = parseText(J(acc("com.a", "camera", "intervalBegin", "1", T(2)), acc("com.a", "camera", "intervalEnd", "1", T(2, 5)), acc("com.a", "camera", "intervalBegin", "2", T(12)), acc("com.a", "camera", "intervalEnd", "2", T(12, 2))), { tzOffsetMin: 0 });
  const c = r.apps[0].access.camera;
  assert.equal(r.schema, "documented"); assert.equal(c.count, 2); assert.equal(c.night, 1); assert.equal(Math.round(c.minutes), 7);
});
test("v4 layout (stream, tccService, timestamp) is read too", () => {
  const r = parseText(J({ accessor: { identifier: "com.b", identifierType: "bundleID" }, kind: "intervalBegin", stream: "x", tccService: "kTCCServiceMicrophone", timestamp: T(9), identifier: "z" }), { tzOffsetMin: 0 });
  assert.equal(r.schema, "v4"); assert.equal(r.apps[0].access.microphone.count, 1);
});
test("unknown services become 'other', never dropped silently", () => {
  assert.equal(normalize({ accessor: { identifier: "com.c" }, tccService: "kTCCServiceFuture", kind: "intervalBegin", timestamp: T(1) }).cat, "other");
});
test("bad and unknown lines are skipped and counted", () => {
  const r = parseText(J(acc("com.a", "photos", "intervalBegin", "1", T(9))) + "\nnot json\n" + J({ type: "mystery" }) + "\n\n");
  assert.equal(r.skipped, 2); assert.equal(r.lines, 3); assert.ok(r.warnings.some((w) => /skipped/.test(w)));
});
test("intervals that run for hours are left out of minutes and warned about", () => {
  const r = parseText(J(acc("com.a", "camera", "intervalBegin", "1", T(1)), acc("com.a", "camera", "intervalEnd", "1", T(1, 0, 11))), { tzOffsetMin: 0 });
  const c = r.apps[0].access.camera; assert.equal(c.long, 1); assert.equal(c.minutes, 0); assert.ok(r.warnings.some((w) => /never closed|hours/.test(w)));
});
test("an interval that never ends is flagged, not counted as minutes", () => {
  const r = parseText(J(acc("com.a", "microphone", "intervalBegin", "1", T(3))), { tzOffsetMin: 0 });
  assert.equal(r.apps[0].access.microphone.unclosed, true); assert.equal(r.apps[0].access.microphone.minutes, 0);
});
test("accessCount in the file is ignored", () => {
  const o = { ...acc("com.a", "contacts", "intervalBegin", "1", T(9)), accessCount: 999 };
  assert.equal(parseText(J(o)).apps[0].access.contacts.count, 1);
});
test("network: tracker flag, bare IPs, company names, hits add up", () => {
  const net = (domain, hits, dt) => ({ type: "networkActivity", bundleID: "com.a", domain, hits, domainType: dt, timeStamp: T(9), firstTimeStamp: T(8) });
  const r = parseText(J(net("graph.facebook.com", 5, 1), net("graph.facebook.com", 2, 1), net("203.0.113.9", 1, 2), net("cdn.unknown.example", 1, 2)));
  assert.equal(r.totals.trackerDomains, 1); assert.equal(r.totals.bareIps, 1);
  const fb = r.domains.find((d) => d.domain === "graph.facebook.com"); assert.equal(fb.hits, 7); assert.equal(fb.company.name, "Meta");
  assert.equal(r.domains.find((d) => d.domain === "cdn.unknown.example").company.name, "unknown");
  assert.equal(r.apps[0].trackers, 1);
});
test("hostile domain text is rejected, not displayed", () => {
  const r = parseText(J({ type: "networkActivity", bundleID: "a", domain: "<img src=x onerror=alert(1)>", hits: 1, timeStamp: T(1) }));
  assert.equal(r.totals.domains, 0); assert.equal(r.skipped, 1);
});
test("size caps drop extra apps and say so", () => {
  const g = new Aggregator({ maxApps: 2 }); for (let i = 0; i < 5; i++) g.addLine(JSON.stringify(acc(`com.app${i}`, "camera", "intervalBegin", String(i), T(9))));
  const r = g.result(); assert.equal(r.apps.length, 2); assert.ok(r.warnings.some((w) => /large/.test(w)));
});
test("empty or random text gives an empty result", () => {
  const r = parseText("hello\nworld"); assert.equal(r.totals.apps, 0); assert.equal(r.window, null);
});
test("the built-in sample parses with the expected shape", () => {
  const r = parseText(sampleReport(Date.parse("2026-12-12T12:00:00Z")), { tzOffsetMin: 0 });
  assert.equal(r.apps.length, 5); assert.ok(r.totals.trackerDomains >= 8); assert.equal(r.window.days, 7); assert.ok(r.warnings.length >= 1);
});
