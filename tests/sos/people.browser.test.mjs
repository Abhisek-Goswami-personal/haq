// Fake camera with real people in it (Chromium plays a .y4m file as the camera). Checks the people counter,
// day or night without a location, and that the count reaches the message and the evidence note of a recording.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { serve } from "./serve.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT || "/opt/npm-tools/node_modules/playwright");
const feed = (f) => fileURLToPath(new URL(`./fixtures/${f}`, import.meta.url));

async function run(file, mode, geo) {
  const server = await serve(), origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", `--use-file-for-fake-video-capture=${feed(file)}`] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true, timezoneId: "Asia/Kolkata", ...(geo ? { geolocation: { latitude: 23.8357, longitude: 91.2712, accuracy: 4 } } : {}), permissions: [...(geo ? ["geolocation"] : []), "camera", "microphone"] });
    const page = await ctx.newPage(); const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(`${origin}/sos.html`); await page.waitForTimeout(400);
    await page.locator("#sos").dispatchEvent("pointerdown"); await page.waitForTimeout(1200); await page.locator("#sos").dispatchEvent("pointerup");
    await page.waitForFunction(() => !document.getElementById("active").hidden);
    await page.locator("#senses summary").click(); await page.locator("#senseMode").selectOption(mode); await page.locator("#senseAllow").click();
    await page.waitForFunction(() => /most at once|Too dark|cannot count/.test(document.getElementById("sensePeople").textContent), null, { timeout: 60000 });
    await page.waitForTimeout(3500); // a few more looks
    const people = await page.locator("#sensePeople").textContent(), sky = await page.locator("#sky").evaluate((e) => (e.offsetHeight ? e.textContent : "")); // must be on screen, not only in the page
    await page.locator("#recStart").click(); await page.waitForTimeout(2200); await page.locator("#recStop").click();
    await page.waitForFunction(() => /Fingerprint/.test(document.getElementById("recInfo").textContent), null, { timeout: 15000 });
    const [dn] = await Promise.all([page.waitForEvent("download"), page.locator("#saveNote").click()]);
    await page.waitForFunction(() => /Recording kept on phone/.test(document.getElementById("preview").textContent), null, { timeout: 5000 }); // the message is redrawn once a second
    const note = readFileSync(await dn.path(), "utf8"), msg = await page.locator("#preview").innerText();
    return { people, sky, note, msg, errors };
  } finally { await browser.close(); server.close(); }
}

test("fake camera, two people, no location: counted, time of day from the clock, both in the message and the note", async () => {
  const r = await run("two-people.y4m", "back", false);
  assert.match(r.people, /People in view: 2 \(most at once: 2\)/);
  assert.match(r.sky, /^(Morning|Afternoon|Evening|Night), \d\d:\d\d\.$/, "clock only: no sun claim without a location");
  assert.match(r.msg, /Location not found yet\. (Morning|Afternoon|Evening|Night) \d\d:\d\d\./); assert.match(r.msg, /People nearby: 2/); assert.match(r.msg, /Recording kept on phone/);
  assert.match(r.note, /People seen by the camera: at most 2 at once/); assert.match(r.note, /Time of day: (morning|afternoon|evening|night) \(phone clock\)/); assert.match(r.note, /Sky: not known \(no location yet\)/);
  assert.deepEqual(r.errors, []);
});

test("fake camera, front: the person holding the phone is not counted", async () => {
  const r = await run("two-people.y4m", "front", true);
  assert.match(r.people, /People behind you: 1 /); assert.match(r.msg, /People nearby: 1/);
  assert.match(r.note, /Sky: (day|twilight|night) \(sun \d+ degrees/); assert.match(r.sky, /^(Dawn|Morning|Afternoon|Evening|Dusk|Night), \d\d:\d\d\. ?(Sun is (up|down)\.)?$/);
});

test("fake camera, dark: lifted and counted, or said plainly that it is too dark", async () => {
  const r = await run("two-people-dark.y4m", "back", true);
  assert.match(r.people, /People in view: [12] .*Low light|Too dark for the camera to count/);
  assert.match(r.msg, /People nearby: ([12] \(camera|too dark)/);
});
