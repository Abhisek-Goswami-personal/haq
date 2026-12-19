import { test } from "node:test";
import assert from "node:assert/strict";
import { sunElevation, dayPhase, timeOfDay } from "../../app/sos/lib/sun.js";
import { brightness, lightLevel, lightClue, shadowStep } from "../../app/sos/lib/light.js";
import { levelDb, toneShare, frameOn, alarmHeard } from "../../app/sos/lib/sound.js";
import { USES, USE_KEYS, isQuiet, suggestRecord, useTag } from "../../app/sos/lib/usecase.js";
import { headline, GSM_SAFE } from "../../app/sos/lib/message.js";

const AGT = [23.8357, 91.2712]; // Agartala
test("sun: day, twilight and night from place and time", () => {
  const noon = sunElevation(...AGT, new Date("2026-12-13T05:50:00Z")); // about 11:20 IST, sun at its highest
  assert.ok(noon > 38 && noon < 48, `noon ${noon}`);                    // 90 - 23.8 - 23.2 = 43
  assert.equal(dayPhase(noon), "day");
  const midnight = sunElevation(...AGT, new Date("2026-12-12T18:30:00Z")); // 00:00 IST
  assert.ok(midnight < -60); assert.equal(dayPhase(midnight), "night");
  assert.equal(dayPhase(-3), "twilight"); assert.equal(dayPhase(0), "day"); assert.equal(dayPhase(-6.5), "night");
  assert.equal(dayPhase(NaN), null);
  const june = sunElevation(19.07, 72.87, new Date("2026-06-21T07:15:00Z")); // Mumbai at midday near the solstice: sun almost overhead
  assert.ok(june > 80, `june ${june}`);
});
test("light: a level is a hint, and only clashes with the sky are worth saying", () => {
  assert.equal(lightLevel(brightness({ r: 5, g: 5, b: 5 })), "dark");
  assert.equal(lightLevel(brightness({ r: 50, g: 50, b: 50 })), "dim");
  assert.equal(lightLevel(brightness({ r: 200, g: 200, b: 200 })), "bright");
  assert.equal(lightLevel(NaN), null);
  assert.equal(lightClue("night", "bright"), "lit"); assert.equal(lightClue("day", "dark"), "covered");
  assert.equal(lightClue("night", "dark"), null); assert.equal(lightClue("day", "bright"), null); assert.equal(lightClue(null, "dark"), null);
});
test("sound: level is relative, a 3 kHz beep pattern is found, speech and noise are not", () => {
  const R = 48000, N = 2048, tone = (hz, a) => Array.from({ length: N }, (_, i) => a * Math.sin((2 * Math.PI * hz * i) / R));
  assert.ok(Math.abs(levelDb(tone(1000, 1)) - -3.01) < 0.05);           // full-scale sine is -3 dBFS
  assert.equal(levelDb([]), -Infinity);
  assert.ok(toneShare(tone(3000, 0.5), R) > 0.95);
  assert.ok(toneShare(tone(300, 0.5), R) < 0.05);
  assert.equal(frameOn(tone(3000, 0.5), R), true); assert.equal(frameOn(tone(3000, 0.0001), R), false); // too quiet
  assert.equal(frameOn(tone(300, 0.5), R), false);
  const beeps = (n) => { const f = []; for (let i = 0; i < n * 2; i++) f.push({ t: i * 0.25, on: i % 2 === 0 }); return f; };
  assert.equal(alarmHeard(beeps(3), 3), true);
  assert.equal(alarmHeard(beeps(2), 2), false);                           // two beeps are not enough
  assert.equal(alarmHeard(beeps(3), 30), false);                          // too old
});
test("use cases: abuse and stalking are quiet and suggest recording, the SMS tag is short and GSM safe", () => {
  assert.deepEqual(USE_KEYS.sort(), ["accident", "fire", "followed", "hurt", "other", "self"]);
  assert.equal(isQuiet("followed"), true); assert.equal(isQuiet("hurt"), true); assert.equal(isQuiet("fire"), false); assert.equal(isQuiet(null), false);
  assert.equal(suggestRecord("followed"), true); assert.equal(suggestRecord("accident"), false);
  assert.equal(useTag("other"), null); assert.equal(useTag(null), null);
  for (const k of USE_KEYS) { const g = useTag(k); if (g) assert.match(g, GSM_SAFE); }
});
test("message: typed use and sky come early, whole parts drop from the end, 160 characters, GSM safe", () => {
  const f = { lat: 23.83576, lon: 91.27125, acc: 4, time: "21:37", floor: "1st", use: "followed", phase: "night", guess: "FALL", guessAge: 25, state: "moving", battery: 0.87 };
  for (const st of ["a", "b", "c"]) { const h = headline(f, st); assert.ok(h.length <= 160); assert.match(h, GSM_SAFE); assert.match(h, /Typed: followed\. Night\./); assert.doesNotMatch(h, /\bNot$/); }
  assert.match(headline({ ...f, use: undefined, phase: "day" }, "a"), /Day\./);
  assert.doesNotMatch(headline({ ...f, use: "other", phase: null }, "a"), /Typed|Night|Day/);
});

test("shadow: a short dip that comes back counts; covered for long does not; dark rooms are ignored", () => {
  const run = (ys, dt = 0.3) => { let s = {}, n = 0; ys.forEach((y, i) => { const r = shadowStep(s, y, i * dt); s = r.s; n += r.passed; }); return n; };
  assert.equal(run([120, 120, 120, 40, 45, 118, 120]), 1);          // someone walks past
  assert.equal(run([120, 120, ...Array(20).fill(20), 120]), 0);      // pocket for 6 s: covered, not a shadow
  assert.equal(run([6, 6, 2, 2, 6]), 0);                             // too dark to tell
  assert.equal(run([120, 110, 100, 95, 100, 110]), 0);               // slow cloud, not a dip
});

test("low light: the picture is lifted before counting people, bright pictures are left alone", async () => {
  const { gainFor, lift } = await import("../../app/sos/lib/light.js");
  assert.equal(gainFor(133), 1); assert.equal(gainFor(70), 1); assert.equal(gainFor(22), 5); assert.equal(gainFor(2), 8); assert.equal(gainFor(NaN), 1);
  assert.deepEqual([...lift(new Uint8ClampedArray([10, 20, 60, 255]), 5)], [50, 100, 255, 255], "colours lifted and capped, alpha untouched");
});

test("time of day: the phone clock, dawn or dusk only from the sun; the message keeps people and the time without a location", async () => {
  const { buildMessage } = await import("../../app/sos/lib/message.js");
  const at = (h, m = 0) => new Date(2026, 11, 19, h, m);
  assert.equal(timeOfDay(at(9)), "morning"); assert.equal(timeOfDay(at(14)), "afternoon"); assert.equal(timeOfDay(at(19)), "evening"); assert.equal(timeOfDay(at(23)), "night"); assert.equal(timeOfDay(at(4, 59)), "night");
  assert.equal(timeOfDay(at(6, 10), -3, true), "dawn", "sun just below and rising"); assert.equal(timeOfDay(at(17, 40), -3, false), "dusk");
  assert.equal(timeOfDay(at(19), -20, false), "evening", "a dark evening is still evening; the sun line says it is down");
  const m = buildMessage({ lat: undefined, lon: undefined, tod: "evening", clock: "19:05", people: 2, state: "still" }, "en", "b");
  assert.match(m, /Location not found yet\. Evening 19:05\./); assert.match(m, /People nearby: 2/); assert.doesNotMatch(m, /Map:/);
  const g = buildMessage({ lat: 23.8, lon: 91.2, time: "19:05", tod: "evening", clock: "19:05" }, "en", "b");
  assert.match(g, /19:05\. Evening\./, "with a location the time is already in the place line");
});
