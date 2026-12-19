// Browser test for the interactive parts of the build flow: live view, the three questions, the lending-app bar, the deeper check on a Mac,
// the ledger, and the one-tap report. Every screen is reached from the country choice and the 7 steps; the only sample data is the made-up set behind the Try a sample run button.
import { test } from "node:test";
import { opened, quick } from "./open.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { sampleReport, SAMPLE_LSOF } from "./fixtures.mjs";
const require = createRequire(import.meta.url);
let chromium; for (const p of [process.env.PLAYWRIGHT, "playwright", "/opt/npm-tools/node_modules/playwright"].filter(Boolean)) { try { ({ chromium } = require(p)); break; } catch {} }
const root = fileURLToPath(new URL("../../app/", import.meta.url)); const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css" };
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15";
const csp = (await readFile(join(root, "_headers"), "utf8")).split("/phone/*")[1].match(/Content-Security-Policy: (.*)/)[1]; // the rule for the Know your data page
const serve = () => new Promise((ok) => { const s = createServer(async (req, res) => { const p = new URL(req.url, "http://x").pathname; try { const f = normalize(join(root, p)); res.writeHead(200, { "content-type": TYPES[extname(f)] || "text/plain", "content-security-policy": csp.replace("connect-src 'self' https://libretranslate.com", "connect-src 'self'") }); res.end(await readFile(f)); } catch { res.writeHead(404); res.end(); } }).listen(0, "127.0.0.1", () => ok(s)); });

// open a fresh page on this server, choose India, and walk the guided steps to the evidence step (or stop before the one tap)
async function open(b, origin, { ua, tile, version, tap = true } = {}) {
  const page = await opened(await (await b.newContext({ viewport: { width: 390, height: 844 }, userAgent: ua })).newPage()); const errs = [], posts = [];
  page.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); }); page.on("pageerror", (e) => errs.push(e.message)); page.on("request", (r) => { if (r.method() !== "GET") posts.push(r.url()); });
  await page.goto(origin + "/phone/phone.html"); await page.locator("#country").selectOption("IN"); await page.locator("#t-build").click();
  await page.locator("#v-report .bigtiles .devtile", { hasText: tile }).click();
  if (tap) { await page.locator("#sensorlist .sens").first().waitFor({ timeout: 20000 }); await page.waitForSelector("#datacard", { timeout: 15000 }); }
  return { page, errs, posts };
}

test("interactive: live view runs by itself, three questions open, the lending bar moves", async (t) => {
  if (!chromium) return t.skip("no playwright");
  const s = await serve(), origin = `http://127.0.0.1:${s.address().port}`, b = await chromium.launch();
  try {
    const { page, errs, posts } = await open(b, origin, { tile: "Android phone", version: "Android 13 or 14", tap: false });
    // 1. a live scan starts without any tap, then can be run again; Back returns to the steps
    await page.locator("#golive").click(); assert.equal(await page.locator("#v-live").isVisible(), true); assert.equal(await page.locator("#backsteps").isVisible(), true);
    await page.waitForFunction(() => /Done\. \d+ things read/.test(document.getElementById("v-live").innerText), null, { timeout: 8000 });
    assert.match(await page.locator(".livebar").first().innerText(), /Live\. Last scan/);
    await page.locator("#scanbtn").click(); await page.waitForFunction(() => /Done\. \d+ things read/.test(document.getElementById("v-live").innerText));
    // 2. the three questions each answer something
    await page.getByRole("button", { name: /1\. Where is my data/ }).click(); assert.match(await page.locator("#v-live .q3").innerText(), /nowhere/i);
    await page.getByRole("button", { name: /2\. What is taken/ }).click(); assert.match(await page.locator("#v-live .q3").innerText(), /By whom/);
    await page.getByRole("button", { name: /Show what a tracker would write/ }).click(); assert.match(await page.locator("#v-live").innerText(), /If a tracker wrote a note/);
    await page.getByRole("button", { name: /3\. Can I legally ask/ }).click(); assert.match(await page.locator("#v-live .q3").innerText(), /Yes\. You can ask/);
    assert.ok(await page.locator("#v-live .q3 a[href^='https://']").count() >= 1, "law link in the legal answer");
    await page.locator("#backsteps").click(); assert.equal(await page.locator("#v-live").isHidden(), true);
    // screenshot guide: general steps, and the known path for each picked app; patterns across several apps
    assert.match(await page.locator("#shothow").innerText(), /In general, for any app/); assert.match(await page.locator("#shotapps").innerText(), /Pick your apps/);
    await page.locator("#pastebox").fill("Blinkit location 80 times\nBlinkit contacts 3 times\nBlinkit photos 2 times\nZomato location 5 times");
    await page.locator("#patterns li").first().waitFor({ timeout: 8000 }); const pt = await page.locator("#patterns").innerText(); assert.match(pt, /Patterns across your/); assert.match(pt, /Blinkit/);
    // sample run: one tap loads made-up data and everything follows live; the bundle says it is a sample
    await page.locator("#samplerun").click(); await page.locator("#patterns li").first().waitFor({ timeout: 8000 });
    assert.match(await page.locator("#patterns").innerText(), /Blinkit has contacts and photos/); assert.match(await page.locator("#tracking").innerText(), /out of 100/); assert.equal(await page.locator("#goloan").count(), 0);
    assert.match(await page.locator("#pastebox").inputValue(), /Sample, made-up data/); assert.match(await page.locator("#sampleguide").innerText(), /This is a sample/);
    for (const c of ["loan", "social", "pay", "cab", "food"]) { await page.locator("#samplecase").selectOption(c); await page.locator("#samplerun").click(); await page.locator("#sampleguide").waitFor({ timeout: 8000 }); await page.locator("#patterns li").first().waitFor({ timeout: 8000 });
      assert.match(await page.locator("#tracking").innerText(), /out of 100/); assert.match(await page.locator("#shieldnum").innerText(), /^\d+$/); if (c === "loan") await page.locator("#goloan").waitFor({ timeout: 8000 }); }
    await page.locator("#pastebox").fill(""); 
    // 3. lending app: the check shows only when a lending app shows up, and its bar updates on every tap
    await page.waitForSelector("#datacard", { timeout: 15000 }); await page.locator("#goloan").waitFor({ state: "detached", timeout: 8000 }); assert.equal(await page.locator("#goloan").count(), 0);
    await page.locator("#pastebox").fill("KreditBee loan app contacts 12 times"); await page.locator("#goloan").waitFor({ timeout: 8000 });
    await page.locator("#goloan").click(); assert.equal(await page.locator("#v-loan").isVisible(), true); assert.match(await page.locator("#loanbar").innerText(), /Tap an answer/);
    await page.getByText("A link, message, ad or website").click(); assert.match(await page.locator("#loanbar").innerText(), /1 of 5 answered/);
    await page.locator('input[name="loan-directory"][value="notfound"]').check(); await page.getByLabel("My contacts").check(); await page.getByLabel(/Someone is pressuring/).check();
    const loan = await page.locator("#v-loan").innerText(); assert.match(loan, /red flags? found/); assert.match(loan, /differs from this published rule/); assert.match(loan, /If this is happening now/); assert.match(loan, /1930/);
    await page.locator("#t-build").click(); assert.equal(await page.locator("#v-loan").isHidden(), true);
    assert.equal(posts.length, 0); assert.deepEqual(errs, []);
  } finally { await b.close(); s.close(); }
});

test("interactive: the deeper check on a Mac takes pasted output and explains ports in plain words", async (t) => {
  if (!chromium) return t.skip("no playwright");
  const s = await serve(), origin = `http://127.0.0.1:${s.address().port}`, b = await chromium.launch();
  try {
    const { page, errs, posts } = await open(b, origin, { ua: MAC, tile: "Mac" });
    await page.locator("#goterm").click(); assert.equal(await page.locator("#v-term").isVisible(), true);
    await page.getByRole("button", { name: "It is open" }).click();
    await page.getByRole("button", { name: /1\. Copy the command/ }).click(); await page.getByRole("button", { name: /Next: paste the result/ }).click();
    assert.match(await page.locator("#termstatus").innerText(), /Waiting/);
    await page.locator("#v-term textarea").fill("lsof -i -nP"); await page.waitForFunction(() => /That is the command/.test(document.getElementById("termstatus").textContent));
    await page.locator("#v-term textarea").fill(SAMPLE_LSOF); await page.waitForFunction(() => /Got it/.test(document.getElementById("termstatus").textContent));
    const out = await page.locator("#termout").innerText(); assert.match(out, /In plain words/i); assert.match(out, /What to do/); assert.match(out, /What this means|Tap a program/); assert.match(await page.locator("#termout").textContent(), /harbour/i);
    await page.locator("#termout details.card summary", { hasText: "Safari" }).click(); assert.match(await page.locator("#termout").innerText(), /door 443 \(locked web door\)/); assert.match(await page.locator("#termout").innerText(), /door 80 \(unlocked web door\)/);
    await page.getByRole("button", { name: /Worth a look/ }).click(); assert.equal(await page.locator("#termout details.card").count(), 1);
    await page.locator("#backsteps").click(); assert.equal(await page.locator("#v-term").isHidden(), true);
    assert.equal(posts.length, 0); assert.deepEqual(errs, []);
  } finally { await b.close(); s.close(); }
});

test("interactive: an iPhone report added in step 4 fills the ledger: who, what, when, where it might go, what to ask", async (t) => {
  if (!chromium) return t.skip("no playwright");
  const s = await serve(), origin = `http://127.0.0.1:${s.address().port}`, b = await chromium.launch();
  try {
    const { page, errs, posts } = await open(b, origin, { tile: "iPhone or iPad", version: "15.2 or newer" });
    await page.getByRole("button", { name: "Add my App Privacy Report" }).click();
    await page.locator("#rfile").setInputFiles({ name: "App_Privacy_Report_v4_test.ndjson", mimeType: "application/json", buffer: Buffer.from(sampleReport().replace(/com\.sample\./g, "com.demo.")) });
    await page.waitForSelector("#results", { state: "attached" }); await page.waitForFunction(() => /Report read|apps/.test(document.getElementById("results").innerText) && /com\.demo\./.test(document.getElementById("results").innerText + document.getElementById("patterns")?.innerText), null, { timeout: 10000 }).catch(() => {});
    await page.locator("#backsteps").click(); await page.locator("#goledger").click(); await page.waitForSelector("#v-ledger .ledger");
    const led = await page.locator("#v-ledger").innerText(); assert.doesNotMatch(led, /Made-up/); assert.match(led, /used your/); assert.match(led, /Where it might go/); assert.match(led, /Haq can see who this app talked to, not what it sent/); assert.match(led, /You can ask/); assert.match(led, /com\.demo\./);
    await page.getByRole("button", { name: /At night/ }).click(); assert.ok(await page.locator("#v-ledger .ledger").count() >= 1);
    await page.locator("#v-ledger .ledger").first().locator("summary", { hasText: /Which law/ }).first().click(); assert.match(await page.locator("#v-ledger .ledger").first().innerText(), /Ask them:/);
    assert.equal(posts.length, 0); assert.deepEqual(errs, []);
  } finally { await b.close(); s.close(); }
});

test("one tap: a single button builds the report with rules, sensors, a log and a clear button", async (t) => {
  if (!chromium) return t.skip("no playwright");
  const s = await serve(), origin = `http://127.0.0.1:${s.address().port}`, b = await chromium.launch();
  try {
    const { page, errs, posts } = await open(b, origin, { tile: "Android phone", version: "Android 13 or 14", tap: false });
    assert.equal(await page.locator("#tl").isChecked(), false); assert.equal(await page.locator("#tc").isChecked(), false);
    await page.locator("#sensorlist .sens").first().waitFor({ timeout: 20000 });
    const r = await page.locator("#v-report").innerText();
    for (const w of ["Read only", "Asks you first", "Privacy score about", "Make it better"]) assert.match(r, new RegExp(w, "i"));
    await page.locator("#shield .rule summary").first().click(); assert.match(await page.locator("#shield .rule").first().innerText(), /Digital Personal Data Protection|DPDP|Section/);
    // clear: the page starts again
    await page.locator("#proofbundle summary").click(); page.once("dialog", (d) => d.accept()); await page.locator("#clearcheck").click();
    await page.waitForFunction(() => /Cleared/.test(document.getElementById("toast").textContent));
    assert.equal(posts.length, 0); assert.deepEqual(errs, []);
  } finally { await b.close(); s.close(); }
});

test("header, sign out, copyright and the welcome screen", async (t) => {
  if (!chromium) return t.skip("no playwright");
  const s = await serve(), origin = `http://127.0.0.1:${s.address().port}`, b = await chromium.launch();
  try {
    const page = await opened(await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage()); const errs = []; page.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); }); page.on("pageerror", (e) => errs.push(e.message));
    await page.goto(origin + "/phone/phone.html");
    assert.equal(await page.locator("#welcome").count(), 1); assert.match(await page.locator("#welcome").innerText(), /Know your data/);
    await page.locator("#country").selectOption("IN"); // the welcome screen never blocks a tap
    assert.equal(await page.locator("#signout").count(), 0); assert.match(await page.locator(".copy").innerText(), /© 2026 Abhisek Goswami\. All rights reserved/);
    await page.locator("#welcome").waitFor({ state: "detached", timeout: 6000 });
    await page.reload(); await page.locator("#welcomeskip").click(); assert.equal(await page.locator("#welcome").count(), 0);
    assert.deepEqual(errs, []);
  } finally { await b.close(); s.close(); }
});

test("starts with no country, shows nothing without data, then dashboards, stages, datasets, light and dark", async (t) => {
  if (!chromium) return t.skip("no playwright");
  const s = await serve(), origin = `http://127.0.0.1:${s.address().port}`, b = await chromium.launch();
  try {
    const page = await opened(await (await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme: "dark" })).newPage()); const errs = []; page.on("pageerror", (e) => errs.push(e.message));
    await page.goto(origin + "/phone/phone.html");
    assert.equal(await page.locator("#country").inputValue(), ""); assert.equal(await page.locator("#tabs").isHidden(), true);
    for (const id of ["#tipsdash", "#v-words", "#faq"]) assert.equal(await page.locator(id).isHidden(), true, id);
    // the system is dark, Haq's default is light: no data-theme until the person picks dark
    assert.equal(await page.evaluate(() => document.documentElement.getAttribute("data-theme")), null);
    await page.locator("#theme-toggle").click(); assert.equal(await page.evaluate(() => document.documentElement.getAttribute("data-theme")), "dark");
    assert.equal(await page.evaluate(() => localStorage.getItem("haq.theme")), "dark");
    await page.locator("#theme-toggle").click(); assert.equal(await page.evaluate(() => document.documentElement.getAttribute("data-theme")), null);
    await page.locator("#country").selectOption("IN"); await page.locator("#t-build").click();
    await page.locator("#samplerun").click(); await page.locator("#dash1").waitFor({ timeout: 8000 });
    await page.locator("#stages").waitFor({ state: "attached", timeout: 8000 }); // the match strip appears once the sample has matched something
    for (const id of ["#dash2", "#stages", "#datasets", "#lawscard"]) assert.equal(await page.locator(id).count(), 1, id);
    assert.equal(await page.locator("#lawscard").evaluate((e) => e.tagName), "DETAILS");
    await page.locator("#dash1 .tile").first().click(); assert.match(await page.locator("#stages").innerText(), /Exact words[\s\S]*Close spellings[\s\S]*Final result/);
    assert.match(await page.locator("#livevals").innerText(), /Time zone/); await page.locator("#golive").click(); await page.getByText("Why these buttons?").waitFor({ timeout: 8000 });
    assert.equal(await page.locator("#feedback textarea").count(), 0); assert.equal(await page.locator("#fbtracker").getAttribute("href"), "https://feedback.abhisek-goswami.com/?product=know");
    assert.deepEqual(errs, []);
  } finally { await b.close(); s.close(); }
});

test("device choice is marked, nothing slides sideways, timelines have no arrows, Refresh and Clear all data sit at the end", async (t) => {
  if (!chromium) return t.skip("no playwright");
  const s = await serve(), origin = `http://127.0.0.1:${s.address().port}`, b = await chromium.launch();
  try {
    for (const [w, h] of [[360, 740], [390, 844], [412, 915], [768, 1024], [1024, 768], [1440, 900]]) {
      const page = await opened(await (await b.newContext({ viewport: { width: w, height: h } })).newPage()); const errs = []; page.on("pageerror", (e) => errs.push(e.message));
      await page.goto(origin + "/phone/phone.html"); await page.locator("#country").selectOption("DE"); await page.locator("#t-build").click();
      await page.locator("#v-report .bigtiles .devtile").nth(2).click();
      const on = page.locator("#v-report .devtile[aria-pressed=true]"); assert.equal(await on.count(), 1, `one device marked at ${w}`);
      assert.equal(await on.locator(".dtick").evaluate((e) => getComputedStyle(e).opacity), "1", `tick visible at ${w}`);
      await page.locator("#v-report .bigtiles .devtile").first().click(); assert.match(await page.locator("#v-report .devtile[aria-pressed=true]").innerText(), /iPhone/);
      await page.locator("#samplerun").click(); await page.locator("#dash1").waitFor({ timeout: 8000 });
      const m = await page.evaluate(() => { const r = document.getElementById("tabs").getBoundingClientRect(); return { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, l: r.left, r: r.right }; });
      assert.ok(m.sw <= m.cw, `no sideways scroll at ${w}: ${m.sw} > ${m.cw}`);
      if (w > 720) assert.ok(Math.abs(m.l - (m.cw - m.r)) < 2, `tab bar centred at ${w}: ${m.l} vs ${m.cw - m.r}`);
      for (const li of await page.locator(".mapflow li").all()) assert.doesNotMatch(await li.evaluate((e) => getComputedStyle(e, "::before").content), /→/);
      assert.doesNotMatch(await page.locator("#v-report").innerText(), /→|⟶|➔/);
      await page.close(); assert.deepEqual(errs, []);
    }
    // end of page: Refresh and Clear all data
    const page = await opened(await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage()); const errs = [];
    page.on("pageerror", (e) => errs.push(e.message)); page.on("dialog", (d) => d.accept());
    await page.goto(origin + "/phone/phone.html"); await page.locator("#country").selectOption("IN"); await page.locator("#t-build").click();
    await page.locator("#samplerun").click(); await page.locator("#dash1").waitFor({ timeout: 8000 });
    await page.locator("#t-help").click(); assert.equal(await page.locator("#resetcard").isVisible(), true);
    const order = await page.evaluate(() => { const a = document.getElementById("resetsec"), f = document.getElementById("feedback"); return !!(f.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING); });
    assert.equal(order, true, "reset comes after the feedback link, at the end");
    await page.evaluate(() => localStorage.setItem("haq-phone-last", "x"));
    await Promise.all([page.waitForNavigation(), page.locator("#cleardata").click()]);
    await page.waitForLoadState("load");
    assert.equal(await page.evaluate(() => localStorage.getItem("haq-phone-last")), null); assert.equal(await page.locator("#country").inputValue(), ""); assert.equal(await page.locator("#dash1").count(), 0);
    await Promise.all([page.waitForNavigation(), page.locator("#country").selectOption("IN").then(() => page.locator("#t-help").click()).then(() => page.locator("#refreshpage").click())]);
    assert.deepEqual(errs, []);
  } finally { await b.close(); s.close(); }
});
