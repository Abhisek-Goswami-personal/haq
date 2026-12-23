// Search, in a real browser against the built site (run `npm run build` first). No test called search() before,
// which is how wrong results reached the live site twice. Each query below came from a team check or a user report.
// Run: node tests/test_search.mjs
import assert from "node:assert/strict";
import http from "node:http";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT || "/opt/npm-tools/node_modules/playwright");
const root = new URL("../dist/", import.meta.url).pathname;
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml" };
const server = http.createServer(async (req, res) => {
  const p = normalize(decodeURIComponent(req.url.split("?")[0])).replace(/^(\.\.[/\\])+/, "");
  try { const f = await readFile(join(root, p === "/" ? "index.html" : p)); res.writeHead(200, { "content-type": types[extname(p)] || "application/octet-stream" }); res.end(f); }
  catch { res.writeHead(404); res.end(); }
}).listen(0, "127.0.0.1");
await new Promise((r) => server.once("listening", r));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, timezoneId: "Asia/Kolkata" }); // India's numbers show only in India
const errors = []; page.on("pageerror", (e) => { if (!/ViewTransition|Transition was skipped/.test(String(e))) errors.push(String(e)); }); // the browser drops a page animation when a test leaves the page quickly
await page.goto(`http://127.0.0.1:${server.address().port}/scam.html`);
const results = async (q) => {
  await page.evaluate(async (q) => { const m = await import("./search.js"); await m.openSearch(q); }, q);
  await page.waitForFunction(() => !document.querySelector("#srch-out .srch-empty")?.textContent.includes("…"));
  await page.waitForTimeout(150);
  const t = await page.evaluate(() => document.querySelector("#srch-out").innerText.replace(/\s+/g, " "));
  await page.evaluate(() => document.querySelector("dialog.srch")?.close());
  return t;
};
const cases = [
  ["i got scammed", [/Report a scam/], []],
  ["apk", [/Report a scam/], []],
  ["installed an app from a link", [/Report a scam/], []],
  ["help for my elderly mother", [/Find government schemes/], []],
  ["on m'a volé de l'argent", [/1930|Report a scam/], []],
  ["payments", [/1930|Report a scam/], []],
  ["digital arrest", [/Report a scam/], [/POCSO/]],
  ["a man hit me", [], [/POCSO/, /\b181\b/]],
  ["man assault", [], [/POCSO/]],
  ["eating", [], [/Cheating/]],
  ["section 66", [/IT Act 66/], []],
  ["gdpr", [/GDPR/], []],
  ["cab driver harassed me", [/Report/], []],
  ["ich wurde betrogen", [/Report a scam/], [/AIS-189/]],
  ["বয়স্ক মায়ের জন্য ভাতা", [/Find government schemes/], []],
  ["rente für meine mutter", [/Find government schemes/], []],
  // 20 Dec: what a scared person types, in their own words.
  ["पैसे कट गए", [/1930/], []],
  ["টাকা কেটে নিয়েছে প্রতারক", [/1930/], []],
  ["someone took money from my account", [/1930/], []],
  ["ক্যাব চালক আমাকে হয়রানি করেছে", [/Report abuse or harassment/], []],
  ["ऑटो वाले ने छेड़छाड़ की", [/Report abuse or harassment/], []],
  ["ডেটা ফাঁস হয়েছে", [/data breach/], []],
  // 20 Dec evening team check: panicked words that landed on foreign laws or nothing.
  ["कोई पीछा कर रहा है", [/SOS/], [/Cybersecurity Act/]],
  ["Ich werde verfolgt", [/SOS/], [/COPPA/]],
  ["কেউ আমার পিছু নিচ্ছে", [/SOS/], []],
  ["ڈیجیٹل اریسٹ", [/Report a scam/], []],
  ["میرے اکاؤنٹ سے پیسے کٹ گئے", [/1930/], []],
  ["বিকাশে টাকা চলে গেছে", [/1930/], []],
  ["ভিডিও কলে পুলিশ", [/Report a scam/], []],
  ["लोन ऐप धमकी", [/Report a scam/], []],
  ["एपीके फाइल", [/Report a scam/], []],
  // A hacked account is not always lost money: the 1930 call must not be the first row (Enter would dial it).
  ["my account was hacked", [/Report a scam/], [/1930[\s\S]*Report a scam/, /Find government schemes/]],
  ["मेरा खाता हैक हो गया", [/Report a scam/], [/1930[\s\S]*Report a scam/, /Find government schemes/]],
  ["আমার অ্যাকাউন্ট হ্যাক হয়েছে", [/Report a scam/], [/1930[\s\S]*Report a scam/, /Find government schemes/]],
  // 21 Dec team check (F3): panic phrases in Marathi, Telugu, Tamil, Spanish and French, and the I4C Boss Scam.
  ["कोणीतरी माझा पाठलाग करत आहे", [/SOS/], []],
  ["నా డబ్బులు పోయాయి", [/1930/], []],
  ["వెంబడిస్తున్నారు", [/SOS/], []],
  ["என் பணம் போய்விட்டது", [/1930/], []],
  ["பின்தொடர்கிறார்கள்", [/SOS/], []],
  ["me robaron dinero de mi cuenta", [/1930/], []],
  ["me están siguiendo", [/SOS/], []],
  ["on me suit", [/SOS/], []],
  ["my whatsapp account taken over", [/Report a scam/], []],
  ["boss asked me to transfer money", [/Report a scam/], []],
  ["statement of account zip", [/Report a scam/], []],
  ["बॉस ने पैसे भेजने को कहा", [/Report a scam/], []],
];
let n = 0;
for (const [q, must, mustNot] of cases) {
  const t = await results(q);
  for (const re of must) assert.match(t, re, `"${q}" should show ${re}; got: ${t.slice(0, 160)}`);
  for (const re of mustNot) assert.doesNotMatch(t, re, `"${q}" should not show ${re}; got: ${t.slice(0, 200)}`);
  n++;
}
// Nothing fits at all: three clear choices, none marked as the main one (Haq cannot tell which fits).
await page.evaluate(async () => { const m = await import("./search.js"); await m.openSearch("qwzx vbnm"); }); await page.waitForTimeout(600);
const pick = await page.evaluate(() => ({ links: [...document.querySelectorAll("#srch-out .srch-pick a")].filter((a) => !a.href.includes("sos/")).map((a) => a.getAttribute("href")), primary: document.querySelectorAll("#srch-out .btn.primary").length }));
// The Report button carries the typed words after the # so Report can show the laws they point to.
assert.deepEqual(pick.links.map((h) => h.split("#")[0]), ["report.html", "scam.html", "benefits.html"]); assert.match(pick.links[0], /^report\.html#said=./); assert.equal(pick.primary, 0);
assert.ok(await page.evaluate(() => !!document.querySelector('#srch-out .srch-pick a[href="sos/sos.html"]')), "Nothing found still offers Intelligent SOS");
// The typed words go only with the Report results, not with "File an FIR" (a scam search must not land in the harassment Report with its words).
await page.evaluate(async () => { const m = await import("./search.js"); await m.openSearch("digital arrest"); }); await page.waitForTimeout(600);
const fir = await page.evaluate(() => [...document.querySelectorAll("#srch-out a.srch-r")].filter((a) => /FIR/.test(a.textContent)).map((a) => a.getAttribute("href")));
assert.ok(fir.length && fir.every((h) => h === "report.html"), `File an FIR carries no words: ${fir}`);
await page.evaluate(async () => { const m = await import("./search.js"); await m.openSearch("harassment"); }); await page.waitForTimeout(600);
const rep = await page.evaluate(() => [...document.querySelectorAll("#srch-out a.srch-r")].filter((a) => /Report abuse or harassment/.test(a.textContent)).map((a) => a.getAttribute("href")));
assert.ok(rep.length && rep.every((h) => h.startsWith("report.html#said=harassment")), `Report carries the words: ${rep}`);
// 22 Dec team check: names keep their place, one clear emergency word brings up Intelligent SOS, a long paste or an emoji never breaks search.
const open = async (pg, q) => { await pg.evaluate(async (q) => { const m = await import("./search.js"); await m.openSearch(q); }, q); await pg.waitForTimeout(250); return pg.evaluate(() => ({ rows: [...document.querySelectorAll("#srch-out a.srch-r")].map((a) => ({ t: a.querySelector("b").textContent, h: a.getAttribute("href") })), pick: [...document.querySelectorAll("#srch-out .srch-pick a")].map((a) => a.getAttribute("href")) })); };
const shut = (pg) => pg.evaluate(() => document.querySelector("dialog.srch")?.close());
for (const [q, re] of [["ola cabs", /Ola/], ["whats app", /WhatsApp/], ["zero fir", /Zero FIR/], ["women helpline", /Women helpline/], ["pm kisan", /PM-KISAN/], ["iso 27001", /27001/]]) { const r = await open(page, q); assert.ok(r.rows.slice(0, 8).some((x) => re.test(x.t)), `"${q}" finds the name`); await shut(page); }
for (const q of ["fire", "acid", "accident", "attack"]) { const r = await open(page, q); assert.ok(r.pick.includes("sos/sos.html") || /sos/.test(r.rows[0]?.h), `"${q}" shows Intelligent SOS`); await shut(page); }
for (const q of ["uber", "gdpr"]) { const r = await open(page, q); assert.ok(!r.pick.includes("sos/sos.html"), `"${q}" is not an emergency`); await shut(page); }
for (const q of ["x".repeat(299) + "\u{1F622}\u{1F622}", "help me please ".repeat(9000)]) { const t0 = Date.now(); await open(page, q); assert.ok(Date.now() - t0 < 4000, "a long paste stays quick"); await shut(page); }
// What follows the first result fits too: no schemes for a stolen card, no privacy check for a missing child.
{ const r = await open(page, "someone took money from my card"); assert.ok(/1930/.test(r.rows[0].t) && !r.rows.some((x) => /e-Shram|Ayushman/.test(x.t)), "no schemes for a stolen card"); await shut(page); }
{ const r = await open(page, "my dauhgter is missing"); assert.ok(/SOS/.test(r.rows[0].t) && /Report abuse/.test(r.rows[1].t) && !r.rows.some((x) => /privacy/i.test(x.t)), "missing child: SOS, then Report"); await shut(page); }
// Enter never opens the dialler by itself: a phone number only gets the focus.
await open(page, "money cut from my account"); await page.keyboard.press("Enter");
assert.ok(await page.evaluate(() => document.querySelector("dialog.srch").open && document.activeElement.protocol === "tel:"), "Enter puts the focus on the number"); await shut(page);
// Search adds to a half-written form and never clears it.
await page.evaluate(() => { const t = document.querySelector("#story"); t.value = "I was called by a man in uniform"; t.dispatchEvent(new Event("input", { bubbles: true })); }); await page.waitForTimeout(400);
await open(page, "fake police video call digital arrest"); await page.click('#srch-out a[href^="scam.html#type="]'); await page.waitForTimeout(900);
assert.ok(await page.evaluate(() => document.querySelector("#story").value.includes("man in uniform")), "Scam keeps what was typed"); assert.ok(await page.evaluate(() => document.querySelector("#type").value), "Scam has the kind picked");
const base = page.url().split("/scam")[0];
await page.goto(`${base}/benefits.html`); await page.waitForTimeout(900); await page.fill("#p-age", "45"); await page.waitForTimeout(400);
await page.goto(`${base}/scam.html`); await page.waitForTimeout(700); await open(page, "widow pension for my mother"); await page.click('#srch-out a[href^="benefits.html#describe="]'); await page.waitForTimeout(1200);
assert.equal(await page.inputValue("#p-age"), "45", "Schemes keeps the answers already given"); assert.ok(!page.url().includes("describe"), "typed words do not stay in the address");
// Another region's numbers never show.
for (const tz of ["Europe/Berlin", "America/New_York", "UTC"]) {
  const far = await browser.newPage({ timezoneId: tz }); await far.goto(`${base}/scam.html`); await far.waitForTimeout(500);
  for (const q of ["someone is following me", "money gone from my account", "women helpline", "fire", "lawyer", "1930"]) { const r = await open(far, q); assert.ok(!r.rows.some((x) => /^tel:/.test(x.h) || /\b(112|1930|181|1098|15100)\b/.test(x.t)), `${tz}: "${q}" shows no Indian number`); await shut(far); }
  await far.close();
}
assert.deepEqual(errors, []);
// Whole sentences, with no word from Haq's lists in them: search, and the boxes where people describe themselves or their business.
await page.evaluate(async () => { await (await import("./search-intent.js")).loadMeaning(); });
for (const [q, want] of [["we repair scooters all day", "Map my compliance: Automotive"], ["our workers stitch shirts", "Map my compliance: Manufacturing"], ["i run a hospital", "Map my compliance: Healthcare"], ["heavy rain ruined our paddy field", "PM-KISAN"], ["my daughter got into college but we cannot pay", "National Scholarship Portal"]]) { assert.ok((await results(q)).includes(want), `${q} lists ${want}`); n++; }
for (const [path, box, out, say] of [
  ["compliance.html#map", "#m-describe textarea", "#m-describe .describe-out", [["our workers stitch shirts all day", /Manufacturing/], ["Fintech app in India", /Banking and finance/], ["hello there", /Nothing recognised/]]],
  ["benefits.html", "#describe-me textarea", "#describe-me .describe-out", [["heavy rain ruined our paddy field", /Farmer/], ["my wife is pregnant, I am 30", /Age: 30/], ["hello there", /Nothing recognised/]]],
  ["compliance.html#map", "#law-q", "#law-list", [["we treat patients at home", /HIPAA/], ["gdpr", /GDPR/i]]],
]) {
  await page.goto("about:blank"); await page.goto(`http://127.0.0.1:${server.address().port}/${path}`); await page.waitForTimeout(900);
  for (const [text, want] of say) {
    await page.evaluate(([box, text]) => { const b = document.querySelector(box); b.dispatchEvent(new Event("focus")); b.value = text; b.dispatchEvent(new Event("input", { bubbles: true })); }, [box, text]);
    await page.waitForTimeout(900);
    assert.match(await page.evaluate((o) => document.querySelector(o).textContent, out), want, `${path} ${text}`); n++;
  }
}
await browser.close(); server.close();
console.log(`search: ${n + 1} checks passed`);
