// Combinations, 300 random runs each. The traces are our own model of the physics: a pass here proves the rules, not the real world.
import { test } from "node:test";
import assert from "node:assert/strict";
import { build, halfSine, lerp, walk, HAND, FLAT, MOUNT } from "../../app/sos/sim/sim.js";
import { running, collapsed, slidDown, turning, runLine, C } from "../../app/sos/lib/combine.js";
import { buildMessage } from "../../app/sos/lib/message.js";

const D = 80, N = 300, step = (t, f, a) => [0.2 * a * Math.sin(2 * Math.PI * f * t), 0.45 * a * Math.sin(2 * Math.PI * f * t), a * Math.sin(2 * Math.PI * f * t)];
const run = (s, t) => ({ g: HAND, extra: step(t, 2.6 + (s % 5) * 0.12, 0.7 + (s % 6) * 0.12), kmh: 10 + (s % 7), vib: 0.08 });
const down = (t, t0, bump) => (t < t0 + 0.7 ? { g: [0, 0.7 - 0.7 * lerp(0, 1, (t - t0) / 0.7), 0.71 + 0.29 * lerp(0, 1, (t - t0) / 0.7)], kmh: 0, vib: 0.05 } : { g: FLAT, extra: [0, 0, halfSine(t, t0 + 0.7, 0.12, bump)], kmh: 0 });
const inHand = (t) => ({ g: HAND, extra: [0, 0.03 * Math.sin(1.7 * t), 0.02 * Math.sin(2.3 * t)], kmh: 0, vib: 0.03 });
const walkF = (t, k = 5) => ({ g: HAND, extra: walk(t), kmh: k });

// Plays a trace the way SOS sees it: once a second, the last 40 s only.
function play(tr) {
  const { hz } = tr; let ranAt = null, asked = null, slid = null;
  for (let now = 12; now <= tr.acc.length / hz; now++) {
    const a = Math.max(0, now - 40), w = { hz, acc: tr.acc.slice(a * hz, now * hz), rot: tr.rot?.slice(a * hz, now * hz), gps: tr.gps.filter((g) => g.t >= a && g.t <= now).map((g) => ({ t: g.t - a, kmh: g.kmh })), touches: tr.touches.filter((x) => x >= a && x <= now).map((x) => x - a) };
    if (running(w)) ranAt = now;
    if (slid == null && slidDown(w)) slid = now;
    if (asked == null && collapsed(w, ranAt, now)) asked = now;
  }
  return { ran: ranAt != null, asked: asked != null, slid: slid != null };
}
const count = (frame, touches = () => []) => { const r = { ran: 0, asked: 0, slid: 0 }; for (let s = 1; s <= N; s++) { const p = play(build(s, D, (t) => frame(s, t), touches(s))); r.ran += p.ran; r.asked += p.asked; r.slid += p.slid; } return r; };
const show = (name, r) => { console.log(`${name}: running seen ${r.ran}/${N}, "Are you OK?" ${r.asked}/${N}, slide ${r.slid}/${N}`); return r; };

test("REAL: runs, then collapses and lies still", () => { const r = show("run + collapse", count((s, t) => (t < 6 ? walkF(t) : t < 24 ? run(s, t) : down(t, 24, 1.2 + (s % 4) * 0.4)))); assert.ok(r.asked >= N * 0.99); });
test("REAL: runs, stops for 20 s, then faints", () => { const r = show("run + rest + faint", count((s, t) => (t < 6 ? walkF(t) : t < 22 ? run(s, t) : t < 42 ? inHand(t) : down(t, 42, 1.5)))); assert.ok(r.asked >= N * 0.99); });
test("REAL: followed or hurt was tapped and the person runs", () => {
  const r = show("tapped Followed + run", count((s, t) => (t < 20 ? walkF(t) : run(s, t)))); assert.ok(r.ran >= N * 0.99); assert.equal(r.asked, 0);
  assert.ok(runLine("followed", 5) && runLine("hurt", 5)); for (const u of ["accident", "fire", "other", "self", null]) assert.ok(!runLine(u, 5)); assert.ok(!runLine("followed", null));
});
const daily = {
  "runs for a bus, stands holding the phone": [(s, t) => (t < 6 ? walkF(t) : t < 22 ? run(s, t) : inHand(t))],
  "runs for a bus, rides sitting": [(s, t) => (t < 6 ? walkF(t) : t < 22 ? run(s, t) : { g: MOUNT, kmh: 25, vib: 0.06 })],
  "jogs, then walks home": [(s, t) => (t < 30 ? run(s, t) : walkF(t))],
  "jogs, lays the phone down, uses it": [(s, t) => (t < 24 ? run(s, t) : down(t, 24, 0.8)), (s) => [30 + (s % 10), 44, 58, 70]],
  "never ran, lays the phone on a bed": [(s, t) => (t < 24 ? walkF(t) : down(t, 24, 0.9 + (s % 4) * 0.4))],
  "auto rickshaw in slow traffic, phone laid on the seat": [(s, t) => (t < 30 ? { g: HAND, kmh: 12 + (s % 8), vib: 0.08 } : down(t, 30, 0.6))],
  "bicycle on a rough road, phone laid on a table": [(s, t) => (t < 30 ? { g: MOUNT, extra: [0, 0, 0.12 * Math.sin(9 * t)], kmh: 14 + (s % 6), vib: 0.12 } : down(t, 30, 0.8))],
  "climbs stairs fast": [(s, t) => ({ g: HAND, extra: step(t, 2.2, 0.6), kmh: 2 + (s % 3) })],
  "dances with the phone": [(s, t) => ({ g: HAND, extra: step(t, 2, 1.1), kmh: s % 2 })],
};
for (const [name, a] of Object.entries(daily)) test(`DAILY: ${name}: no prompt`, () => { const r = show(name, count(...a)); assert.ok(r.asked + r.slid <= N * 0.01, `${r.asked} and ${r.slid} of ${N}`); });

// With the rotation sensor. ease: a smooth turn from one way up to another, the way bodies and hands move.
const SIDE = [1, 0, 0.05], ease = (g0, g1, t, t0, len) => { const x = Math.max(0, Math.min(1, (t - t0) / len)), k = (1 - Math.cos(Math.PI * x)) / 2; return g0.map((v, i) => v + (g1[i] - v) * k); };
const turnTo = (t, t0, len, to, bump, wide = 0.12) => ({ g: ease(HAND, to, t, t0, len), extra: [0, 0, halfSine(t, t0 + len, wide, bump)], kmh: 0, vib: t < t0 + len ? 0.04 : 0 });
const near = (s, a, b, k) => a + ((s * k) % 11) / 10 * (b - a);
test("REAL: faints while walking, phone in the hand or a pocket", () => { const r = show("walk + faint", count((s, t) => (t < 24 ? walkF(t) : turnTo(t, 24, near(s, 0.5, 0.9, 3), SIDE, near(s, 0.9, 2.2, 7))))); assert.ok(r.asked >= N * 0.99); });
test("REAL: runs, then faints, softly", () => { const r = show("run + soft faint", count((s, t) => (t < 24 ? run(s, t) : turnTo(t, 24, near(s, 0.5, 1.1, 3), SIDE, near(s, 0.3, 1.5, 7))))); assert.ok(r.asked >= N * 0.99); });
test("REAL: a scooter slides away on a wet road", () => {
  const r = show("ride + slide", count((s, t) => (t < 24 ? { g: MOUNT, kmh: 22 + (s % 12), vib: 0.06 } : { ...turnTo(t, 24, near(s, 0.5, 0.9, 3), SIDE, near(s, 1.8, 3, 7)), g: ease(MOUNT, SIDE, t, 24, near(s, 0.5, 0.9, 3)), kmh: Math.max(0, 22 + (s % 12) - (t - 24) * 16) }))); assert.ok(r.slid >= N * 0.98);
});
const calm = {
  "walks, lays the phone on a table": (s, t) => (t < 24 ? walkF(t) : turnTo(t, 24, near(s, 0.8, 1.6, 3), FLAT, near(s, 0.1, 0.5, 7))),
  "walks, puts the phone in a pocket and sits": (s, t) => (t < 24 ? walkF(t) : turnTo(t, 24, near(s, 1.1, 2, 3), SIDE, near(s, 0.2, 0.5, 7))),
  "jogs, tosses the phone on the sofa": (s, t) => { const f = near(s, 0.22, 0.4, 3); return t < 24 ? run(s, t) : t < 24 + f ? { freeFall: true, kmh: 0, spin: [300 + s, 200, 60] } : { g: SIDE, extra: [0, 0, halfSine(t, 24 + f, 0.15, 2)], kmh: 0, vib: 0 }; },
  "jogs, lays the phone down slowly": (s, t) => (t < 24 ? run(s, t) : turnTo(t, 24, near(s, 1.9, 2.6, 3), FLAT, 0.2)),
  "rides, stops, lays the phone on the seat": (s, t) => (t < 24 ? { g: MOUNT, kmh: 30, vib: 0.06 } : t < 30 ? { g: MOUNT, kmh: 0, vib: 0.03 } : turnTo(t, 30, near(s, 0.8, 1.4, 3), FLAT, 0.4)),
  "hard braking, then waits at the light": (s, t) => (t < 24 ? { g: MOUNT, kmh: 40, vib: 0.05 } : { g: ease(MOUNT, [0, 0.3, 0.95], t, 24, 1), extra: [0, t < 26 ? -0.6 : 0, 0], kmh: Math.max(0, 40 - (t - 24) * 20), vib: 0.02 }),
  "drops the phone and leaves it": (s, t) => (t < 24 ? walkF(t) : t < 24.3 ? { freeFall: true, kmh: 0 } : { g: FLAT, extra: [0, 0, halfSine(t, 24.3, 0.03, 5)], kmh: 0, vib: 0 }),
};
for (const [name, f] of Object.entries(calm)) test(`DAILY: ${name}: no prompt`, () => { const r = show(name, count(f)); assert.ok(r.asked + r.slid <= N * 0.01, `${r.asked} and ${r.slid} of ${N}`); });
test("a phone without a rotation sensor: running and collapsing still works, the rest stays silent", () => {
  const strip = (tr) => ({ ...tr, rot: tr.rot.map(() => null) }), faint = build(3, D, (t) => (t < 24 ? walkF(t) : turnTo(t, 24, 0.7, SIDE, 1.5))), ranF = build(3, D, (t) => (t < 24 ? run(3, t) : turnTo(t, 24, 0.7, SIDE, 1.5)));
  assert.equal(turning(strip(faint)), null); assert.equal(turning({ hz: 60, acc: faint.acc }), null);
  assert.ok(play(faint).asked && !play(strip(faint)).asked && play(strip(ranF)).asked);
});
test("a touch means the person is there", () => { const f = (t) => (t < 24 ? walkF(t) : turnTo(t, 24, 0.7, SIDE, 1.5)); assert.ok(!play(build(3, D, f, [30, 42, 55, 70])).asked); });
test("KNOWN: a phone pushed fast into a bag that then stays still looks like a faint: it asks, and one tap closes it", () => { const r = show("phone into a bag, fast", count((s, t) => (t < 24 ? walkF(t) : turnTo(t, 24, 0.6, SIDE, 0.9)))); assert.ok(r.asked > 0); });
test("the message: one line, only when given, and the first 160 characters stay the same", () => {
  const f = { lat: 23.8, lon: 91.2, acc: 9, time: "21:04", use: "followed", tod: "night", state: "moving" }, a = buildMessage(f), b = buildMessage({ ...f, ran: "21:04" });
  assert.ok(!/running/.test(a)); assert.match(b, /Movement: started running 21:04 \(phone guess, not confirmed\)/); assert.equal(a.split("\n")[0], b.split("\n")[0]);
});
