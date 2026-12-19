// Browser test with a fake camera and microphone (Chromium's own test devices).
// Allow -> light and sound lines appear -> record -> save file and note -> clear. Nothing leaves the page.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { serve } from "./serve.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT || "/opt/npm-tools/node_modules/playwright");

async function open(browser, origin, perms) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, geolocation: { latitude: 23.8357, longitude: 91.2712, accuracy: 4 }, permissions: ["geolocation", ...perms], acceptDownloads: true });
  const requests = []; ctx.on("request", (r) => requests.push(r.url()));
  const page = await ctx.newPage(); const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`${origin}/sos.html`);
  await page.waitForTimeout(400);
  return { ctx, page, requests, errors };
}
async function startSos(page) {
  await page.locator("#sos").dispatchEvent("pointerdown"); await page.waitForTimeout(1200); await page.locator("#sos").dispatchEvent("pointerup");
  await page.waitForFunction(() => !document.getElementById("active").hidden);
}

test("camera and sound: allow, record, save, clear; quiet use case; nothing leaves the page", async () => {
  const server = await serve(), origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] });
  try {
    const { ctx, page, requests, errors } = await open(browser, origin, ["camera", "microphone"]);
    const atLoad = requests.length;
    await startSos(page);
    await page.waitForFunction(() => document.getElementById("loc").textContent.includes("23.8") || document.getElementById("loc").textContent.length > 5);

    // Use case: "followed" is quiet (no loud alarm), suggests recording, and goes in the message in the person's words.
    assert.equal(await page.locator("#loud").isVisible(), true);
    await page.locator('[data-use="followed"]').click();
    assert.equal(await page.locator("#loud").isVisible(), false, "quiet: no loud alarm button");
    assert.match(await page.locator("#usenote").innerText(), /Quiet/);
    assert.equal(await page.locator("#senses").evaluate((d) => d.open), true, "the panel opens");
    await page.waitForFunction(() => !document.getElementById("senseLive").hidden, null, { timeout: 8000 }); // Followed turns camera and sound on
    assert.equal(await page.locator("#recStop").isHidden(), true, "but recording needs its own tap");
    await page.waitForFunction(() => /Typed: followed\./.test(document.getElementById("preview").textContent));
    assert.match(await page.locator("#preview").innerText(), /Typed: followed\. (Dawn|Morning|Afternoon|Evening|Dusk|Night)\./);
    await page.locator('[data-use="followed"]').click();
    assert.equal(await page.locator("#loud").isVisible(), true, "tap again to undo");

    // Undoing Followed turns camera and sound off again and closes the panel. Nothing is read until the person taps Allow.
    assert.equal(await page.locator("#senses").evaluate((d) => d.open), false, "the panel closes");
    assert.match(await page.locator("#senseMsg").textContent(), /Nothing is being read/);
    await page.locator("#senses summary").click();
    assert.equal(await page.locator("#recStart").isHidden(), true);
    await page.locator("#senseAllow").click();
    await page.waitForFunction(() => !document.getElementById("senseLive").hidden);
    await page.waitForFunction(() => document.getElementById("senseSound").textContent.includes("Sound level"), null, { timeout: 8000 });
    await page.waitForFunction(() => /Camera sees/.test(document.getElementById("senseLight").textContent), null, { timeout: 8000 });

    // Record about 2 seconds, stop, then fingerprint and save.
    await page.locator("#recStart").click();
    await page.waitForTimeout(2200);
    await page.locator("#recStop").click();
    await page.waitForFunction(() => /Recorded \d+ s\. Fingerprint [0-9a-f]{12}/.test(document.getElementById("recInfo").textContent));
    const [dl] = await Promise.all([page.waitForEvent("download"), page.locator("#saveRec").click()]);
    assert.match(dl.suggestedFilename(), /^haq-sos-\d{8}-\d{6}-(back|front|sound)\.(webm|mp4)$/, "seconds and camera in the name, so two files never clash");
    const [dn] = await Promise.all([page.waitForEvent("download"), page.locator("#saveNote").click()]);
    const note = readFileSync(await dn.path(), "utf8");
    assert.match(note, /Haq SOS evidence note/); assert.match(note, /Recording 1: haq-sos-\d{8}-\d{6}-front\.\w+, front camera, \d+ s, ended/); assert.match(note, /SHA-256 [0-9a-f]{64}/); assert.match(note, /Sky: (day|twilight|night)/);
    assert.match(note, /Reported as per this device's data/); assert.doesNotMatch(note.replace(/SHA-256 [0-9a-f]+/, ""), /\+?\d{10}/, "no phone number in the note");
    assert.equal(await page.locator("#recHint").isVisible(), true);

    // Clear drops everything: tracks stopped, buttons gone.
    await page.locator("#clearRec").click();
    assert.match(await page.locator("#senseMsg").innerText(), /Cleared/);
    assert.equal(await page.locator("#saveRec").isHidden(), true); assert.equal(await page.locator("#senseLive").isHidden(), true);

    assert.deepEqual(errors, []);
    assert.deepEqual(requests.slice(atLoad).filter((u) => !u.startsWith(`${origin}/vision/`)), [], "nothing leaves the page after it has loaded (only Haq's own people detector loads, from Haq)");
    await ctx.close();
  } finally { await browser.close(); server.close(); }
});

test("camera and sound: if the phone says no, nothing is read and the page says so", async () => {
  const server = await serve(), origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ args: ["--use-fake-device-for-media-stream"] }); // no auto-accept, no permission
  try {
    const { ctx, page } = await open(browser, origin, []);
    assert.equal(await page.locator("#senses").isHidden(), true, "camera panel only during SOS");
    await startSos(page);
    await page.locator("#senses summary").click();
    await page.locator("#senseAllow").click();
    await page.waitForFunction(() => /did not allow/.test(document.getElementById("senseMsg").textContent), null, { timeout: 8000 });
    assert.equal(await page.locator("#senseLive").isHidden(), true);
    await ctx.close();
  } finally { await browser.close(); server.close(); }
});
