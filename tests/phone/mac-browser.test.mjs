// Simulated device checks (12 Dec 2026). Chromium stands in for each device with its own user agent and screen size (no Safari or Firefox engine here).
// Every screen is walked on phones, tablets and computers: no stray null text, no sideways scroll, no page errors, 'phone' wording only on phones,
// per-app settings paths for the right device, a live score, and a proof bundle at the end.
import { test } from "node:test";
import { opened, quick } from "./open.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { SAMPLE_LSOF } from "./fixtures.mjs";
const require = createRequire(import.meta.url);
let chromium; for (const p of [process.env.PLAYWRIGHT, "playwright", "/opt/npm-tools/node_modules/playwright"].filter(Boolean)) { try { ({ chromium } = require(p)); break; } catch {} }
const root = fileURLToPath(new URL("../../app/", import.meta.url)); const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css" };
const raw = await readFile(join(root, "_headers"), "utf8");
const csp = raw.split("/phone/*")[1].match(/Content-Security-Policy: (.*)/)[1].replace("connect-src 'self' https://libretranslate.com", "connect-src 'self'");
const serve = () => new Promise((ok) => { const s = createServer(async (req, res) => { const p = new URL(req.url, "http://x").pathname; try { const f = normalize(join(root, p)); res.writeHead(200, { "content-type": TYPES[extname(f)] || "text/plain", "content-security-policy": csp }); res.end(await readFile(f)); } catch { res.writeHead(404); res.end(); } }).listen(0, "127.0.0.1", () => ok(s)); });
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const stray = () => { const bad = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (/^\s*(null|undefined|NaN|false|\[object Object\])\s*$/.test(n.nodeValue) || /\b(undefined|NaN|\[object Object\])\b/.test(n.nodeValue)) bad.push(n.parentElement.tagName + "#" + n.parentElement.id + " :: " + n.nodeValue.slice(0, 60)); return bad; };

const LINES = "ExampleApp location 34 times in the background\nExampleApp contacted graph.facebook.com 120 times\nExampleApp camera 2 times\n";
const UA = {
  mac: MAC, ios: IPHONE,
  ipad: "Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
  pixel: "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36",
  galaxy: "Mozilla/5.0 (Linux; Android 15; SM-S938B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36",
  atab: "Mozilla/5.0 (Linux; Android 14; SM-X910) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
  win: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
  winff: "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0",
};
const DEVICES = [ // [name, user agent, screen, device tile, expected path word, is a phone]
  ["iPhone 16", UA.ios, { width: 390, height: 844 }, "iPhone", "Settings > Apps", true], ["iPhone SE", UA.ios, { width: 375, height: 667 }, "iPhone", "Settings > Apps", true],
  ["iPad", UA.ipad, { width: 820, height: 1180 }, "iPhone", "Settings > Apps", false],
  ["Pixel 9", UA.pixel, { width: 412, height: 915 }, "Android", "Permissions", true], ["Galaxy S26", UA.galaxy, { width: 360, height: 800 }, "Android", "Permissions", true],
  ["Android tablet", UA.atab, { width: 800, height: 1280 }, "Android", "Permissions", false],
  ["MacBook Air", UA.mac, { width: 1440, height: 900 }, "Mac", "System Settings", false], ["MacBook small", UA.mac, { width: 1280, height: 720 }, "Mac", "System Settings", false],
  ["Windows laptop", UA.win, { width: 1366, height: 768 }, "Windows", "Installed apps", false], ["Windows Firefox-style", UA.winff, { width: 1920, height: 1080 }, "Windows", "Installed apps", false],
];
const wide = () => document.documentElement.scrollWidth > innerWidth + 2;
for (const [name, ua, vp, tile, pathWord, phone] of DEVICES) {
  test(`${name}: the whole page works, live, with no stray text or sideways scroll`, async (t) => {
    if (!chromium) return t.skip("no playwright");
    const s = await serve(), origin = `http://127.0.0.1:${s.address().port}`, b = await chromium.launch();
    try {
      const page = await opened(await (await b.newContext({ viewport: vp, userAgent: ua, acceptDownloads: true })).newPage()); const errs = [], posts = []; page.on("pageerror", (e) => errs.push(e.message)); page.on("console", (m) => m.type() === "error" && errs.push(m.text())); page.on("request", (r) => { if (r.method() !== "GET") posts.push(r.url()); });
      await page.goto(origin + "/phone/phone.html");
      const check = async (label) => { await page.waitForTimeout(200); assert.deepEqual(await page.evaluate(stray), [], `${name} ${label}`); assert.equal(await page.evaluate(wide), false, `${name} ${label}: sideways scroll`); if (!phone) { const t = await page.evaluate(() => document.body.innerText); assert.doesNotMatch(t, /\b(your|this|my|the) phone\b/i, `${name} ${label}: says phone`); } };
      await check("start"); assert.equal(await page.locator("#tabs").isHidden(), true);
      await page.locator("#country").selectOption("IN"); await check("country");
      await page.locator("#t-quick").click(); await quick(page, ["many", "none", "none", "none", "none"]); await check("quick");
      await page.locator("#quickletter").click(); await check("letter"); await page.locator("#backsteps").click();
      await page.locator("#t-build").click(); await page.locator("#v-report .bigtiles .devtile", { hasText: tile }).click();
      await page.locator("#sensorlist .sens").first().waitFor({ timeout: 20000 }); await check("my safety");
      assert.match(await page.locator("#sensorlist").innerText(), /Why it is used/); assert.equal(await page.locator("#sensorlist button").count(), 0);
      // pick many apps: every one gets its own settings path for this device, and a Copy button
      const pool = page.locator("#datacard .chips button:not([aria-pressed])"); let n = 0; while (n < 28 && (await pool.count())) { await pool.first().click(); n++; }
      assert.equal(await page.locator(".apppath").count(), n); assert.ok(n >= 20, `${name}: picked ${n} apps`);
      assert.match(await page.locator(".apppath .small").first().innerText(), new RegExp(pathWord)); assert.equal(await page.locator(".apppath button").count(), n); await check("28 apps");
      await page.locator("#pastebox").fill("Blinkit and camera\nZomato location 34 times\nTruecaller contacts\nKreditBee loan app contacts 12 times"); await page.waitForFunction(() => /Line: Zomato/.test(document.getElementById("shield").innerText), null, { timeout: 10000 });
      const a = await page.locator("#shieldnum").textContent(); assert.ok(Number(a) > 0 && Number(a) <= 100, "score " + a);
      assert.ok(await page.locator("#improvelist label, #tipslist li").count() >= 1); await page.locator("#goloan").waitFor(); await check("live match");
      await page.locator("#golive").click(); await page.waitForFunction(() => /Done\. \d+ things read/.test(document.getElementById("v-live").innerText), null, { timeout: 8000 }); await check("live"); await page.locator("#backsteps").click();
      await page.locator("#goloan").click(); await check("lending app"); await page.locator("#t-build").click();
      if (tile === "iPhone") { assert.equal(await page.locator("#goreport").count(), 1); } else assert.equal(await page.locator("#goreport").count(), 0);
      if (tile === "Mac" || tile === "Windows") { await page.locator("#goterm").click(); await check("deeper check"); await page.locator("#backsteps").click(); } else assert.equal(await page.locator("#goterm").count(), 0);
      await page.locator("#files").setInputFiles({ name: "a.txt", mimeType: "text/plain", buffer: Buffer.from(LINES) }); await page.waitForFunction(() => /ExampleApp/.test(document.getElementById("shield").innerText), null, { timeout: 10000 }); await check("file added");
      const [dl] = await Promise.all([page.waitForEvent("download"), page.locator("#bundledl").click()]); assert.equal(dl.suggestedFilename(), "know-your-data-proof-bundle.pdf");
      await page.locator("#seelog").click(); await page.waitForSelector("#v-clean .card"); await check("all clear");
      await page.locator("#t-help").click(); await page.locator("#wordsbox summary").first().click(); await check("plain words");
      for (const d of await page.locator("#faq details").all()) await d.locator("summary").click(); await check("questions");
      assert.equal(posts.length, 0); assert.deepEqual(errs, []);
    } finally { await b.close(); s.close(); }
  });
}

test("team testing card: shows before a country is chosen, opens only the feedback site on tap, sends nothing itself", async (t) => {
  if (!chromium) return t.skip("no playwright");
  const s = await serve(), origin = `http://127.0.0.1:${s.address().port}`, b = await chromium.launch();
  try {
    const page = await opened(await (await b.newContext({ viewport: { width: 1180, height: 900 } })).newPage()); const errs = []; page.on("pageerror", (e) => errs.push(e.message));
    await page.goto(origin + "/phone/phone.html"); await page.waitForTimeout(800);
    assert.equal(await page.locator("#feedback form, #feedback textarea, #feedback fieldset").count(), 0); assert.equal(await page.locator("#fbcard").count(), 1);
    const a = page.locator("#fbopen"); assert.equal(await a.getAttribute("href"), "https://feedback.abhisek-goswami.com/?product=know"); assert.match(await a.getAttribute("rel"), /noopener/); assert.match(await a.getAttribute("rel"), /noreferrer/);
    assert.equal(await page.locator("#reqs").textContent(), "0"); assert.deepEqual(errs, []);
  } finally { await b.close(); s.close(); }
});
