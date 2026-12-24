import { test } from "node:test";
import assert from "node:assert/strict";
import { SIT, currentGuess, openAlert, stepAlert, secondsLeft, answerOk, floorChange, stillAsks } from "../../app/sos/lib/situation.js";
import { headline, GSM_SAFE } from "../../app/sos/lib/message.js";
import { scenarios } from "../../app/sos/sim/sim.js";
import { classify } from "../../app/sos/lib/classify.js";

test("a guess is returned with its age and dropped when the evidence has faded", () => {
  assert.deepEqual(currentGuess("FALL", 100, 104), { label: "FALL", ageS: 4 });
  assert.equal(currentGuess("FALL", 100, 100 + 400), null);
  assert.equal(currentGuess(null, null, 5), null);
});

test("a detected event asks first, never sends: 20 s, then the message is made ready", () => {
  const a = openAlert(null, "ACCIDENT", 0);
  assert.equal(a.state, "asking");
  assert.equal(stepAlert(a, 19).due, false);
  assert.equal(secondsLeft(a, 15), 5);
  const r = stepAlert(a, SIT.alertS);
  assert.equal(r.due, true); assert.equal(r.alert.state, "ready");
  assert.equal(stepAlert(r.alert, 40).due, false, "ready only once");
});

test("I'm OK closes the prompt; the same label does not ask again for 5 minutes", () => {
  let a = answerOk(openAlert(null, "FALL", 0));
  assert.equal(stepAlert(a, 30).due, false);
  assert.equal(openAlert(a, "FALL", 60), a);
  assert.equal(openAlert(a, "FALL", 400).state, "asking");
  assert.equal(openAlert(a, "ACCIDENT", 60).state, "asking");
});

test("no label, no alert", () => { assert.equal(openAlert(null, null, 0), null); assert.equal(stepAlert(null, 5).due, false); });

test("floor guess: only the change in height since start, only when accurate", () => {
  const base = { alt: -23 };                       // raw ellipsoid reading on the ground in Agartala
  assert.equal(floorChange(base, -23.4, 5), null);  // same floor: nothing to say
  assert.equal(floorChange(base, -16.8, 6), 6);     // about 6 m up, in metres
  assert.equal(floorChange(base, -29.6, 4), -7);
  assert.equal(floorChange(base, -10, 25), null);   // height too rough
  assert.equal(floorChange(base, -18, 14), 5);      // indoors: within 14 m, a 5 m climb still shows
  assert.equal(floorChange(base, -20, 14), null);   // 3 m at that accuracy could be noise
  assert.equal(floorChange(base, -10, null), null); // accuracy unknown
  assert.equal(floorChange(null, -10, 5), null);    // no good ground reading yet
});

test("message: floor guess is its own line, worded as not confirmed, typed floor wins, never a raw altitude", async () => {
  const { buildMessage } = await import("../../app/sos/lib/message.js");
  const m = buildMessage({ lat: 23.83579, lon: 91.2712, acc: 5, time: "12:48", floors: 5, state: "still" }, "en", "b");
  assert.match(m, /\nHeight: about 5 m up since start \(guess: climbed 1 floor\), not confirmed/); assert.match(m, /91\.27120/); assert.doesNotMatch(m, /Alt/);
  assert.match(buildMessage({ lat: 1, lon: 2, floors: -3 }), /Height: about 3 m down since start \(guess: went down 1 floor\)/);
  assert.doesNotMatch(buildMessage({ lat: 1, lon: 2, floors: 2, floor: "5" }), /since start/);
  assert.match(buildMessage({ lat: 1, lon: 2, floors: 9 }), /about 9 m up since start \(guess: climbed 2 floors\)/);
});

test("message: no altitude (it read -23 m on a real phone), the floor the person typed, the age of the guess; GSM safe and at most 160", () => {
  const h = headline({ lat: 28.6139, lon: 77.209, acc: 15, time: "21:42", alt: 212.6, altAcc: 9, floor: "3", state: "still", guess: "FALL", guessAge: 25 });
  assert.doesNotMatch(h, /Alt /); assert.match(h, /Floor typed: 3\./); assert.match(h, /FALL 25s ago/);
  assert.ok(h.length <= 160 && GSM_SAFE.test(h), h);
  assert.doesNotMatch(headline({ lat: 1, lon: 2, state: "still" }), /Alt|Floor/);
});

test("simulated scenarios: only the real ones open a prompt (no false positives), 20 seeds each", () => {
  for (const [name, sc] of Object.entries(scenarios)) for (let seed = 1; seed <= 20; seed++) {
    const r = classify(sc.make(seed)), asks = openAlert(null, r.label, 0)?.state === "asking";
    assert.equal(asks, sc.expect != null, `${name} seed ${seed}: label ${r.label}`);
  }
});

test("people: counts only confident people, keeps the most at once, says it in the text as not confirmed", async () => {
  const { countPeople, stepPeople, DETECTOR } = await import("../../app/sos/lib/people.js");
  assert.equal(countPeople([{ label: "person", score: 0.9 }, { label: "person", score: 0.2 }, { label: "car", score: 0.9 }]), 1);
  assert.equal(countPeople(null), 0);
  const me = { label: "person", score: 0.7, boxRaw: [0, 0, 0.9, 0.9] }, far = { label: "person", score: 0.6, boxRaw: [0.1, 0.2, 0.15, 0.4] }, arm = { label: "person", score: 0.6, boxRaw: [0.5, 0.6, 0.5, 0.4] };
  assert.equal(countPeople([me], true), 0, "front camera: the person holding the phone is not counted");
  assert.equal(countPeople([me, far], true), 1); assert.equal(countPeople([far, far], true), 2, "nobody close: nobody removed");
  assert.equal(countPeople([me, far], false), 2, "back camera counts everyone");
  assert.equal(countPeople([arm], true), 0, "held at arm's length, partly in the picture: still you");
  let s = stepPeople(null, 2, "22:10"); s = stepPeople(s, 1, "22:11");
  assert.equal(s.now, 2, "one missed look does not drop a person"); assert.equal(s.most, 2); assert.equal(s.at, "22:10");
  s = stepPeople(s, 1, "22:12"); s = stepPeople(s, 1, "22:13");
  assert.equal(s.now, 1, "after 3 looks without them, the count goes down"); assert.equal(s.most, 2);
  assert.equal(DETECTOR.face.enabled, false); assert.equal(DETECTOR.cacheModels, false); assert.equal(DETECTOR.modelBasePath, "./vision/models/");
  const { buildMessage } = await import("../../app/sos/lib/message.js");
  const m = buildMessage({ lat: 23.83579, lon: 91.2712, acc: 5, time: "22:41", people: 2, state: "still", guess: "FALL", floors: 4 }, "en", "b");
  assert.match(m, /\nPeople nearby: 2 \(camera, not confirmed\)/); assert.match(m, /\nHeight: about 4 m up since start \(guess: climbed 1 floor\), not confirmed/); assert.match(m.split("\n")[0], /FALL/);
  assert.match(buildMessage({ lat: 1, lon: 2, people: 0 }), /People nearby: 0/);
  assert.doesNotMatch(buildMessage({ lat: 1, lon: 2, people: null }), /People nearby/);
  assert.match(buildMessage({ lat: 1, lon: 2, people: "dark" }), /People nearby: too dark for the camera to count/);
});

test("help numbers: follow the country of the phone's time zone, by what was tapped, 112 when unknown", async () => {
  const { countryOf, helpFor, callFor, COUNTRIES } = await import("../../app/sos/lib/help.js");
  assert.equal(countryOf("Asia/Kolkata"), "IN"); assert.equal(countryOf("Asia/Calcutta"), "IN"); assert.equal(countryOf("Asia/Dubai"), "AE"); assert.equal(countryOf("America/New_York"), "US"); assert.equal(countryOf("Nowhere/None"), null);
  assert.deepEqual([callFor("AE"), callFor("AE", "accident"), callFor("AE", "fire"), callFor("AE", "followed")], ["999", "998", "997", "999"]);
  assert.deepEqual([callFor("IN", "fire"), callFor("IN", "self"), callFor("US", "self"), callFor("GB"), callFor("AU", "hurt")], ["112", "14416", "911", "999", "000"]);
  assert.equal(callFor(null, "fire"), "112"); assert.equal(helpFor("ZZ").known, false);
  for (const c of COUNTRIES) for (const n of Object.values(helpFor(c)).slice(0, 4)) assert.match(n, /^\d{2,5}$/, c);
});

test("languages: every SOS language keeps the same placeholders as English, and adds no unknown keys", async () => {
  const { LANGS, pickLang, t } = await import("../../app/sos/lib/i18n.js");
  const holes = (s) => (String(s).match(/\{\w+\}/g) || []).sort().join(",");
  assert.deepEqual(Object.keys(LANGS).sort(), ["bn", "de", "en", "es", "fr", "hi", "kn", "ml", "mr", "ta", "te", "ur"]);
  for (const [code, words] of Object.entries(LANGS)) {
    for (const [k, v] of Object.entries(words)) {
      assert.ok(k in LANGS.en, `${code}: unknown key ${k}`);
      assert.equal(holes(v), holes(LANGS.en[k]), `${code}: ${k}`);
      assert.ok(String(v).trim().length > 0, `${code}: ${k} is empty`);
    }
    if (code !== "en") assert.ok(Object.keys(words).length >= 136, `${code} has ${Object.keys(words).length} texts`);
  }
  for (const code of ["bn", "de", "es", "fr", "kn", "ml", "mr", "ta", "te", "ur"]) {
    const live = (await import(`../../app/sos/livelang/${code}.js`)).default;
    assert.equal(live.dirs.length, 8, code);
    for (const k of ["far", "call", "ago", "old", "their", "nomap", "people", "bat", "tapped", "guess"]) assert.ok(live[k], `${code}: live.${k}`);
    assert.equal(holes(live.far), holes("{d}{dir}{drive}{walk}"), code);
  }
  assert.equal(pickLang("ta", "de", "fr-FR"), "ta"); assert.equal(pickLang(null, "de", "fr-FR"), "de"); assert.equal(pickLang(null, null, "fr-FR"), "fr"); assert.equal(pickLang(null, "xx", "zz"), "en");
  assert.equal(t("de", "call", { n: "112" }), "112 anrufen");
});

test("contact number: follows the country, keeps a number typed in international form", async () => {
  const { fixNumber, showNumber, dialOf, COUNTRIES } = await import("../../app/sos/lib/help.js");
  for (const c of COUNTRIES) assert.match(dialOf(c), /^\d{1,3}$/, c);
  assert.equal(dialOf("IN"), "91"); assert.equal(dialOf("AE"), "971"); assert.equal(dialOf("GB"), "44"); assert.equal(dialOf("US"), "1");
  assert.equal(fixNumber("98765 43210", "IN"), "+919876543210"); assert.equal(fixNumber("09876543210", "IN"), "+919876543210"); assert.equal(fixNumber("919876543210", "IN"), "+919876543210");
  assert.equal(fixNumber("050 123 4567", "AE"), "+971501234567"); assert.equal(fixNumber("501234567", "AE"), "+971501234567");
  assert.equal(fixNumber("07700 900123", "GB"), "+447700900123");
  assert.equal(fixNumber("(202) 555-0143", "US"), "+12025550143"); assert.equal(fixNumber("1 202 555 0143", "US"), "+12025550143");
  assert.equal(fixNumber("+44 7700 900123", "IN"), "+447700900123"); assert.equal(fixNumber("0044 7700 900123", "AE"), "+447700900123"); assert.equal(fixNumber("+971501234567", "US"), "+971501234567");
  assert.equal(fixNumber("347 1234567", "IT"), "+393471234567"); assert.equal(fixNumber("06 1234567", "IT"), "+39061234567");
  assert.equal(fixNumber("9876543210", null), "9876543210"); assert.equal(fixNumber("112", "AE"), "112");
  assert.equal(showNumber("+919876543210"), "+91 98765 43210"); assert.equal(showNumber("+971501234567"), "+971 501234567"); assert.equal(showNumber("+12025550143"), "+1 2025550143"); assert.equal(showNumber("12345"), "12345");
});

test("still and silent: asks after 60 s, 3 minutes on a trip or without a motion sensor or after I'm OK, once per rest", () => {
  assert.equal(stillAsks({ now: 59, life: 0 }), false); assert.equal(stillAsks({ now: 60, life: 0 }), true);
  assert.equal(stillAsks({ now: 100, life: 0, slow: true }), false); assert.equal(stillAsks({ now: 180, life: 0, slow: true }), true);
  assert.equal(stillAsks({ now: 200, life: 100, okAt: 100 }), false); assert.equal(stillAsks({ now: 280, life: 100, okAt: 100 }), true);
  assert.equal(stillAsks({ now: 200, life: 140, movedAt: 140, okAt: 100 }), true, "moved again since I'm OK");
  assert.equal(stillAsks({ now: 500, life: 0, askedAt: 60 }), false, "asked once, nothing happened since"); assert.equal(stillAsks({ now: 500, life: null }), false);
});
