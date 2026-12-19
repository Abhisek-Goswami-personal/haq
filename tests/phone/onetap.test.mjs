import test from "node:test";
import assert from "node:assert/strict";
import { runSensors, matchRules, summary, reportText } from "../../app/phone/lib/onetap.js";

const env = () => {
  const l = {};
  return { navigator: { mediaDevices: { getUserMedia() {} }, geolocation: {}, getBattery: async () => ({ level: 0.86, charging: false }), connection: { effectiveType: "4g", downlink: 10 } },
    DeviceMotionEvent: function () {}, DeviceOrientationEvent: function () {},
    addEventListener(ev, f) { (l[ev] ||= []).push(f); if (ev === "devicemotion") setTimeout(() => f({ accelerationIncludingGravity: { x: 1, y: 2, z: 9 } }), 5); if (ev === "deviceorientation") setTimeout(() => f({ alpha: 90 }), 5); },
    removeEventListener() {},
    Accelerometer: class { constructor() { this.l = {}; } addEventListener(e, f) { this.l[e] = f; } start() { setTimeout(() => { this.x = 1; this.y = 2; this.z = 3; this.l.reading(); }, 5); } stop() {} },
    Gyroscope: class { addEventListener() {} start() { throw Object.assign(new Error("x"), { name: "SecurityError" }); } stop() {} } };
};

test("sensors: read without asking, blocked, missing, asks first", async () => {
  const s = await runSensors(env());
  const by = Object.fromEntries(s.map((x) => [x.id, x]));
  assert.equal(by.motion.state, "read"); assert.equal(by.orient.state, "read"); assert.equal(by.accel.state, "read");
  assert.equal(by.gyro.state, "blocked"); assert.equal(by.mag.state, "missing"); assert.equal(by.cam.state, "asks");
  assert.equal(by.battery.state, "read"); assert.match(by.battery.plain, /86%/);
  assert.equal(by.nfc.state, "missing");
});

test("sensors: iPhone-style browsers ask before motion", async () => {
  const e = env(); e.DeviceMotionEvent.requestPermission = () => {}; e.navigator.userAgent = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) Safari/605";
  const m = (await runSensors(e)).find((x) => x.id === "motion");
  assert.equal(m.state, "asks"); assert.equal(m.level, 0);
});

test("sensors: Chrome has requestPermission but never asks, so it is read", async () => {
  const e = env(); e.DeviceMotionEvent.requestPermission = () => {}; e.navigator.userAgent = "Mozilla/5.0 (Linux; Android 16; SM-S948B) Chrome/140";
  const m = (await runSensors(e)).find((x) => x.id === "motion");
  assert.equal(m.state, "read");
});

test("rules matched from findings", async () => {
  const sensors = await runSensors(env());
  const items = [{ id: "gpu", label: "Graphics chip name", value: "Adreno", level: 2 }, { id: "gpc", label: "gpc", value: "Off", level: 1 }, { id: "perm-geolocation", label: "Location for this site", value: "Allowed", level: 2 }, { id: "tz", label: "Time zone", value: "Asia/Calcutta", level: 1 }];
  const rows = matchRules(items, sensors);
  const ids = rows.map((r) => r.id);
  for (const k of ["fp", "gpc", "perm-geolocation", "sensors"]) assert.ok(ids.includes(k), k);
  assert.equal(rows.find((r) => r.id === "perm-geolocation").kind, "access");
  const sm = summary(items, sensors);
  assert.ok(sm.silent.includes("Graphics chip name")); assert.ok(sm.asks.includes("Camera")); assert.ok(sm.strong >= 3);
});

test("report text has every section and a safe closing line", () => {
  const t = reportText({ items: [], sensors: [{ label: "Camera", state: "asks", plain: "x" }], rules: [{ title: "T", found: "F", kind: "access", what: "w" }], log: [{ t: "10:00", what: "did a thing" }], lawName: "India: DPDP Act 2023", questionFor: () => "Why?" });
  for (const w of ["WHAT A SITE CAN READ", "SENSORS", "RULES MATCHED (India: DPDP Act 2023)", "Ask: Why?", "WHAT THIS PAGE DID", "not proof of wrongdoing"]) assert.ok(t.includes(w), w);
});

test("summary: no fact in both lists, no repeated battery", async () => {
  const sensors = await runSensors(env());
  const items = [{ id: "bat", label: "Battery level", value: "86%", level: 1 }, { id: "perm-geolocation", label: "Location for this site", value: "Allowed", level: 2 }];
  const s = summary(items, sensors);
  assert.ok(!s.asks.includes("Location")); assert.equal(s.silent.filter((x) => /Battery/i.test(x)).length, 1);
  assert.ok(s.silent.some((x) => /Location \(already allowed/.test(x)));
});
