import { test } from "node:test";
import assert from "node:assert/strict";
import { startTrip, stepTrip, imSafe, minutesLeft, TRIP } from "../../app/sos/lib/trip.js";

const t0 = { t: 0, lat: 28.6, lon: 77.2, minutes: 30 };
const at = (t, state, m) => ({ t, lat: 0, lon: 0, state, metresFromStart: m });

test("a trip starts with a deadline and minutes are clamped", () => {
  assert.equal(startTrip(t0).deadline, 1800); assert.equal(startTrip({ ...t0, minutes: 0 }).minutes, 30, "0 is not a trip: default"); assert.equal(startTrip({ ...t0, minutes: -5 }).minutes, 1); assert.equal(startTrip({ ...t0, minutes: 99999 }).minutes, 1440); assert.equal(startTrip({ ...t0, minutes: "x" }).minutes, 30);
});
test("no check-in by deadline plus grace makes the message ready", () => {
  let trip = startTrip(t0);
  assert.equal(stepTrip(trip, at(1800, "still", 0)).trigger, null, "on time, grace still running");
  assert.equal(stepTrip(trip, at(1800 + TRIP.graceS - 1, "still", 0)).trigger, null);
  assert.equal(stepTrip(trip, at(1800 + TRIP.graceS, "still", 0)).trigger.reason, "checkin");
});
test("tapping I'm safe ends the watch, no trigger ever", () => {
  const trip = imSafe(startTrip(t0)); assert.equal(stepTrip(trip, at(99999, "stopped", 900)).trigger, null); assert.equal(minutesLeft(trip, 0), null);
});
test("moving, then stopped away from the start for 5 minutes, triggers", () => {
  let trip = startTrip(t0);
  trip = stepTrip(trip, at(60, "vehicle", 400)).trip;
  let r = stepTrip(trip, at(120, "stopped", 600)); trip = r.trip; assert.equal(r.trigger, null, "just stopped");
  r = stepTrip(trip, at(120 + TRIP.stopS - 1, "stopped", 600)); assert.equal(r.trigger, null);
  r = stepTrip(r.trip, at(120 + TRIP.stopS, "stopped", 600)); assert.equal(r.trigger.reason, "stopped");
});
test("stopping near the start, or never having moved, does not trigger", () => {
  let trip = startTrip(t0); trip = stepTrip(trip, at(60, "moving", 80)).trip; // moved 80 m: a trip, but not away (200 m)
  assert.equal(stepTrip(stepTrip(trip, at(100, "still", 80)).trip, at(1000, "still", 80)).trigger, null);
  const idle = startTrip(t0); assert.equal(stepTrip(idle, at(1000, "still", 0)).trigger, null, "never moved: a person at a desk is fine");
});
test("starting to move again resets the stop timer", () => {
  let trip = startTrip(t0); trip = stepTrip(trip, at(60, "vehicle", 500)).trip; trip = stepTrip(trip, at(100, "stopped", 500)).trip;
  trip = stepTrip(trip, at(300, "vehicle", 700)).trip; assert.equal(trip.stoppedSince, null);
  assert.equal(stepTrip(trip, at(500, "vehicle", 900)).trigger, null);
});
test("stepTrip does not change what it was given", () => {
  const trip = startTrip(t0), copy = JSON.stringify(trip); stepTrip(trip, at(60, "vehicle", 400)); assert.equal(JSON.stringify(trip), copy);
});
test("minutes left counts down and never goes below 0", () => {
  const trip = startTrip(t0); assert.equal(minutesLeft(trip, 0), 30); assert.equal(minutesLeft(trip, 1790), 1); assert.equal(minutesLeft(trip, 5000), 0);
});
