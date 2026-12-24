import { test } from "node:test";
import assert from "node:assert/strict";
import { headline, buildMessage, compass, GSM_SAFE } from "../../app/sos/lib/message.js";

const fix = { lat: 28.6139, lon: 77.209, acc: 15.4, time: "21:42", kmh: 40.2, heading: 44, state: "vehicle", guess: null, battery: 0.23 };

test("matches the #133 example", () => {
  assert.equal(headline(fix), "SOS. Need help. 28.61390,77.20900 acc 15m 21:42. Phone guesses: in vehicle 40km/h NE. Battery 23%.");
});

test("phone guess word comes first, at most 2 guesses", () => {
  const h = headline({ ...fix, guess: "ACCIDENT" });
  assert.match(h, /Phone guesses: ACCIDENT, in vehicle 40km\/h NE\./);
  assert.equal(headline({ ...fix, guess: "FALL", state: "still" }).match(/Phone guesses: (.*?)\./)[1], "FALL, still");
});

test("first part: plain GSM letters and digits, at most 160 characters, never ± or ~", () => {
  for (const f of [fix, { ...fix, guess: "ACCIDENT", lat: -33.86882, lon: -151.20929, acc: 1234 }, { lat: 1, lon: 2 }, null]) {
    const h = headline(f);
    assert.ok(h.length <= 160, h);
    assert.match(h, GSM_SAFE);
    assert.ok(!/[±~]/.test(h));
  }
});

test("leaves out what the phone can't give (no battery on iPhone, no fix yet)", () => {
  assert.ok(!/Battery/.test(headline({ ...fix, battery: null })));
  assert.equal(headline(null), "SOS. Need help. Location not found yet.");
});

test("Latin digits for coordinates, then the person's language", () => {
  const m = buildMessage(fix, "hi");
  const [head, tail] = m.split("\n");
  assert.match(head, /28\.61390,77\.20900/);
  assert.match(tail, /[ऀ-ॿ]/, "Hindi line");
  assert.equal(buildMessage(fix, "xx").split("\n")[1], "More updates only when the sender taps Send again.", "an unknown language falls back to English");
  assert.match(buildMessage(fix, "fr").split("\n")[1], /mises à jour/, "French line");
});

test("compass", () => {
  assert.deepEqual([0, 44, 90, 180, 270, 337, 359].map(compass), ["N", "NE", "E", "S", "W", "NW", "N"]);
});

test("a trip note is a plain fact in the first 160 characters, GSM safe", async () => {
  const { headline, GSM_SAFE } = await import("../../app/sos/lib/message.js");
  const h = headline({ lat: 28.6139, lon: 77.209, acc: 12, time: "21:42", state: "still", note: "Did not check in on time" });
  assert.match(h, /Did not check in on time\./); assert.ok(h.length <= 160); assert.ok(GSM_SAFE.test(h));
  assert.doesNotMatch(headline({ lat: 1, lon: 2, note: "Bad ± ~ note!" }), /[±~!]/);
});

test("styles: same facts, different words; every style is GSM safe and at most 160", () => {
  const f = { ...fix, guess: "FALL", guessAge: 25, alt: 212, altAcc: 9, floor: "3" }; // altitude is not sent: GPS altitude is height above an ellipsoid, not the ground, and read -23 m in a real test
  assert.match(headline(f, "b"), /^Haq alert from this phone\. Please call now\. /); // the ask comes early so it is never cut
  assert.match(headline(f, "b"), /Phone guesses: .*Not confirmed\./);
  assert.match(headline(f, "c"), /^Please check on me\. SOS pressed\./);
  for (const st of ["a", "b", "c"]) for (const x of [f, fix, { lat: 1, lon: 2 }, null]) { const h = headline(x, st); assert.ok(h.length <= 160 && GSM_SAFE.test(h), `${st}: ${h}`); }
  assert.equal(headline(fix, "a"), headline(fix), "A is the old default");
});

test("vehicle kind: only what the person tapped, only in a vehicle, still GSM safe", () => {
  assert.match(headline({ ...fix, kind: "bike" }), /in vehicle bike 40km\/h NE/);
  assert.doesNotMatch(headline({ ...fix, kind: "spaceship" }), /spaceship/);
  assert.doesNotMatch(headline({ ...fix, state: "still", kind: "bike" }), /bike/);
  for (const k of ["car", "bike", "auto", "bus", "train", "truck"]) { const h = headline({ ...fix, kind: k }); assert.ok(h.length <= 160 && GSM_SAFE.test(h)); }
});

test("the message has a map link after the first 160 characters, and no altitude", () => {
  const m = buildMessage({ ...fix, alt: -23, floor: "2nd" });
  assert.doesNotMatch(m, /Alt /);
  assert.match(m, /Floor typed: 2nd\./);
  assert.match(m.split("\n")[2], /^Map: https:\/\/maps\.google\.com\/\?q=28\.61390,77\.20900$/);
  assert.doesNotMatch(buildMessage(null), /Map:/);
});
