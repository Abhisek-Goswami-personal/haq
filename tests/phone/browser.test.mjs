// Browser test for Know your data (country first, then two tabs). Uses Playwright (PLAYWRIGHT env var, or the default install).
// Serves app/ with the real headers from app/_headers, at phone and laptop width. Checks: the screens work,
// the page makes only same-origin GETs for its own files, the request counter stays at 0, no CSP errors.
import { test } from "node:test";
import { opened, quick } from "./open.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { sampleReport } from "./fixtures.mjs";
import { makePdf } from "../../app/phone/lib/proof.js";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
const pdfText = (f) => [...readFileSync(f, "latin1").matchAll(/\(((?:\\.|[^()\\])*)\) '/g)].map((m) => m[1].replace(/\\([()\\])/g, "$1")).join("\n"); // the lines of Haq's simple PDF

const require = createRequire(import.meta.url);
let chromium;
for (const p of [process.env.PLAYWRIGHT, "playwright", "/opt/npm-tools/node_modules/playwright"].filter(Boolean)) { try { ({ chromium } = require(p)); break; } catch {} }
const root = fileURLToPath(new URL("../../app/", import.meta.url));
const SHOTS = process.env.PHONE_SHOTS || "";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".gz": "application/gzip", ".wasm": "application/wasm" };
const raw0 = await readFile(join(root, "_headers"), "utf8");
const headers = Object.fromEntries(raw0.split("\n\n")[0].split("\n").slice(1).filter((l) => l.includes(":")).map((l) => { const i = l.indexOf(":"); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }));
const raw = await readFile(join(root, "_headers"), "utf8");
headers["Content-Security-Policy"] = raw.split("/phone/*")[1].match(/Content-Security-Policy: (.*)/)[1]; // the rule for /phone/* (adds WebAssembly for the on-device OCR)
const serve = () => new Promise((ok) => { const s = createServer(async (req, res) => { const p = new URL(req.url, "http://x").pathname; const f = normalize(join(root, p)); if (!f.startsWith(root + "phone/") && !["icons.js", "style.css", "emerg-bar.css", "emerg-bar.js", "sos/lib/help.js"].some((x) => f === root + x)) { res.writeHead(404); return res.end(); } try { res.writeHead(200, { ...headers, "Content-Type": TYPES[extname(f)] || "application/octet-stream" }); res.end(await readFile(f)); } catch { res.writeHead(404); res.end(); } }); s.listen(0, "127.0.0.1", () => ok(s)); });
const WINCONN = '"State","RemoteAddress","RemotePort","Process"\n"Established","142.250.80.46","443","chrome"\n"Established","142.250.80.47","443","chrome"\n"Listen","0.0.0.0","0","svchost"\n';
const BANNED = /\billegal\b|\bscam(mer)?s?\b|\bfraud\b|violat|\bverified\b/i;
const LINES = "ExampleApp location 34 times in the background\nExampleApp contacted graph.facebook.com 120 times\nExampleApp camera 2 times\n";
// A small picture of the same words, made with Python PIL when it is there (otherwise null: the test draws it in the page).
const pngWithPil = (text) => { try { const d = mkdtempSync(join(tmpdir(), "haq-png-")), f = join(d, "shot.png"); execFileSync("python3", ["-I", "-c", "import sys\nfrom PIL import Image, ImageDraw, ImageFont\nim = Image.new('RGB', (1100, 180), 'white')\nImageDraw.Draw(im).text((20, 50), sys.argv[1], fill='black', font=ImageFont.load_default(size=52))\nim.save(sys.argv[2])", text, f], { stdio: "ignore" }); return readFileSync(f); } catch { return null; } };

for (const width of [390, 1280]) {
  test(`Know your data works end to end at ${width}px`, { skip: !chromium && "Playwright not found" }, async () => {
    const server = await serve(); const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch();
    try {
      const ctx = await browser.newContext({ viewport: { width, height: width < 500 ? 844 : 900 }, acceptDownloads: true });
      const reqs = [], errors = [];
      ctx.on("request", (r) => reqs.push({ url: r.url(), method: r.method() }));
      const page = await opened(await ctx.newPage());
      page.on("console", (m) => m.type() === "error" && errors.push(m.text())); page.on("pageerror", (e) => errors.push(String(e)));
      await page.goto(`${origin}/phone/phone.html`);
      const shot = async (n) => { if (SHOTS) { await mkdir(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, `${n}-${width}.png`), fullPage: true }); } };
      const text = (sel) => page.locator(sel).innerText();

      // before a country: no tabs, no panels, but the tips, the plain words and the questions are there
      assert.equal(await page.locator("#tabs").isHidden(), true); assert.equal(await page.locator("#v-quick").isHidden(), true); assert.equal(await page.locator("#v-build").isHidden(), true);
      assert.ok(await page.locator("#tipsout .tip").count() >= 3); assert.match(await text("#tipsout"), /Anywhere in the world/);
      assert.equal(await page.locator("#v-words details#wordsbox").count(), 1); assert.ok(await page.locator("#faq details").count() >= 3);
      assert.equal(await page.locator("#helper").count(), 0); assert.doesNotMatch(await page.locator("body").innerText(), /sample|made-up/i);
      assert.equal(await page.locator("#reqs").innerText(), "0"); await shot("start");

      // choose India: two tabs appear, quick check is first, the law and the regulator link are shown
      await page.locator("#country").selectOption("IN");
      assert.equal(await page.locator("#tabs").isVisible(), true); assert.equal(await page.locator("#t-quick").getAttribute("aria-selected"), "true"); assert.equal(await page.locator("#v-quick").isVisible(), true);
      assert.match(await text("#t-quick"), /Quick check/); assert.match(await text("#t-build"), /Full check/);
      assert.equal(await page.locator("#v-build").isHidden(), true);
      assert.equal(await page.locator("#bundle").count(), 0, "no law card until something you answered applies"); assert.equal(await page.locator("#quickbundle").isVisible(), false, "no proof bundle before any answer");
      assert.match(await text("#quickcount"), /Question 1 of \d/); assert.equal(await page.locator("#appscheck fieldset:not([hidden])").count(), 1, "one question at a time");
      await quick(page, ["many", "none", "none", "none", "none"]); assert.match(await text("#bundle"), /It applies because of/);
      const law = await text("#bundle"); assert.match(law, /DPDP Act 2023/); assert.match(law, /Data Protection Board of India/);
      assert.match(await page.locator("#bundle a").first().getAttribute("href"), /^https:\/\//);
      // tips now carry the India call-number notes
      const tp = await text("#tipsout"); assert.match(tp, /1600/); assert.match(tp, /140/); assert.match(tp, /1601/);

      // quick check: answers move the score, fixes and the rule appear
      const ap = await text("#appscheck"); assert.match(ap, /out of 100/); assert.match(ap, /Fix these first/); assert.match(await text("#quickmore"), /Go deeper/);
      assert.equal(await page.locator("#bundledlqk").count(), 1, "a real answer gives a proof bundle");
      await page.locator("#appscheck .rule summary").first().click(); assert.match(await page.locator("#appscheck .rule").first().innerText(), /Ask them:/);
      assert.ok(await page.locator("#appscheck .rule a[href^='https://']").count() >= 1, "law link inside the quick rule card");
      await shot("quick");

      // quick -> the letter, which lives inside the build tab; Back returns to the steps
      await page.locator("#quickletter").click();
      assert.equal(await page.locator("#v-build").isVisible(), true); assert.equal(await page.locator("#v-proof").isVisible(), true); assert.equal(await page.locator("#t-build").getAttribute("aria-selected"), "true");
      assert.equal(await page.locator("#backsteps").isVisible(), true);
      const letter = await page.locator("#proofout textarea").inputValue(); assert.match(letter, /advance request/); assert.doesNotMatch(letter, BANNED);
      assert.match(await page.locator("#proofout a.btn").getAttribute("href"), /^mailto:privacy%40zomato\.com\?subject=/);
      const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download simple PDF" }).click()]); assert.equal(dl.suggestedFilename(), "request-letter.pdf");
      await shot("proof");
      await page.locator("#backsteps").click(); assert.equal(await page.locator("#v-proof").isHidden(), true); assert.equal(await page.locator("#quickres").isVisible(), true, "Back returns to the quick result it came from");
      await page.locator("#t-build").click(); assert.ok(await page.locator("#shield").count());
      await page.locator("#t-quick").click(); assert.equal(await page.locator("#v-quick").isVisible(), true); assert.equal(await page.locator("#v-build").isHidden(), true);
      await page.locator("#quickfull").click(); assert.equal(await page.locator("#v-report").isVisible(), true);

      // build: one live page. The device, then the browser check runs by itself
      await page.locator("#v-report .bigtiles").getByText("Android phone").click();
      await page.locator("#sensorlist .sens").first().waitFor({ timeout: 20000 }); assert.equal(await page.locator("#tl").isChecked(), false);
      const r = await text("#v-report");
      for (const w of ["Read only", "Asks you first", "Why it is used", "Privacy score about", "Make it better"]) assert.match(r, new RegExp(w, "i"));
      assert.equal(await page.locator("#sensorlist button").count(), 0, "sensor labels are read-only text, not buttons");
      await page.locator("#shield .rule summary").first().click(); assert.match(await page.locator("#shield .rule").first().innerText(), /Ask them:/);
      assert.ok(await page.locator("#shield .rule a[href^='https://']").count() >= 1, "law link in a law card");
      assert.equal(await page.locator("#datacard select:not(#samplecase)").count(), 0, "no country select inside the data card");
      assert.equal(await page.locator("#goloan").count(), 0, "the lending check shows only when a lending app shows up"); assert.equal(await page.locator("#golive").count(), 1);
      assert.equal(await page.locator("#goterm").count(), 0, "phones get no computer check");

      await page.locator("#proofbundle summary").click();
      // compare with an earlier snapshot file (the person holds the file; Haq keeps nothing)
      await page.locator("#snapfile").setInputFiles({ name: "old.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify({ haq: "know-your-data-snapshot", v: 1, when: "2026-11-01T10:00:00Z", items: [], sensors: [{ id: "gone", label: "Old sensor", state: "read", level: 2 }], rules: [] })) });
      await page.waitForFunction(() => /changes?:/.test(document.getElementById("compareout").innerText) || /Nothing changed/.test(document.getElementById("compareout").innerText));
      assert.match(await text("#compareout"), /Old sensor: in the earlier report/);
      await page.locator("#snapfile").setInputFiles({ name: "bad.json", mimeType: "application/json", buffer: Buffer.from("nope") });
      await page.waitForFunction(() => /not a Know your data snapshot/.test(document.getElementById("compareout").innerText));

      // step 4: a txt, a simple PDF and a picture are each read on this device, then one match runs
      const png = pngWithPil("ExampleApp location 34 times") || Buffer.from(await page.evaluate(() => { const c = document.createElement("canvas"); c.width = 1100; c.height = 180; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 1100, 180); x.fillStyle = "#000"; x.font = "bold 52px Arial, sans-serif"; x.fillText("ExampleApp location 34 times", 20, 110); return c.toDataURL("image/png").split(",")[1]; }), "base64");
      await page.locator("#files").setInputFiles({ name: "screen-time.txt", mimeType: "text/plain", buffer: Buffer.from(LINES) });
      await page.waitForFunction(() => /screen-time\.txt/.test(document.getElementById("datacard").innerText)); assert.match(await text("#datacard"), /\d+ lines read/);
      await page.locator("#files").setInputFiles({ name: "dashboard.pdf", mimeType: "application/pdf", buffer: Buffer.from(makePdf("ExampleApp microphone 7 times\nExampleApp photos 4 times\n"), "latin1") });
      await page.waitForFunction(() => /dashboard\.pdf/.test(document.getElementById("datacard").innerText)); assert.match(await text("#datacard"), /dashboard\.pdf[\s\S]*lines? read/);
      await page.locator("#files").setInputFiles({ name: "shot.png", mimeType: "image/png", buffer: png });
      await page.waitForFunction(() => /shot\.png/.test(document.getElementById("datacard").innerText) && !/Reading the picture/.test(document.getElementById("datacard").innerText), null, { timeout: 90000 });
      assert.match(await text("#datacard"), /Read from the picture/);
      await page.locator("#pastebox").fill("Blinkit Location accessed 34 times in the background\nBlinkit contacted graph.facebook.com 120 times\nBlinkt camera 2 times");
      await page.waitForFunction(() => /Line: Blinkit/.test(document.getElementById("shield").innerText), null, { timeout: 10000 });
      const mc = await text("#shield");
      assert.match(mc, /Privacy score about/); assert.match(mc, /Reported as per your device/); assert.match(mc, /Location appears in your report/); assert.match(mc, /Line: Blinkit/); assert.match(mc, /not usual|usual for this kind of app/i); assert.match(mc, /Why it is used/);
      assert.match(mc, /ExampleApp/); assert.match(mc, /microphone/i);
      assert.equal(await page.locator("#shield select").count(), 0, "no law picker on the cards");
      await page.locator("#shield .rule summary").first().click(); assert.match(await page.locator("#shield .rule").first().innerText(), /Ask them:/);
      assert.ok(await page.locator("#shield .rule a[href^='https://']").count() >= 1, "law link in a law card after a match"); await shot("match");
      // the end: a proof bundle that cites the law, and an email that opens the person's own mail app
      const [bd] = await Promise.all([page.waitForEvent("download"), page.locator("#bundledl").click()]); const bundle = pdfText(await bd.path());
      for (const part of ["PART 1", "PART 2", "PART 3", "PART 4"]) assert.ok(bundle.includes(part), part); assert.match(bundle, /Reported as per your device's data/);
      assert.match(await page.locator("#bundlemail").getAttribute("href"), /^mailto:/);

      // proof pack (step 6): where to send it, a reply is read
      await page.locator("#emailsteps").click(); assert.equal(await page.locator("#v-proof").isVisible(), true); assert.match(await text("#wherecard"), /Where to send it/);
      await page.locator("#replybox").fill("We attached a copy of your data. We keep it for 12 months. Please send a copy of your ID.");
      const rp = await text("#replyout"); assert.match(rp, /questions are mentioned/); assert.match(rp, /not mentioned/); assert.match(rp, /asks for ID/i);
      await page.locator("#followbtn").click(); assert.match(await page.locator("#followout").inputValue(), /Following up/);
      await page.locator("#checkedurl").fill("javascript:alert(1)"); assert.match(await text("#checkedout"), /plain https/); assert.equal(await page.locator("#checkedout a").count(), 0);
      await page.locator("#checkedurl").fill("https://example.com/privacy"); assert.equal(await page.locator("#checkedout a").getAttribute("href"), "https://example.com/privacy");
      await page.locator("#backsteps").click();

      // plain words: always on the page, no country needed
      await page.locator("#t-help").click(); await page.locator("#wordsbox summary").first().click();
      await page.locator("#v-words textarea").first().fill("We share anonymised data with our trusted partners for marketing purposes."); const w = await text("#wordsout");
      assert.match(w, /anonymised/); assert.match(w, /trusted partners/); assert.match(w, /You may ask/); assert.doesNotMatch(w, BANNED); await shot("words");

      // tips: other countries, then a consented update (same-origin GET only, nothing cached)
      await page.locator("#country").selectOption("US"); assert.match(await text("#tipsout"), /Anywhere in the world/);
      await page.locator("#country").selectOption("IN");
      const before = await page.evaluate(() => Number(document.getElementById("reqs").textContent));
      await page.locator("#t-know").click(); await page.locator("#updatebtn").click(); assert.match(await text("#updateask"), /sends nothing about you/i);
      await page.locator("#updateask").getByText("Not now").click(); assert.equal(await page.locator("#updateask").count(), 0);
      await page.locator("#updatebtn").click(); await page.locator("#updateallow").click();
      await page.waitForFunction(() => /Lists updated/.test(document.getElementById("updatemsg")?.innerText || ""), null, { timeout: 8000 });
      assert.match(await text("#updatemsg"), /Held in memory only/);
      const names = await page.evaluate(async () => (await Promise.all((await caches.keys()).map(async (k) => (await (await caches.open(k)).keys()).map((r) => r.url)))).flat());
      assert.ok(!names.some((u) => /lists\.json/.test(u)), "lists.json must not be cached");
      await page.waitForTimeout(1200); assert.equal(await page.evaluate(() => Number(document.getElementById("reqs").textContent)), before, "own-site requests are not counted");

      // all clear (step 7): reached from the top bar; the count is only requests to other sites
      assert.equal(await page.locator("#reqs").innerText(), "0");
      await page.locator("#seelog").click(); assert.equal(await page.locator("#v-clean").isVisible(), true);
      const clean = await text("#v-clean"); assert.match(clean, /Nothing went to any other site/); assert.match(clean, /From other sites: 0/); assert.equal(await page.locator("#backsteps").isVisible(), true);
      page.once("dialog", (d) => d.accept()); await page.getByRole("button", { name: /Erase all Haq data/ }).click();
      await page.waitForFunction(() => /Erased/.test(document.getElementById("toast").textContent)); await shot("clean");

      // Network: only same-origin GETs for the app's own files; nothing else, ever
      for (const r of reqs) { assert.equal(r.method, "GET", r.url); assert.ok(r.url.startsWith(origin + "/phone/") || r.url === origin + "/icons.js" || r.url === origin + "/style.css" || r.url === origin + "/emerg-bar.css" || r.url === origin + "/emerg-bar.js" || r.url === origin + "/sos/lib/help.js" || r.url.startsWith("blob:") || r.url.startsWith("data:"), `unexpected request ${r.url}`); }
      assert.deepEqual(errors, []);
    } finally { await browser.close(); server.close(); }
  });
}

test("the report file from an iPhone is read when added to the evidence step", { skip: !chromium && "Playwright not found" }, async () => {
  const server = await serve(); const origin = `http://127.0.0.1:${server.address().port}`; const browser = await chromium.launch();
  try {
    const page = await opened(await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage()); const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(`${origin}/phone/phone.html`); await page.locator("#country").selectOption("IN"); await page.locator("#t-build").click();
    await page.locator("#v-report .bigtiles").getByText("iPhone or iPad").click(); await page.waitForSelector("#datacard", { timeout: 15000 });
    await page.locator("#files").setInputFiles({ name: "App_Privacy_Report_v4_test.ndjson", mimeType: "application/json", buffer: Buffer.from(sampleReport().replace(/com\.sample\./g, "com.demo.")) });
    await page.waitForFunction(() => /App_Privacy_Report_v4_test/.test(document.getElementById("datacard").innerText));
    await page.waitForFunction(() => /ExampleApp|demo/i.test(document.getElementById("shield").innerText), null, { timeout: 10000 }).catch(() => {});
    assert.match(await page.locator("#shield").innerText(), /Privacy score about/); assert.deepEqual(errors, []);
  } finally { await browser.close(); server.close(); }
});

test("a full run on localhost leaves the request counter at 0", { skip: !chromium && "Playwright not found" }, async () => {
  const server = await serve(); const origin = `http://127.0.0.1:${server.address().port}`; const browser = await chromium.launch();
  try {
    const page = await opened(await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage());
    await page.goto(`${origin}/phone/phone.html`); await page.locator("#country").selectOption("DE");
    await page.locator("#t-build").click(); await page.locator("#v-report .bigtiles").getByText("Android phone").click(); await page.locator("#sensorlist .sens").first().waitFor({ timeout: 20000 });
    await page.locator("#files").setInputFiles({ name: "a.txt", mimeType: "text/plain", buffer: Buffer.from(LINES) }); await page.waitForFunction(() => /Line:/.test(document.getElementById("shield").innerText), null, { timeout: 10000 });
    await page.locator("#seelog").click(); await page.waitForTimeout(1500);
    assert.equal(await page.locator("#reqs").innerText(), "0"); assert.match(await page.locator("#v-clean").innerText(), /Nothing went to any other site/);
  } finally { await browser.close(); server.close(); }
});
