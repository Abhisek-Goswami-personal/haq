// Found in the second Mac test (12 Dec 2026): "Not sure" gave no tip, a screenshot never showed in the list, the law list showed every country,
// the date box had no calendar, and the deeper check, follow-up and live screens had no way forward (so no match, no score, no proof bundle).
import { test } from "node:test";
import { opened, quick } from "./open.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let chromium; for (const p of [process.env.PLAYWRIGHT, "playwright", "/opt/npm-tools/node_modules/playwright"].filter(Boolean)) { try { ({ chromium } = require(p)); break; } catch {} }
const root = fileURLToPath(new URL("../../app/", import.meta.url)); const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css" };
const raw = await readFile(join(root, "_headers"), "utf8");
const csp = raw.split("/phone/*")[1].match(/Content-Security-Policy: (.*)/)[1].replace("connect-src 'self' https://libretranslate.com", "connect-src 'self'");
const serve = () => new Promise((ok) => { const s = createServer(async (req, res) => { const p = new URL(req.url, "http://x").pathname; try { const f = normalize(join(root, p)); res.writeHead(200, { "content-type": TYPES[extname(f)] || "text/plain", "content-security-policy": csp }); res.end(await readFile(f)); } catch { res.writeHead(404); res.end(); } }).listen(0, "127.0.0.1", () => ok(s)); });
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15";
test("the whole way through, on a Mac", { skip: !chromium && "Playwright is not installed" }, async () => {
  const server = await serve(), origin = "http://127.0.0.1:" + server.address().port, browser = await chromium.launch();
  try {
    const page = await opened(await (await browser.newContext({ viewport: { width: 1180, height: 900 }, userAgent: MAC })).newPage()); const errs = []; page.on("pageerror", (e) => errs.push(e.message));
    await page.goto(origin + "/phone/phone.html"); await page.locator("#country").selectOption("IN");
    // "Not sure" shows how to find the number, and nothing is pre-selected
    const q = page.locator("#appscheck fieldset").first();
    assert.equal(await page.locator("#appscheck input:checked").count(), 0); assert.equal(await q.locator(".unsuretip").isHidden(), true);
    await q.getByLabel("Not sure").check(); assert.match(await q.locator(".unsuretip").textContent(), /How to find out: Open System Settings/);
    await q.getByLabel("One", { exact: true }).check(); assert.equal(await q.locator(".unsuretip").isHidden(), true);
    // the build tab is one live page: a file shows in the list at once, and the score moves by itself
    await page.locator("#t-build").click(); await page.locator("#sensorlist .sens").first().waitFor({ timeout: 20000 });
    await page.locator("#files").setInputFiles({ name: "activity.txt", mimeType: "text/plain", buffer: Buffer.from("ExampleApp location 34 times\nExampleApp camera 2 times\n") });
    await page.locator("#datacard").getByText("activity.txt", { exact: true }).waitFor(); await page.waitForFunction(() => /Line: ExampleApp/.test(document.getElementById("shield").innerText), null, { timeout: 10000 });
    // proof: India's law only, a calendar that starts empty
    await page.locator("#proofbundle summary").click(); await page.locator("#emailsteps").click();
    const laws = await page.locator("#v-proof option").allTextContents(); assert.ok(!laws.some((t) => /GDPR|LGPD|CCPA|UK GDPR/.test(t)), laws.join("|")); assert.match(await page.locator("#v-proof").innerText(), /Digital Personal Data Protection/);
    assert.match(await page.locator("#senton").textContent(), /Pick a date/); await page.locator("#senton").click(); assert.ok(await page.locator(".cal").isVisible());
    await page.locator(".cal .day:not([disabled])").first().click(); assert.doesNotMatch(await page.locator("#senton").textContent(), /Pick a date/);
    // all clear: the request wording is clear, and the button goes back to the live page
    await page.locator("#seelog").click(); assert.match(await page.locator("#v-clean").textContent(), /Requests this page made while you used it/);
    await page.locator("#rematch").click(); assert.ok(await page.locator("#shield").isVisible());
    assert.equal(await page.locator("#reqs").textContent(), "0");
    assert.deepEqual(errs, []);
  } finally { await browser.close(); server.close(); }
});

test("the device step has a field to add a PDF or screenshots, and they are read and matched", { skip: !chromium && "Playwright is not installed" }, async () => {
  const server = await serve(), origin = "http://127.0.0.1:" + server.address().port, browser = await chromium.launch();
  try {
    for (const ua of [MAC, "Mozilla/5.0 (Linux; Android 14; Pixel 9) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36"]) {
      const page = await opened(await (await browser.newContext({ viewport: { width: 1180, height: 900 }, userAgent: ua })).newPage()); const errs = []; page.on("pageerror", (e) => errs.push(e.message));
      await page.goto(origin + "/phone/phone.html"); await page.locator("#country").selectOption("IN");
      assert.equal(await page.locator("#setevidenceq").isVisible(), false, "not before the questions are answered"); await quick(page, ["none", "none", "none", "none", "none"]);
      assert.ok(await page.locator("#setevidenceq").isVisible(), "the Settings evidence field is there");
      await page.locator("#setfilesq").setInputFiles({ name: "settings.txt", mimeType: "text/plain", buffer: Buffer.from("Blinkit location 12 times\n") });
      await page.locator("#setlistq").getByText("settings.txt").waitFor();
      await page.locator("#setmatchq").click(); await page.locator("#setscoreq").waitFor();
      assert.deepEqual(errs, []);
    }
  } finally { await browser.close(); server.close(); }
});
