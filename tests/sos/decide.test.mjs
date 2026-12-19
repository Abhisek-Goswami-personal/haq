import { test } from "node:test";
import assert from "node:assert/strict";
import { decide, sent, stateOf, metres, RULES } from "../../app/sos/lib/decide.js";

// Points north of a base by d metres (1 degree of latitude ≈ 111,195 m).
const base = { lat: 28.6139, lon: 77.209 };
const north = (d) => ({ lat: base.lat + d / 111195, lon: base.lon });
const last = { t: 0, ...base, state: "still", lowBattery: false };
const now = (o) => ({ t: 120, ...base, acc: 5, speed: 0, state: "still", motion: false, battery: null, ...o });

test("first message is always offered", () => assert.deepEqual(decide(null, now({})), { send: true, reason: "first" }));

test("at most 1 send per 60 s, whatever happens", () => {
  assert.equal(decide(last, now({ t: 59, ...north(500), state: "vehicle", speed: 15, battery: 0.05 })).send, false);
  assert.equal(decide(last, now({ t: 60, ...north(500), state: "vehicle", speed: 15 })).send, true);
});

test("moved more than max(10 m, 2× accuracy), confirmed by motion", () => {
  assert.equal(decide(last, now({ ...north(12), acc: 5, motion: true })).reason, "moved");
  assert.equal(decide(last, now({ ...north(9), acc: 3, motion: true })).send, false, "under 10 m");
  assert.equal(decide(last, now({ ...north(25), acc: 15, motion: true })).send, false, "under 2× accuracy (30 m)");
  assert.equal(decide(last, now({ ...north(35), acc: 15, motion: true })).reason, "moved");
  assert.equal(decide(last, now({ ...north(50), acc: 5, motion: false })).send, false, "GPS jump without motion");
});

test("300 m steps above 6 m/s", () => {
  const l = { ...last, state: "vehicle" };
  assert.equal(decide(l, now({ ...north(250), speed: 12, state: "vehicle", motion: true })).send, false);
  assert.equal(decide(l, now({ ...north(310), speed: 12, state: "vehicle", motion: true })).reason, "vehicle-300m");
});

test("state change still / vehicle / stopped", () => {
  assert.equal(decide(last, now({ state: "vehicle", speed: 10 })).reason, "state");
  assert.equal(decide({ ...last, state: "vehicle" }, now({ state: "stopped" })).reason, "state");
  assert.equal(decide(last, now({ state: "still" })).send, false);
});

test("heartbeat every 5 minutes", () => {
  assert.equal(decide(last, now({ t: 299 })).send, false);
  assert.equal(decide(last, now({ t: 300 })).reason, "heartbeat");
});

test("battery under 15% once (Android); iPhone gives null and never triggers", () => {
  assert.equal(decide(last, now({ battery: 0.14 })).reason, "low-battery");
  assert.equal(decide(last, now({ battery: 0.15 })).send, false);
  const after = sent(last, now({ battery: 0.14 }), "low-battery");
  assert.equal(after.lowBattery, true);
  assert.equal(decide(after, now({ t: 300, battery: 0.1 })).send, false);
  assert.equal(decide(last, now({ battery: null })).send, false);
});

test("sent() keeps what the next decide() needs", () => {
  const s = sent(null, now({ ...north(5), state: "moving" }), "first");
  assert.deepEqual(Object.keys(s).sort(), ["lat", "lon", "lowBattery", "state", "t"]);
  assert.equal(s.lowBattery, false);
});

test("stateOf", () => {
  assert.equal(stateOf(10, true, "still"), "vehicle");
  assert.equal(stateOf(3, true, "vehicle"), "vehicle", "slow traffic");
  assert.equal(stateOf(0.2, false, "vehicle"), "stopped");
  assert.equal(stateOf(0.2, false, "stopped"), "stopped");
  assert.equal(stateOf(1.4, true, "stopped"), "moving");
  assert.equal(stateOf(0, false, "moving"), "still");
});

test("metres is right to within 1%", () => {
  const d = metres(base, north(1000));
  assert.ok(Math.abs(d - 1000) < 10, String(d));
  assert.equal(RULES.minGapS, 60);
});

test("decide stays small (~30 lines)", async () => {
  const src = (await import("node:fs")).readFileSync(new URL("../../app/sos/lib/decide.js", import.meta.url), "utf8");
  const body = src.slice(src.indexOf("export function decide"), src.indexOf("// What to remember"));
  assert.ok(body.trim().split("\n").length <= 30);
});
