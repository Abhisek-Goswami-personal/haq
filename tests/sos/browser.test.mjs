// Browser test: the network panel stays empty. Run with: node --test tests/browser.test.mjs
// Uses Playwright from PLAYWRIGHT (default /opt/npm-tools/node_modules/playwright).
// At 390px (phone) and 1280px (laptop): load, hold SOS, get a location, open loud and silent mode.
// Every request must be a same-origin GET for the app's own files, made while loading.
// After the page is ready, the SOS flow must make no requests at all.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { serve } from "./serve.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT || "/opt/npm-tools/node_modules/playwright");
const OWN = /^\/(|index\.html|sos\.html|sos\.css|sos\.js|sw\.js|lib\/(i18n|classify|combine|decide|message|trip|situation|science|logic|maths|sun|light|sound|usecase|people|live|help)\.js|(live)?lang\/[a-z]{2}\.js|senses\.js|sim\/sim\.js|vision\/.+|vendor\/leaflet\/.+|report-engine\.js)$/;

// Time passes with someone there: a touch every 30 seconds, so SOS does not ask "Are you OK?" for lying still.
const awake = async (page, ms) => { for (let left = ms; left > 0; left -= 30000) { await page.evaluate(() => document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }))); await page.clock.runFor(Math.min(30000, left)); } };

for (const width of [390, 1280]) {
  test(`network stays empty at ${width}px`, async () => {
    const server = await serve();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch();
    try {
      const ctx = await browser.newContext({ viewport: { width, height: width < 500 ? 844 : 800 }, geolocation: { latitude: 28.6139, longitude: 77.209, accuracy: 15 }, permissions: ["geolocation"], hasTouch: width < 500 });
      const requests = [];
      const errors = [];
      ctx.on("request", (r) => requests.push({ url: r.url(), method: r.method(), phase: "?" }));
      const page = await ctx.newPage();
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(String(e)));
      await page.goto(`${origin}/sos.html`);
      await page.waitForFunction(() => navigator.serviceWorker.controller || navigator.serviceWorker.ready);
      await page.waitForTimeout(500);
      const atLoad = requests.length;


      // A short tap does nothing; a 1-second hold starts SOS.
      const sos = page.locator("#sos");
      await sos.dispatchEvent("pointerdown"); await page.waitForTimeout(300); await sos.dispatchEvent("pointerup");
      assert.equal(await page.locator("#active").isVisible(), false);
      await sos.dispatchEvent("pointerdown"); await page.waitForTimeout(1200); await sos.dispatchEvent("pointerup");
      await page.locator("#active").waitFor();
      await page.waitForFunction(() => /28\.61390,77\.20900/.test(document.getElementById("preview").textContent));

      // Live: Call dials the emergency number, Send opens the phone's own text app. Neither is tapped here.
      const call = page.locator("#call");
      assert.match(await call.getAttribute("href"), /^tel:\d{3,5}$/);
      const href = await page.locator("#send").getAttribute("href");
      assert.match(href, /^sms:/, "Send opens the phone's own text app");
      assert.equal(await page.locator("#send").getAttribute("target"), null);
      const preview = await page.locator("#preview").innerText();
      assert.ok(preview.split("\n")[0].length <= 160);

      // Loud: 3-second countdown, Cancel works before the siren.
      await page.click("#loud");
      assert.match(await page.locator("#count").innerText(), /3/);
      await page.click("#alarmStop");
      assert.equal(await page.locator("#alarm").isVisible(), false);
      // Loud to the end, then stop.
      await page.click("#loud"); await page.waitForTimeout(3300);
      assert.equal(await page.locator("#count").innerText(), "SOS");
      await page.click("#alarmStop");
      // Silent: black screen with a small send button.
      await page.click("#silent");
      assert.equal(await page.locator("#silentScreen").isVisible(), true);
      await page.click("#unsilent");
      // Hindi.
      await page.selectOption("#lang", "hi");
      assert.match(await page.locator("#call").innerText(), /112 पर कॉल करें/);
      // Every language is offered; Urdu reads right to left; the choice changes the whole screen.
      assert.equal(await page.locator("#lang option").count(), 12);
      await page.selectOption("#lang", "ur");
      assert.equal(await page.evaluate(() => document.documentElement.dir), "rtl");
      await page.selectOption("#lang", "ta");
      assert.match(await page.locator("#stop").innerText(), /SOS-ஐ நிறுத்து/);
      assert.equal(await page.evaluate(() => document.documentElement.dir), "ltr");
      await page.selectOption("#lang", "hi");
      await page.waitForTimeout(1500);

      // Network: only the app's own files at load, nothing after.
      for (const r of requests) {
        const u = new URL(r.url);
        assert.equal(u.origin, origin, `third-party request: ${r.url}`);
        assert.equal(r.method, "GET");
        assert.match(u.pathname, OWN, `unexpected file: ${r.url}`);
      }
      assert.deepEqual(requests.slice(atLoad).map((r) => r.url), [], "requests during SOS");
      assert.deepEqual(errors, [], "console errors (CSP violations show here)");

      // Offline: the page opens from the service worker with no network.
      await ctx.setOffline(true);
      await page.reload();
      assert.equal(await page.locator("#sos").isVisible(), true);

      if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/sos-${width}.png`, fullPage: true });
      await ctx.close();
    } finally {
      await browser.close();
      server.close();
    }
  });
}

test("trip watch: starts from the first fix, counts down, gets the message ready when no one checks in, and I'm safe stops it", async () => {
  const server = await serve(), origin = `http://127.0.0.1:${server.address().port}`, browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, geolocation: { latitude: 28.6139, longitude: 77.209, accuracy: 15 }, permissions: ["geolocation"] });
    const page = await ctx.newPage(); const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
    await page.clock.install(); await page.goto(`${origin}/sos.html`);
    await page.locator("#tripmin").selectOption("15"); await page.locator("#tripgo").click();
    await page.clock.runFor(3000);
    assert.equal(await page.locator("#active").isVisible(), true);
    // The first location fix arrives in real time, not on the test clock: give it a moment before reading the line.
    for (let i = 0; i < 30 && !(await page.locator("#tripline").innerText()); i++) { await new Promise((r) => setTimeout(r, 100)); await page.clock.runFor(200); }
    assert.match(await page.locator("#tripline").innerText(), /15 min left|14 min left/);
    await awake(page, 16 * 60 * 1000); // past the deadline, not yet past the grace period
    assert.doesNotMatch(await page.locator("#preview").innerText(), /Did not check in on time/);
    assert.equal(await page.locator("#ask").isVisible(), true, "time is up: Are you OK?");
    assert.match(await page.locator("#askq").innerText(), /Are you OK/); assert.match(await page.locator("#askleft").innerText(), /Time is up/);
    assert.equal(await page.locator("#alarm").isVisible(), false);
    await page.clock.runFor(3 * 60 * 1000);
    assert.equal(await page.locator("#ask").isVisible(), false); assert.equal(await page.locator("#alarm").isVisible(), true, "no answer: the alarm");
    await page.locator("#alarmStop").click(); await page.clock.runFor(5000);
    assert.equal(await page.locator("#alarm").isVisible(), false, "Cancel stops it and it does not start again");
    assert.match(await page.locator("#preview").innerText(), /Did not check in on time\./); assert.match(await page.locator("#why").innerText(), /check in/i);
    assert.match(await page.locator("#send").getAttribute("href"), /^sms:/, "the message is ready; nothing is sent until Send is tapped");
    await page.locator("#tripsafe").click(); assert.equal(await page.locator("#tripline").isHidden(), true);
    assert.doesNotMatch(await page.locator("#preview").innerText(), /Did not check in on time/);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); server.close(); }
});

test("live by default: Send opens a text to the saved number, Call dials the emergency number and the saved contact, three message styles", async () => {
  const server = await serve(), origin = `http://127.0.0.1:${server.address().port}`, browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, geolocation: { latitude: 28.6139, longitude: 77.209, accuracy: 15 }, permissions: ["geolocation"] });
    const page = await ctx.newPage(); const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
    await page.clock.install(); await page.goto(`${origin}/sos.html`);
    await page.locator("#contacts").fill("+910000000000"); await page.locator("#contacts").dispatchEvent("change");
    await page.locator("#sos").dispatchEvent("pointerdown"); await page.clock.runFor(1500); await page.locator("#sos").dispatchEvent("pointerup");
    await page.clock.runFor(3000);
    assert.equal(await page.locator("#active").isVisible(), true);
    assert.equal(await page.locator("#call").getAttribute("href"), "tel:112", "Call dials the emergency number");
    assert.equal(await page.locator("#call").evaluate((a) => new Promise((done) => { document.addEventListener("click", (e) => { done(e.defaultPrevented); e.preventDefault(); }, { once: true }); a.click(); })), false, "live: the tap really dials; the emergency number is never dialled");
    assert.match(await page.locator("#callc").getAttribute("href"), /^tel:\+?\d+$/, "Call your own saved number");
    assert.equal(await page.locator("#callc").evaluate((a) => new Promise((done) => { document.addEventListener("click", (e) => { done(e.defaultPrevented); e.preventDefault(); }, { once: true }); a.click(); })), false, "the tap on your own number really dials");
    const href = await page.locator("#send").getAttribute("href");
    assert.match(href, /^sms:\+910000000000\?&body=/);
    assert.match(decodeURIComponent(href), /Haq alert from this phone\. Please call now\./); // B is the default
    await page.evaluate(() => { const e = document.getElementById("style"); e.value = "a"; e.dispatchEvent(new Event("change")); }); await page.clock.runFor(1000);
    assert.match(decodeURIComponent(await page.locator("#send").getAttribute("href")), /SOS\. Need help\./);
    await page.evaluate(() => { const e = document.getElementById("style"); e.value = "c"; e.dispatchEvent(new Event("change")); }); await page.clock.runFor(1000);
    assert.match(decodeURIComponent(await page.locator("#send").getAttribute("href")), /Please check on me\./);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); server.close(); }
});

test("no practice mode: the page has no practice switch, banner or test replay", async () => {
  const server = await serve(), origin = `http://127.0.0.1:${server.address().port}`, browser = await chromium.launch();
  try {
    const page = await browser.newPage(); await page.goto(`${origin}/sos.html`);
    assert.equal(await page.locator("#practice, .pbanner, #replaybox, #debug").count(), 0);
    assert.doesNotMatch(await page.locator("body").innerText(), /practice|practise/i);
  } finally { await browser.close(); server.close(); }
});

test("live link opens the map page even when SOS is saved for offline use; help numbers follow the phone's country", async () => {
  const server = await serve(), origin = `http://127.0.0.1:${server.address().port}`, browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: "Asia/Dubai" });
    const page = await ctx.newPage(); await page.goto(`${origin}/sos.html`);
    await page.evaluate(() => navigator.serviceWorker.ready); await page.reload();
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    assert.match(await page.locator("#helpline").textContent(), /police 999, ambulance 998, fire 997/);
    assert.match(await page.locator("#call").innerText(), /Call 999/);
    await page.goto(`${origin}/live.html#abc`);
    assert.equal(await page.locator("#map").count(), 1, "the map page, not the saved SOS page");
    assert.equal(await page.locator("#sos").count(), 0);
    assert.equal(await page.locator("#call").getAttribute("href"), "tel:999");
  } finally { await browser.close(); server.close(); }
});

test("every number on the running SOS screen is the one for the phone's country, in every language", async () => {
  const server = await serve(), origin = `http://127.0.0.1:${server.address().port}`, browser = await chromium.launch();
  try {
    for (const lang of ["en", "hi", "bn", "mr", "ta", "te", "kn", "ml", "ur", "es", "fr", "de"]) {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: "America/New_York" });
      await ctx.addInitScript((l) => localStorage.setItem("haq.lang", l), lang);
      const page = await ctx.newPage(); await page.goto(`${origin}/sos.html`); await page.waitForTimeout(300);
      await page.locator("#sos").dispatchEvent("pointerdown"); await page.waitForTimeout(1200); await page.locator("#sos").dispatchEvent("pointerup");
      await page.waitForFunction(() => !document.getElementById("active").hidden);
      const log = await page.locator("#log").textContent(), all = await page.locator("#active").innerText();
      assert.equal(await page.locator("html").getAttribute("lang"), lang);
      assert.ok(log.length > 20 && !log.includes("{n}"), `${lang}: ${log}`);
      assert.match(log, /911/, lang);
      assert.doesNotMatch(all, /(?<!\d)112(?!\d)/, `${lang}: no other country's number`);
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
});

test("iPhone motion access: if the lift after the hold is refused, the next tap asks again; a real no is not asked twice", async () => {
  const server = await serve(), origin = `http://127.0.0.1:${server.address().port}`, browser = await chromium.launch();
  try {
    for (const answer of ["granted", "denied"]) {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, geolocation: { latitude: 28.6139, longitude: 77.209, accuracy: 15 }, permissions: ["geolocation"] });
      const page = await ctx.newPage();
      await page.addInitScript((a) => {
        window.asks = 0; window.motionOn = 0;
        DeviceMotionEvent.requestPermission = () => (++window.asks === 1 ? Promise.reject(new DOMException("needs a user gesture", "NotAllowedError")) : Promise.resolve(a));
        const add = window.addEventListener.bind(window); window.addEventListener = (n, ...r) => { if (n === "devicemotion") window.motionOn++; return add(n, ...r); };
      }, answer);
      await page.goto(`${origin}/sos.html`);
      const sos = page.locator("#sos");
      await sos.dispatchEvent("pointerdown"); await page.waitForTimeout(1200); await sos.dispatchEvent("pointerup");
      await page.locator("#active").waitFor();
      assert.deepEqual(await page.evaluate(() => [window.asks, window.motionOn]), [1, 0]);
      await page.locator("#sky").click(); await page.waitForTimeout(100);
      assert.deepEqual(await page.evaluate(() => [window.asks, window.motionOn]), [2, answer === "granted" ? 1 : 0]);
      await page.locator("#sky").click(); await page.waitForTimeout(100);
      assert.equal(await page.evaluate(() => window.asks), 2, "asked once more, then never again");
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
});

test("trip watch works without a location: the timer and I'm safe appear at once, and no check in still gets a message ready", async () => {
  const server = await serve(), origin = `http://127.0.0.1:${server.address().port}`, browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }); // location not allowed
    const page = await ctx.newPage(); const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
    await page.clock.install(); await page.goto(`${origin}/sos.html`);
    await page.locator("#tripmin").selectOption("15"); await page.locator("#tripgo").click();
    assert.equal(await page.locator("#tripsafe").isVisible(), true);
    assert.match(await page.locator("#tripline").innerText(), /15 min left/);
    await awake(page, 18 * 60 * 1000); await page.locator("#alarmStop").click();
    assert.match(await page.locator("#preview").innerText(), /Did not check in on time/); assert.match(await page.locator("#why").innerText(), /check in/i);
    await page.locator("#tripsafe").click(); assert.equal(await page.locator("#tripsafe").isHidden(), true);
    await page.locator("#tripgo2").click(); assert.equal(await page.locator("#tripsafe").isVisible(), true, "a second trip starts at once too");
    assert.deepEqual(errors, []);
  } finally { await browser.close(); server.close(); }
});

test("trip time is up: I'm OK ends the trip; with Someone is following me only the text changes", async () => {
  const server = await serve(), origin = `http://127.0.0.1:${server.address().port}`, browser = await chromium.launch();
  try {
    for (const quiet of [false, true]) {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await ctx.newPage(); const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
      await page.addInitScript(() => { window.buzz = 0; navigator.vibrate = () => { window.buzz++; return true; }; });
      await page.clock.install(); await page.goto(`${origin}/sos.html`);
      await page.locator("#tripmin").selectOption("15"); await page.locator("#tripgo").click();
      if (quiet) await page.locator('[data-use="followed"]').click();
      await awake(page, 15 * 60 * 1000 + 45000);
      assert.equal(await page.locator("#ask").isVisible(), !quiet);
      assert.equal(await page.evaluate(() => window.buzz), quiet ? 0 : 2, "buzz at once, again after half a minute, never in a quiet case");
      if (!quiet) { await page.locator("#askok").click(); assert.equal(await page.locator("#tripsafe").isHidden(), true); }
      await page.clock.runFor(3 * 60 * 1000);
      assert.equal(await page.locator("#alarm").isVisible(), false);
      const said = await page.locator("#preview").innerText();
      if (quiet) { assert.match(said, /Please call now\. Did not check in on time\./); assert.match(await page.locator("#tripline").innerText(), /Trip time is up/); await page.locator('[data-use="followed"]').click(); await page.clock.runFor(5000); assert.equal(await page.locator("#alarm").isVisible(), false, "no late alarm"); }
      else assert.doesNotMatch(said, /Did not check in/);
      assert.deepEqual(errors, []); await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
});

test("iPhone alarm: sound is switched on inside a tap, and the alarm plays over the silent switch only while it rings", async () => {
  const server = await serve(), origin = `http://127.0.0.1:${server.address().port}`, browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage(); const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
    await page.addInitScript(() => { // like iPhone: sound made outside a tap stays off
      window.sess = { type: "auto" }; Object.defineProperty(navigator, "audioSession", { value: window.sess }); window.tap = false; window.made = [];
      for (const e of ["pointerup", "click"]) window.addEventListener(e, () => { window.tap = true; setTimeout(() => { window.tap = false; }, 0); }, true);
      const Real = window.AudioContext; window.AudioContext = class extends Real { constructor() { super(); window.made.push(this); this.allowed = window.tap; } };
    });
    await page.clock.install(); await page.goto(`${origin}/sos.html`);
    await page.locator("#sos").dispatchEvent("pointerdown"); await page.clock.runFor(1200); await page.locator("#sos").dispatchEvent("pointerup");
    await page.locator("#sky").click();
    assert.deepEqual(await page.evaluate(() => window.made.map((a) => a.allowed)).then((a) => [a.length, a[0]]), [1, true], "one sound, made inside the tap");
    assert.equal(await page.evaluate(() => window.sess.type), "auto");
    await page.locator("#tripmin2").selectOption("15"); await page.locator("#tripgo2").click();
    await awake(page, 17 * 60 * 1000 + 6000);
    assert.equal(await page.locator("#alarm").isVisible(), true);
    assert.equal(await page.evaluate(() => window.sess.type), "playback");
    assert.equal(await page.evaluate(() => window.made.length), 1, "the alarm uses the sound from the tap");
    await page.locator("#alarmStop").click(); await page.clock.runFor(2000);
    assert.equal(await page.evaluate(() => window.sess.type), "auto");
    assert.deepEqual(errors, []);
  } finally { await browser.close(); server.close(); }
});

// Every way SOS can be running, with a phone that feels motion and lies still, and nobody answering.
const MOTION = ["accelerometer", "gyroscope", "magnetometer"]; // a test browser refuses these unless they are named
const lieStill = () => { let k = 0; setInterval(() => { const move = window.walks ? Math.sin(k++ / 3) * 4 : 0; const e = new Event("devicemotion"); Object.defineProperties(e, { accelerationIncludingGravity: { value: { x: 0, y: 0, z: 9.81 + move } }, rotationRate: { value: { alpha: 0, beta: 0, gamma: 0 } }, interval: { value: 50 } }); window.dispatchEvent(e); }, 50); };
test("nobody moves or answers: Are you OK, then the alarm, in every SOS case; quiet cases change only the text", async () => {
  const server = await serve(), origin = `http://127.0.0.1:${server.address().port}`, browser = await chromium.launch();
  try {
    const quiet = ["followed", "hurt", "self", "silent"];
    for (const how of ["plain", "accident", "fire", "other", ...quiet]) {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, geolocation: { latitude: 28.6139, longitude: 77.209, accuracy: 15 }, permissions: ["geolocation", ...MOTION] });
      const page = await ctx.newPage(); const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
      await page.addInitScript(() => { window.buzz = 0; navigator.vibrate = () => { window.buzz++; return true; }; });
      await page.clock.install(); await page.addInitScript(lieStill); await page.goto(`${origin}/sos.html`);
      await page.locator("#sos").dispatchEvent("pointerdown"); await page.clock.runFor(1200); await page.locator("#sos").dispatchEvent("pointerup");
      if (how === "silent") await page.locator("#silent").click(); else if (how !== "plain") await page.locator(`[data-use="${how}"]`).click();
      const seen = () => page.evaluate(() => ({ ask: !document.getElementById("ask").hidden, alarm: !document.getElementById("alarm").hidden, buzz: window.buzz, msg: document.getElementById("preview").textContent }));
      const q = quiet.includes(how);
      await page.clock.runFor(50000); let x = await seen(); assert.deepEqual([x.ask, x.alarm], [false, false], `${how}: nothing in the first 50 seconds`);
      await page.clock.runFor(15000); x = await seen(); assert.deepEqual([x.ask, x.alarm, x.buzz], [!q, false, q ? 0 : 1], `${how}: asked after a minute`);
      if (!q) assert.match(await page.locator("#askleft").innerText(), /no movement/);
      await page.clock.runFor(22000); x = await seen(); assert.deepEqual([x.ask, x.alarm, x.buzz], [false, !q, q ? 0 : 1], `${how}: no answer`);
      assert.match(x.msg, /Please call now\. Not moving or answering\./, how); assert.match(await page.locator("#why").innerText(), /did not move or answer/);
      assert.deepEqual(errors, []); await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
});

test("still but fine: walking is never asked, I'm OK gives 3 quiet minutes, Cancel before the alarm is an answer, a trip and a phone without motion wait longer", async () => {
  const server = await serve(), origin = `http://127.0.0.1:${server.address().port}`, browser = await chromium.launch();
  const open = async (sensors) => { const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, geolocation: { latitude: 28.6139, longitude: 77.209, accuracy: 15 }, permissions: ["geolocation", ...(sensors ? MOTION : [])] }); const page = await ctx.newPage(); await page.clock.install(); if (sensors) await page.addInitScript(lieStill); await page.goto(`${origin}/sos.html`); await page.locator("#sos").dispatchEvent("pointerdown"); await page.clock.runFor(1200); await page.locator("#sos").dispatchEvent("pointerup"); return page; };
  try {
    let page = await open(true);
    await page.evaluate(() => { window.walks = true; }); await page.clock.runFor(5 * 60000); assert.equal(await page.locator("#ask").isVisible(), false, "moving: never asked");
    await page.evaluate(() => { window.walks = false; }); await page.clock.runFor(66000); assert.equal(await page.locator("#ask").isVisible(), true, "stops moving: asked");
    await page.locator("#askok").click(); await page.clock.runFor(150000); assert.equal(await page.locator("#ask").isVisible(), false, "I'm OK: quiet for 3 minutes");
    await page.clock.runFor(40000); assert.equal(await page.locator("#ask").isVisible(), true, "then asked again");
    for (let i = 0; i < 25 && !(await page.locator("#alarm").isVisible()); i++) await page.clock.runFor(1000);
    assert.equal(await page.locator("#alarm").isVisible(), true); assert.match(await page.locator("#preview").innerText(), /Not moving or answering/);
    await page.locator("#alarmStop").click(); assert.doesNotMatch(await page.locator("#preview").innerText(), /answering/, "Cancel in the countdown");
    page = await open(true); await page.locator("#tripgo2").click();
    await page.clock.runFor(170000); assert.equal(await page.locator("#ask").isVisible(), false); await page.clock.runFor(15000); assert.equal(await page.locator("#ask").isVisible(), true, "during a trip: 3 minutes");
    page = await open(false);
    await page.clock.runFor(170000); assert.equal(await page.locator("#ask").isVisible(), false); await page.clock.runFor(15000); assert.equal(await page.locator("#ask").isVisible(), true, "no motion sensor: 3 minutes without a touch");
  } finally { await browser.close(); server.close(); }
});

test("a new version that arrives before SOS starts is used at once, and never while SOS is on", async () => {
  const server = await serve(), origin = `http://127.0.0.1:${server.address().port}`, browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }), page = await ctx.newPage();
    await page.goto(`${origin}/sos.html`); await page.waitForFunction(() => navigator.serviceWorker.controller);
    await page.reload(); let loads = 0; page.on("load", () => loads++);
    const arrives = () => page.evaluate(() => navigator.serviceWorker.dispatchEvent(new Event("controllerchange"))).catch(() => {});
    await arrives(); await page.waitForTimeout(800); assert.equal(loads, 1, "opened again with the new version");
    await page.locator("#tripgo").click(); await arrives(); await page.waitForTimeout(800);
    assert.equal(loads, 1); assert.equal(await page.locator("#active").isVisible(), true, "a running SOS is never reloaded");
  } finally { await browser.close(); server.close(); }
});
