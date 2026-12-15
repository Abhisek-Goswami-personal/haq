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
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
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
];
let n = 0;
for (const [q, must, mustNot] of cases) {
  const t = await results(q);
  for (const re of must) assert.match(t, re, `"${q}" should show ${re}; got: ${t.slice(0, 160)}`);
  for (const re of mustNot) assert.doesNotMatch(t, re, `"${q}" should not show ${re}; got: ${t.slice(0, 200)}`);
  n++;
}
// Nothing fits: three clear choices, and only one main button.
await page.evaluate(async () => { const m = await import("./search.js"); await m.openSearch("qwzx vbnm"); }); await page.waitForTimeout(600);
const pick = await page.evaluate(() => ({ links: [...document.querySelectorAll("#srch-out .srch-pick a")].map((a) => a.getAttribute("href")), primary: document.querySelectorAll("#srch-out .btn.primary").length }));
// The Report button carries the typed words after the # so Report can show the laws they point to.
assert.deepEqual(pick.links.map((h) => h.split("#")[0]), ["report.html", "scam.html", "benefits.html"]); assert.match(pick.links[0], /^report\.html#said=./); assert.equal(pick.primary, 1);
assert.deepEqual(errors, []);
await browser.close(); server.close();
console.log(`search: ${n + 1} checks passed`);
