// Real OCR in a real browser, served with the real headers. Checks: it reads a picture on this device, it makes only
// same-origin GET requests under /phone/ and no POST, and with the strict rule (no WebAssembly) it fails politely.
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
const root = fileURLToPath(new URL("../../app/", import.meta.url));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".gz": "application/gzip" };
const raw = await readFile(join(root, "_headers"), "utf8");
const hdrs = (block) => Object.fromEntries(block.split("\n").filter((l) => /^ {2}[A-Za-z-]+: /.test(l)).map((l) => { const i = l.indexOf(":"); return [l.slice(0, i).trim().toLowerCase(), l.slice(i + 1).trim()]; }));
const base = hdrs(raw.split("\n\n")[0]); delete base["strict-transport-security"];
const phoneCsp = raw.split("/phone/*")[1].match(/Content-Security-Policy: (.*)/)[1].replace("connect-src 'self' https://libretranslate.com", "connect-src 'self'");
const strictCsp = base["content-security-policy"].replace("connect-src 'self' https://libretranslate.com", "connect-src 'self'");
const serve = (cspValue, seen) => new Promise((ok) => { const s = createServer(async (req, res) => { const p = new URL(req.url, "http://x").pathname; seen?.push({ m: req.method, p }); try { const f = normalize(join(root, p)); res.writeHead(200, { ...base, "content-type": TYPES[extname(f)] || "text/plain", "content-security-policy": cspValue }); res.end(await readFile(f)); } catch { res.writeHead(404); res.end(); } }).listen(0, "127.0.0.1", () => ok(s)); });


test("OCR reads a picture on this device with the page's real headers, and only touches this site", async (t) => {
  if (!chromium) return t.skip("no playwright");
  const seen = [], s = await serve(phoneCsp, seen), origin = `http://127.0.0.1:${s.address().port}`, b = await chromium.launch();
  try {
    const page = await opened(await (await b.newContext()).newPage()); const posts = [], other = [];
    page.on("request", (r) => { if (r.method() !== "GET") posts.push(r.method() + " " + r.url()); if (!r.url().startsWith(origin) && !r.url().startsWith("blob:") && !r.url().startsWith("data:")) other.push(r.url()); });
    await page.goto(origin + "/phone/phone.html");
    const out = await page.evaluate(async () => { const { ocrImage, ocrClose } = await import("/phone/lib/ocr.js"); const c = document.createElement("canvas"); c.width = 900; c.height = 200; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 900, 200); x.fillStyle = "#000"; x.font = "bold 54px Arial, Helvetica, sans-serif"; x.fillText("SampleChat location 34 times", 30, 120); const blob = await new Promise((r) => c.toBlob(r, "image/png")); let r; try { r = await ocrImage(blob, { timeoutMs: 80000 }); } catch (e) { r = { text: "", err: e.code + ": " + e.detail }; } await ocrClose(); return r; });
    assert.equal(out.err, undefined, out.err);
    assert.match(out.text.toLowerCase(), /location/); assert.match(out.text, /34/);
    assert.deepEqual(posts, []); assert.deepEqual(other, []);
    assert.ok(seen.every((x) => x.m === "GET" && (x.p.startsWith("/phone/") || x.p === "/icons.js" || ["/style.css", "/emerg-bar.css", "/emerg-bar.js", "/sos/lib/help.js"].includes(x.p))), JSON.stringify(seen.filter((x) => !(x.m === "GET" && (x.p.startsWith("/phone/") || x.p === "/icons.js" || ["/style.css", "/emerg-bar.css", "/emerg-bar.js", "/sos/lib/help.js"].includes(x.p))))));
    assert.ok(seen.some((x) => x.p.endsWith("eng.traineddata.gz")));
  } finally { await b.close(); s.close(); }
});

test("with the strict rule (no WebAssembly) OCR is blocked and says so, and nothing hangs", async (t) => {
  if (!chromium) return t.skip("no playwright");
  const s = await serve(strictCsp), origin = `http://127.0.0.1:${s.address().port}`, b = await chromium.launch();
  try {
    const page = await opened(await (await b.newContext()).newPage()); await page.goto(origin + "/phone/phone.html");
    const out = await page.evaluate(async () => { const { ocrImage } = await import("/phone/lib/ocr.js"); const blob = new Blob([new Uint8Array(100)], { type: "image/png" }); try { await ocrImage(blob, { timeoutMs: 20000 }); return { ok: true }; } catch (e) { return { code: e.code, plain: e.plain }; } });
    assert.ok(!out.ok); assert.match(out.code, /blocked|slow/); assert.match(out.plain, /Paste the text/);
  } finally { await b.close(); s.close(); }
});

test("the page: a picture of a notice is read on this device, and the switch turns reading off", async (t) => {
  if (!chromium) return t.skip("no playwright");
  const seen = [], s = await serve(phoneCsp, seen), origin = `http://127.0.0.1:${s.address().port}`, b = await chromium.launch();
  try {
    const page = await opened(await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage()); const posts = [], other = [], errs = [];
    page.on("request", (r) => { if (r.method() !== "GET") posts.push(r.url()); if (!r.url().startsWith(origin) && !r.url().startsWith("blob:") && !r.url().startsWith("data:")) other.push(r.url()); }); page.on("pageerror", (e) => errs.push(e.message));
    await page.goto(origin + "/phone/phone.html"); await page.locator("#country").selectOption("IN");
    const png = Buffer.from(await page.evaluate(async () => { const c = document.createElement("canvas"); c.width = 1000; c.height = 160; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 1000, 160); x.fillStyle = "#000"; x.font = "bold 46px Arial, Helvetica, sans-serif"; x.fillText("We share data with trusted partners", 20, 100); return (c.toDataURL("image/png")).split(",")[1]; }), "base64");
    // plain words (always on the page, no country needed)
    await page.locator("#t-help").click(); await page.locator("#wordsbox summary").first().click();
    await page.locator("#noticefile").setInputFiles({ name: "notice.png", mimeType: "image/png", buffer: png });
    await page.waitForFunction(() => /trusted partners/i.test(document.getElementById("wordsout").innerText), null, { timeout: 90000 });
    // evidence step: a screenshot added to the data card is read and shown with its words
    await page.locator("#t-build").click(); await page.locator("#v-report .bigtiles .devtile", { hasText: "Android phone" }).click(); await page.waitForSelector("#datacard", { timeout: 15000 });
    const shot = Buffer.from(await page.evaluate(async () => { const c = document.createElement("canvas"); c.width = 1000; c.height = 160; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 1000, 160); x.fillStyle = "#000"; x.font = "bold 46px Arial, Helvetica, sans-serif"; x.fillText("ExampleApp location 34 times", 20, 100); return (c.toDataURL("image/png")).split(",")[1]; }), "base64");
    await page.locator("#files").setInputFiles({ name: "shot.png", mimeType: "image/png", buffer: shot });
    await page.waitForFunction(() => /Read from the picture/.test(document.getElementById("datacard").innerText), null, { timeout: 90000 });
    await page.waitForFunction(() => /Location appears in your report/.test(document.getElementById("shield").innerText), null, { timeout: 10000 });
    // switch off: the next picture is not read and nothing loads
    await page.locator("#t-help").click(); await page.locator("#wordsbox").scrollIntoViewIfNeeded(); // the words box has its own switch, under Help
    await page.locator("#wordsbox #ocrswitch").uncheck(); await page.locator("#noticefile").setInputFiles({ name: "notice.png", mimeType: "image/png", buffer: png });
    await page.waitForFunction(() => /switched off/.test(document.body.innerText));
    assert.equal(await page.locator("#v-words textarea").first().inputValue(), "");
    assert.equal(await page.evaluate(() => localStorage.getItem("haq-phone-ocr")), "0");
    assert.deepEqual(posts, []); assert.deepEqual(other, []); assert.deepEqual(errs, []);
    assert.ok(seen.every((x) => x.m === "GET" && (x.p.startsWith("/phone/") || x.p === "/icons.js" || ["/style.css", "/emerg-bar.css", "/emerg-bar.js", "/sos/lib/help.js"].includes(x.p))), JSON.stringify(seen.filter((x) => !(x.m === "GET" && (x.p.startsWith("/phone/") || x.p === "/icons.js" || ["/style.css", "/emerg-bar.css", "/emerg-bar.js", "/sos/lib/help.js"].includes(x.p))))));
    assert.equal(await page.locator("#reqs").innerText(), "0");
  } finally { await b.close(); s.close(); }
});

test("two pictures added one after the other are both read, and the laws card appears", async (t) => {
  if (!chromium) return t.skip("no playwright");
  const s = await serve(phoneCsp, []), origin = `http://127.0.0.1:${s.address().port}`, b = await chromium.launch();
  try {
    const page = await opened(await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage()); const errs = []; page.on("pageerror", (e) => errs.push(e.message));
    await page.goto(origin + "/phone/phone.html"); await page.locator("#country").selectOption("IN"); await page.locator("#t-build").click(); await page.locator("#v-report .bigtiles .devtile", { hasText: "Android" }).click(); await page.waitForSelector("#datacard");
    const png = async (text) => Buffer.from(await page.evaluate(async (tx) => { const c = document.createElement("canvas"); c.width = 1000; c.height = 160; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 1000, 160); x.fillStyle = "#000"; x.font = "56px sans-serif"; x.fillText(tx, 30, 100); return (await new Promise((r) => c.toBlob(r, "image/png")).then((bl) => bl.arrayBuffer())) && Array.from(new Uint8Array(await (await new Promise((r) => c.toBlob(r, "image/png"))).arrayBuffer())); }, text));
    await page.locator("#files").setInputFiles({ name: "one.png", mimeType: "image/png", buffer: await png("Blinkit location 34 times") });
    await page.waitForFunction(() => /location/i.test(document.querySelector("textarea.readtext")?.value || ""), null, { timeout: 100000 });
    await page.locator("#files").setInputFiles({ name: "two.png", mimeType: "image/png", buffer: await png("Zomato camera 2 times") });
    await page.waitForFunction(() => /camera/i.test(document.querySelectorAll("textarea.readtext")[1]?.value || ""), null, { timeout: 100000 });
    await page.locator("#lawscard li").first().waitFor({ timeout: 8000 }); assert.match(await page.locator("#lawscard").innerText(), /Laws that may apply[\s\S]*DPDP/);
    assert.deepEqual(errs, []);
  } finally { await b.close(); s.close(); }
});
