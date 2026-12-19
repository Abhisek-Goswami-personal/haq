import { test } from "node:test";
import assert from "node:assert/strict";
import { snapshot, uniqueness, checklist, motionTracker, parseAgent } from "../../app/phone/lib/live.js";
const env = (o = {}) => ({ navigator: { userAgent: "Mozilla/5.0 (Linux; Android 15; Pixel 9) Chrome/130", languages: ["en-IN", "hi", "en"], hardwareConcurrency: 8, deviceMemory: 8, maxTouchPoints: 5, onLine: true, cookieEnabled: true, permissions: { query: async ({ name }) => ({ state: name === "geolocation" ? "granted" : "prompt" }) }, ...o }, screen: { width: 412, height: 915 }, devicePixelRatio: 2.6, Intl, matchMedia: () => ({ matches: false }), DeviceMotionEvent: function () {}, document: { createElement: () => ({ getContext: () => null }) } });
test("parseAgent", () => { assert.deepEqual(parseAgent("Mozilla/5.0 (iPhone) Safari/605"), { os: "iOS", browser: "Safari" }); });
test("snapshot reads facts and permission states", async () => {
  const it = await snapshot(env()); const by = (i) => it.find((x) => x.id === i);
  assert.equal(by("agent").value, "Chrome on Android"); assert.equal(by("perm-geolocation").value, "Allowed"); assert.equal(by("perm-geolocation").level, 2);
  assert.equal(by("motion").level, 2); assert.equal(by("gpu").value, "hidden");
});
test("iPhone motion asks first, so it is low", async () => { const e = env({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) Safari/605" }); e.DeviceMotionEvent.requestPermission = async () => "granted"; const m = (await snapshot(e)).find((x) => x.id === "motion"); assert.equal(m.level, 0); });
test("Chrome with requestPermission is still readable without asking", async () => { const e = env(); e.DeviceMotionEvent.requestPermission = async () => "granted"; assert.equal((await snapshot(e)).find((x) => x.id === "motion").level, 2); });
test("fixing a setting changes the result", async () => { const a = uniqueness(await snapshot(env())), b = uniqueness(await snapshot(env({ languages: ["en"], deviceMemory: undefined, hardwareConcurrency: undefined }))); assert.ok(b.bits < a.bits); });
test("missing APIs never throw", async () => { const it = await snapshot({ navigator: {}, screen: {}, document: { createElement() { throw new Error("x"); } } }); assert.ok(it.length > 10); });
test("checklist lists high first", async () => { const c = checklist(await snapshot(env())); assert.ok(c.high >= 1); assert.equal(c.fixes[0].level, "high"); });
test("motion tracker", () => { const t = motionTracker(); [0, 0, 9.8].forEach(() => {}); t.push(0, 0, 9.8); t.push(0, 0, 9.8); assert.equal(t.stats().still, true); t.push(8, 8, 20); assert.equal(t.stats().still, false); });
test("no network or storage code in live.js", async () => { const s = await (await import("node:fs/promises")).readFile(new URL("../../app/phone/lib/live.js", import.meta.url), "utf8"); assert.doesNotMatch(s, /fetch\(|XMLHttpRequest|sendBeacon|localStorage|WebSocket/); });
