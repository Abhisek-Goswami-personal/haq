import test from "node:test";
import assert from "node:assert/strict";
import { analyse, finalScore, tips } from "../../app/phone/lib/textscan.js";
import { appsFor, typedApp } from "../../app/phone/lib/apps.js";

const TXT = `Blinkit  Location  accessed 34 times in the background
Blinkit contacted graph.facebook.com 120 times
Zomato Camera 2 times
Gooogle Maps Microphone 1 time
AppsFlyer SDK found in Blinkit`;
test("finds sensors, tracker companies and the app on the same line, with counts", () => {
  const r = analyse(TXT, { apps: ["Blinkit", "Zomato"] });
  const by = Object.fromEntries(r.rows.map((x) => [x.id, x]));
  assert.ok(by["s:location:Blinkit"]); assert.equal(by["s:location:Blinkit"].times, 34); assert.equal(by["s:location:Blinkit"].kind, "background");
  assert.ok(by["t:Meta:Blinkit"]); assert.ok(by["t:AppsFlyer:Blinkit"]); assert.ok(!by["s:camera:Zomato"], "a camera on a short count is ordinary, not a finding"); assert.ok(r.normal.some((x) => x.id === "s:camera:Zomato"));
  assert.ok(r.rows.every((x) => /Reported as per your device/.test(x.note)));
});
test("typed or screenshot text can be fuzzy; exact files stay strict", () => {
  assert.ok(!analyse("Blinkt location", { apps: ["Blinkit"] }).apps.length);
  assert.ok(analyse("Blinkt location", { apps: ["Blinkit"], fuzzy: true }).apps.includes("Blinkit"));
});
test("no false match inside other words", () => { assert.equal(analyse("mapping and dialog box").rows.length, 0); });
test("score falls as more is found and can reach 0", () => {
  const few = analyse("Zomato Camera", { apps: ["Zomato"] }).rows, many = analyse(Array.from({ length: 40 }, (_, i) => `App${i} Location background ${i * 30} times`).join("\n"), { apps: Array.from({ length: 40 }, (_, i) => `App${i}`) }).rows;
  assert.ok(finalScore(few).score > finalScore(many).score); assert.equal(finalScore(many).score, 0); assert.equal(finalScore([]).score, 100);
});
test("tips are one per kind and name the first apps", () => { const t = tips(analyse(TXT, { apps: ["Blinkit", "Zomato"] }).rows); assert.ok(t.length >= 2); assert.ok(t.find((x) => x.what === "location").first.includes("Blinkit")); });
test("country lists and typed websites", () => { assert.ok(appsFor("IN").includes("Blinkit")); assert.ok(!appsFor("DE").includes("Blinkit")); assert.equal(typedApp("https://www.example.com/path?x=1"), "example.com"); });

// Found in the second Mac test: lists grouped under a heading (Android's Privacy dashboard, Mac Settings screenshots) gave no app, a near match read "contacted" as Contacts, and a clock time was read as a count.
import { analyse as analyseNow } from "../../app/phone/lib/textscan.js";
test("an app listed under a sensor heading is matched to that sensor", () => {
  const r = analyseNow("Camera\nBlinkit  Used 9:41 pm\nMicrophone\nInstagram Used 8:15 pm\nLocation\nUber  Last used 11 minutes ago", { apps: ["Blinkit", "Instagram", "Uber"], fuzzy: true });
  const t = r.rows.map((x) => x.title); assert.ok(t.includes("Uber and location")); assert.ok(!t.includes("Blinkit and camera")); assert.ok(r.normal.some((x) => x.title === "Blinkit and camera") && r.normal.some((x) => x.title === "Instagram and microphone"), "camera and microphone use is ordinary, kept as normal");
  assert.ok(r.rows.every((x) => !x.times), "a time of day or minutes ago is not a count");
});
test("apps from the country's list are noticed without being ticked", () => {
  const r = analyseNow("Location Services\nZomato\nAirtel Thanks\nContacts\nTruecaller", { knownApps: ["Zomato", "Airtel Thanks", "Truecaller", "X"], fuzzy: true, ocr: true });
  assert.deepEqual(r.apps.sort(), ["Airtel Thanks", "Truecaller", "Zomato"]); assert.ok(r.rows.some((x) => x.title === "Truecaller and contacts"));
});
test("a near match must be a whole word: contacted is not Contacts", () => {
  const r = analyseNow("ExampleApp contacted graph.facebook.com 120 times", { fuzzy: true });
  assert.ok(!r.rows.some((x) => /^Contacts/.test(x.title)), r.rows.map((x) => x.title).join("|"));
  assert.ok(analyseNow("Locatlon: always allowed\nContacts: allowed", { fuzzy: true, ocr: true }).rows.some((x) => /Location/.test(x.title)), "a real OCR slip is still caught");
});
test("a heading does not carry over to a line with a web address", () => {
  const r = analyseNow("Contacts\nTruecaller\nExampleApp contacted graph.facebook.com 120 times", { knownApps: ["Truecaller", "Facebook"], fuzzy: true });
  assert.ok(r.rows.some((x) => x.title === "Truecaller and contacts")); assert.ok(!r.rows.some((x) => x.title === "Facebook and contacts"));
});

// ---- false positives: ordinary text and ordinary settings must not be flagged ----
const RESUME = `Jordan Example
Technical Writer
Location: Berlin, Germany | Contacts: jordan@example.test
Documentation engineer who writes user guides, API references and release notes. Built an accessibility checklist for a camera app and a calendar tool. Ran Google Analytics and Mixpanel dashboards.
Wrote help for notifications, photos, location sharing, clipboard history, Bluetooth pairing and NFC payments. Used Slack, Notion, Figma.
Skills: Markdown, Git, accessibility, microphone setup guides, SMS gateway docs`;
const MAC = `System Settings > Privacy & Security
Location Services: On
Camera: Zoom, Safari, FaceTime
Microphone: Zoom, Safari
Screen Recording: none
Safari
Finder
Photos
Calendar`;
const KNOWN = ["Zoom", "Safari", "FaceTime", "Slack", "Notion", "Figma"];
test("a CV or any ordinary document is not a device report: nothing is flagged", () => {
  for (const o of [{ fuzzy: false }, { fuzzy: true }, { fuzzy: true, ocr: true }]) {
    const r = analyse(RESUME, { knownApps: KNOWN, ...o }); assert.equal(r.rows.length, 0, r.rows.map((x) => x.title).join("|")); assert.equal(r.notDevice, true); assert.equal(r.sensors.length, 0);
  }
  assert.equal(finalScore(analyse(RESUME, { knownApps: KNOWN }).rows).score, 100);
});
test("a normal Mac: a browser or Apple app using the camera or microphone is ordinary, nothing is flagged", () => {
  const r = analyse(MAC, { knownApps: KNOWN, fuzzy: true });
  assert.equal(r.rows.length, 0, r.rows.map((x) => x.title).join("|")); assert.equal(r.notDevice, false); assert.ok(r.normal.length >= 3); assert.equal(finalScore(r.rows).score, 100);
});
test("camera and microphone are flagged only on a pattern: always allowed, or a browser using it more than twice", () => {
  const a = analyse("Camera: Chrome always allowed", { apps: ["Chrome"] }); assert.ok(a.rows.some((x) => x.sensor === "camera" && x.level === 2), "auto-allowed");
  const b = analyse("Chrome camera accessed 5 times", { apps: ["Chrome"] }); assert.ok(b.rows.some((x) => x.sensor === "camera" && x.level === 1), "a browser, more than twice");
  const c = analyse("Chrome camera accessed 2 times", { apps: ["Chrome"] }); assert.equal(c.rows.length, 0, "twice is ordinary"); assert.ok(c.normal.length);
  const d = analyse("Safari microphone 1 time", { apps: ["Safari"] }); assert.equal(d.rows.length, 0);
});
test("real risks in a real report are still flagged", () => {
  const r = analyse("Accessibility: FlashLight Pro\nDisplay over other apps: QuickLoan\nLocation: Blinkit always allowed", { apps: ["Blinkit", "QuickLoan", "FlashLight Pro"], fuzzy: true });
  const ids = r.rows.map((x) => x.what); assert.ok(r.rows.length >= 2, ids.join("|")); assert.ok(r.rows.some((x) => x.level === 2));
  assert.ok(finalScore(r.rows).score < 100);
});
